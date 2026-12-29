// Print notes, as a real PDF the notes tab opens straight away (owner, 14 Dec 2026: "just have the notes open as PDF right away, no need to click another button to print or save",
// then "I want a real PDF").
// A browser cannot write a web page out as a PDF by itself: only its print dialog does, and that is a button the reader must press. So the PDF is made here. The notes engine lays the notes out as
// sheets (handout.ts layOutSheets, in a page out of sight); notes-paint.ts reads each sheet's layout back and draws it as a page (pdf-draw.ts): every letter is text in the app's own font, set where
// the layout put it, so the PDF's words can be selected, searched and copied; boxes, rules and gradients are shapes; a figure is a picture. The tab then goes to the file, so the browser's own
// PDF viewer shows it,
// on a Mac, an iPad and an iPhone alike. A sheet that fails its own check, or any step that cannot finish, makes no PDF: the caller shows the notes as the page with its Print button, as before.
import { clock, type TimerId } from '../../clock/frame.ts';
import { turns, type Turn } from '../../clock/slice.ts';
import { readBox } from '../layout-snap.ts';
import { fadeAway } from '../fade-dom.ts';
import { D_SMALL, EASE_ARRIVE } from '../motion.ts';
import type { Deck } from '../../decks/schema.ts';
import { inlineFonts, jpegOfPixels, pixelsOf } from './notes-sheets.ts';
import { paintSheetPdf } from './notes-paint.ts';
import { PdfFile } from './pdf-file.ts';
import { PdfFonts, type FontData, type FontFiles } from './pdf-fonts.ts';
import { addPage, closePdf } from './pdf-page.ts';
import { keepEnvOf, keepPdf, type KeepEnv } from './pdf-keep.ts';
import { eachChapter, leftOutPage, reasonOf } from './notes-left-out.ts';
import { LAY_WORDS, layWatch } from './notes-lay-watch.ts';
import type { LayWatch } from './notes-pages.ts';
import { patience } from '../capture/patience.ts';

/** The words said while the PDF is made (the notes page's own line, under "Laying out the notes"). */
export const PDF_WORDS = { page: (n: number, of: number) => `Drawing page ${n} of ${of}`, fonts: 'Getting the fonts ready' } as const;
/** How sharp a figure's picture is: pixels to a CSS px (3 is about 290 to the inch of paper). */
export const PDF_FIGURE_PER_PX = 3;
/** The longest the PDF may go without a step (a sheet laid, a page drawn), ms of real time: past it the notes page is shown instead, so work that never ends never holds the reader on the
 *  loading sheet, and a slow device that keeps moving is never cut off (20 Dec: a whole limit of 150 s cut off a talk still laying, and its page laid it all again). */
export const PDF_QUIET_MS = 60000;
/** The share of a chapter's bar its laying takes; drawing its pages takes the rest. */
export const LAY_PART = 0.6;
/** The most sheets one PDF is made of: a bound, so a runaway layout cannot fill a phone's memory. */
export const PDF_MAX_PAGES = 120;

const wait = (ms: number): Promise<void> => new Promise((ok) => { clock.afterReal(ok, ms, 'notes-pdf'); });
const fontBytes = async (url: string): Promise<Uint8Array | null> => { const r = await fetch(url); return r.ok ? new Uint8Array(await r.arrayBuffer()) : null; };

/** The PDF's font files, read from the app's own folder `at` (an address ending in a slash; public/fonts/pdf). */
export function fontFilesAt(at: string): FontFiles {
  const get = async (name: string): Promise<Response> => { const r = await fetch(`${at}${name}`); if (!r.ok) throw new Error(`${name}: ${r.status}`); return r; };
  return {
    data: async (id) => (await (await get(`${id}.json`)).json()) as FontData,
    file: async (id) => new Uint8Array(await (await get(`${id}.ttf`)).arrayBuffer()),
  };
}

/** What making a PDF found, added up over its sheets: letters the layout has, letters drawn (found their box), letters with no glyph, drawing steps that failed. */
export interface PdfStats {
  sheets: number; letters: number; drawn: number; lost: number; failed: number;
  /** figures and charts drawn as what they are, those drawn as pictures, and why */
  native: number; asPicture: number; why: Set<string>;
}

/** The PDF of a notes page's HTML text, or of several (a book: each chapter one talk's notes page, handout.ts handoutPage): each laid out as the reader's paper's sheets in a page out of
 *  sight, each sheet drawn and checked, then written as pages, the chapters one after the other in the one file. A chapter's pages are made by exactly the steps a talk's own PDF is made by, so a
 *  book's chapter is that talk's notes, page for page (tests/notes-book.test.ts).
 *  `lay` lays the page out (handout.ts layOutSheets) so this file stays free of the notes engine; `progress` hears how far it has got (0 to 1) and the words for it.
 *  Throws, with the reason, when any sheet cannot be made right. */
export async function notesPdf(
  html: string | readonly string[],
  title: string,
  env: {
    doc: Document; files: FontFiles; lay(win: Window, turn: Turn, watch?: LayWatch): Promise<void>; progress(done: number, words: string): void; stats?(t: PdfStats): void;
    /** True once the PDF is given up on: the laying stops where it is. */
    stopped?(): boolean;
    /** Given, a chapter that cannot be made is left out of a book (and named on its last page) instead of costing the reader the whole PDF: hears which chapter and why, returns the chapter's name. */
    skipped?(chapter: number, e: unknown): string;
  },
): Promise<Uint8Array> {
  const { doc } = env;
  const chapters = typeof html === 'string' ? [html] : html;
  if (!chapters.length) throw new Error('the notes had no page to lay out');
  // (one frame out of sight, wide, so the sheets lay out at their own size: Letter)
  const frame = doc.body.appendChild(Object.assign(doc.createElement('iframe'), { tabIndex: -1 }));
  frame.setAttribute('aria-hidden', 'true'); frame.title = 'The notes being laid out';
  frame.style.cssText = 'position: fixed; left: -10000px; top: 0; width: 2000px; height: 1400px; border: 0; visibility: hidden;';
  const fw = frame.contentWindow;
  // (one set of turns for the whole PDF: the laying, the drawing and the writing rest every few ms, so the page this is made in, the app itself when it is made in the background, keeps
  //  drawing and hearing taps; owner, 15 Dec: "the app freezes while the printing is preparing?", clock/slice.ts)
  const turn = turns();
  try {
    if (!fw) throw new Error('no page to lay the notes out in');
    const total: PdfStats = { sheets: 0, letters: 0, drawn: 0, lost: 0, failed: 0, native: 0, asPicture: 0, why: new Set() };
    const pdf = new PdfFile(), pagesId = pdf.reserve(), fonts = new PdfFonts(env.files, pdf), pages: number[] = [];
    const raster = (img: CanvasImageSource, w: number, h: number) => pixelsOf(doc, img, w, h, PDF_FIGURE_PER_PX);
    const many = chapters.length > 1, inlinedOf = new Map<string, string>();
    // (one chapter's sheets drawn and written as pages: a talk's own PDF is one chapter, a book many)
    const chapterPages = async (c: number): Promise<void> => {
      // (the chapter's share of the bar, and its words: a book says which chapter it is on)
      const share = (done: number): number => (c + Math.min(1, Math.max(0, done))) / chapters.length;
      const words = (w: string): string => (many ? `Chapter ${c + 1} of ${chapters.length}: ${w}` : w);
      const at = many ? ` (chapter ${c + 1})` : '';
      fw.document.open(); fw.document.write(chapters[c]!); fw.document.close();
      await env.lay(fw, turn, layWatch((d, w) => env.progress(share(d * LAY_PART), words(w)), () => clock.nowReal(), { stopped: env.stopped }));
      await fw.document.fonts.ready;
      const full = fw.document.getElementById('full');
      if (!full) throw new Error(`the notes had no page to lay out${at}`);
      // (the sheets at their own size, not scaled to a screen)
      full.style.setProperty('--sheet-fit', '1');
      await wait(300);
      const sheets = [...full.querySelectorAll<HTMLElement>('.sheet')];
      if (!sheets.length) throw new Error(`the notes laid out no sheets${at}`);
      if (sheets.length > PDF_MAX_PAGES) throw new Error(`the notes are ${sheets.length} sheets long${at}`);
      // (a chart not yet worked out prints "Working this out": a sheet that says so is not made into a page)
      const isWaiting = (e: Element): boolean => !e.children.length && !e.closest('.pic-cap, .fig-key') && /^\s*Working this out\b/.test(e.textContent ?? '');
      const waiting = sheets.findIndex((s) => [...s.querySelectorAll('p, div, span, text')].some(isWaiting));
      if (waiting >= 0) throw new Error(`page ${waiting + 1}${at} has a chart still being worked out`);
      env.progress(share(LAY_PART), words(PDF_WORDS.fonts));
      // (a figure is drawn as a picture, and takes its fonts only from inside itself: the page's faces, with their files inlined; a book's chapters share one style sheet, inlined once)
      const css = [...fw.document.querySelectorAll('style')].map((s) => s.textContent ?? '').join('\n');
      let fontCss = inlinedOf.get(css);
      if (fontCss === undefined) {
        const inlined = await inlineFonts(css, fontBytes);
        if (inlined.missing.length) throw new Error(`a font file could not be read (${inlined.missing[0]})`);
        fontCss = inlined.css; inlinedOf.set(css, fontCss);
      }
      for (let i = 0; i < sheets.length; i++) {
        env.progress(share(LAY_PART + ((1 - LAY_PART) * i) / sheets.length), words(PDF_WORDS.page(i + 1, sheets.length)));
        await turn.rest();
        let { draw, report } = await paintSheetPdf(sheets[i]!, { fonts, fontCss, raster, turn });
        // (a figure drawn as what it is that threw: the sheet is drawn again with every figure a picture, as before, so one figure this cannot draw never costs the reader the PDF)
        if (!report.ok && report.nativeFailed) {
          console.warn(`[notes] page ${i + 1}${at}: a figure drawn as shapes failed (${report.reasons.join('; ')}); drawn again with its figures as pictures`);
          ({ draw, report } = await paintSheetPdf(sheets[i]!, { fonts, fontCss, raster, turn, asPictures: true }));
        }
        total.native += report.native ?? 0; total.asPicture += report.asPicture?.length ?? 0;
        for (const w of report.asPicture ?? []) total.why.add(w);
        total.sheets++; total.letters += report.letters; total.drawn += report.drawn; total.lost += report.lost ?? 0; total.failed += report.failed ?? 0;
        if (!report.ok) throw new Error(`page ${i + 1}${at}: ${report.reasons.join('; ')}`);
        if (draw.warnings.has('a picture couldn\u2019t be read')) throw new Error(`page ${i + 1}${at}: a figure's picture could not be read`);
        const box = readBox(sheets[i]!);
        if (box.width < 100 || box.height < 100) throw new Error(`page ${i + 1}${at} has no size`);
        pages.push(await addPage(pdf, pagesId, draw, { jpeg: (px) => jpegOfPixels(doc, px), turn }));
      }
    };
    // (a book's chapter that cannot be made is left out, its pages dropped, and the book's last page says which and why, so a book is never short of a talk without saying so; a talk's own PDF,
    //  and a book none of whose chapters can be made, throw as before)
    let from = 0;
    const out = await eachChapter(chapters.length, (c) => { from = pages.length; return chapterPages(c); }, { isolate: !!env.skipped, undo: () => { pages.length = from; } });
    if (out.length) {
      const items = out.map(({ chapter, error }) => ({ label: env.skipped!(chapter, error), why: reasonOf(error) }));
      pages.push(await addPage(pdf, pagesId, await leftOutPage(fonts, items, raster), { turn }));
    }
    await turn.rest();
    await fonts.embed();
    env.progress(1, 'Opening the PDF…');
    env.stats?.(total);
    return closePdf(pdf, pagesId, pages, title);
  } finally { fadeAway(frame, D_SMALL, EASE_ARRIVE, (fn, ms) => clock.afterReal(fn, ms, 'notes-pdf'))(); }   // (the frame is hidden: nothing is seen go)
}

/** One chapter of a notes PDF: a talk and the figures drawn for it (a talk's own PDF is one chapter; the Complete Book, many). */
export interface NotesPart { deck: Deck | Promise<Deck | null>; figures: ReadonlyMap<string, string> | undefined }

/** The notes of `deck` made as a PDF in `win`'s page: the bytes, the talk and its title, or null when a PDF could not be made (the reason is in the console). A talk with no notes or no numbers
 *  throws as the notes page does (handout.ts NotesError). */
export async function makeNotesPdf(
  deck: Deck | Promise<Deck | null>, win: Window, figures: ReadonlyMap<string, string> | undefined,
  env: { progress(done: number, words: string): void }, make?: PartsMake,
): Promise<{ bytes: Uint8Array; talk: string; title: string } | null> {
  const d = await Promise.resolve(deck).catch((): null => null);
  return makePartsPdf([{ deck, figures }], win, { ...env, talk: d?.id ?? 'notes', title: d?.title ?? 'Lecture notes' }, make);
}

/** How a notes PDF is made from its parts: each part's page (handout.ts handoutPage, the one way a talk's notes page is written) and the PDF of those pages (notesPdf). Stand-ins in the tests. */
export interface PartsMake {
  page(deck: Deck | Promise<Deck | null>, figures: ReadonlyMap<string, string> | undefined): Promise<string>;
  pdf: typeof notesPdf;
  lay(w: Window, turn: Turn, watch?: LayWatch): Promise<void>;
}
const realMake = async (): Promise<PartsMake> => {
  const h = await import('./handout.ts');
  return { page: h.handoutPage, pdf: notesPdf, lay: (w, turn, watch) => h.layOutSheets(w, { rest: () => turn.give() ?? undefined, watch }) };
};

/** The pages of each part's notes page, one PDF: a talk's own notes are one part, the Complete Book a part for each talk, made the same way (tests/notes-book.test.ts). Throws as handoutPage does
 *  when a part has no notes or numbers, unless `lacking` is given: then that part is left out and `lacking` hears which; null when the PDF could not be made. */
export async function makePartsPdf(
  parts: readonly NotesPart[], win: Window,
  env: { progress(done: number, words: string): void; talk: string; title: string; lacking?(deck: Deck | null, e: unknown): void; quietMs?: number },
  make?: PartsMake,
): Promise<{ bytes: Uint8Array; talk: string; title: string } | null> {
  const mk = make ?? await realMake();
  const html: string[] = [], decks: (Deck | null)[] = [];
  for (const [i, p] of parts.entries()) {
    env.progress(0, parts.length > 1 ? `${LAY_WORDS.numbers} (talk ${i + 1} of ${parts.length})` : LAY_WORDS.numbers);
    const deck = await Promise.resolve(p.deck).catch((): null => null);
    try { html.push(await mk.page(p.deck, p.figures)); decks.push(deck); } catch (e) {
      if (!env.lacking) throw e;
      env.lacking(deck, e);
    }
  }
  if (!html.length) return null;
  const { title } = env;
  let over = false, timer: TimerId | null = null, fail: (e: Error) => void = () => undefined;
  const late = new Promise<never>((_ok, no) => { fail = no; });
  // (the limit runs again from each step, so only a PDF that stops moving is given up on)
  const arm = (): void => {
    if (timer) clock.cancel(timer);
    const ms = env.quietMs ?? PDF_QUIET_MS * patience();
    timer = clock.afterReal(() => { over = true; fail(new Error(`it went ${ms / 1000} s without a step`)); }, ms, 'notes-pdf');
  };
  arm();
  try {
    const made = mk.pdf(html, title, {
      doc: win.document, files: fontFilesAt(new URL('./fonts/pdf/', win.location.href).href), lay: mk.lay,
      // (given `lacking`, a book: a chapter whose pages cannot be drawn is left out and named on the book's last page, as one whose numbers did not come is, never costing the reader every talk)
      ...(env.lacking && html.length > 1 ? { skipped: (c: number, e: unknown): string => { env.lacking!(decks[c] ?? null, e); return decks[c]?.title ?? 'A talk'; } } : {}),
      progress: (done, words) => { if (over) return; arm(); env.progress(done, words); },
      stopped: () => over,
      stats: (t) => { console.info(`[notes] PDF: ${t.sheets} pages, ${t.drawn} of ${t.letters} letters drawn, ${t.lost} without a glyph, ${t.failed} drawing steps failed; `
        + `${t.native} figures drawn as shapes, ${t.asPicture} as pictures${t.why.size ? ` (${[...t.why].slice(0, 4).join('; ')})` : ''}`); },
    });
    return { bytes: await Promise.race([made, late]), talk: env.talk, title };
  } catch (e) { console.warn('Print notes: no PDF made:', e); return null; } finally { if (timer) clock.cancel(timer); }
}

/** Opens the notes of `deck` as a PDF in `win`'s tab: makes it, and takes the tab to it. Returns false, leaving the tab as it is, when a PDF could not be made (the caller then shows the notes page
 *  with its Print button). `made` is what it is made of, for the next Print notes (pdf-keep.ts findPdf). */
export async function openNotesPdf(
  deck: Deck | Promise<Deck | null>, win: Window, figures: ReadonlyMap<string, string> | undefined,
  env: { progress(done: number, words: string): void; made?: string },
): Promise<boolean> {
  const made = await makeNotesPdf(deck, win, figures, env);
  if (!made) return false;
  await showPdf(win, made.bytes, made.talk, made.title, undefined, undefined, env.made);
  return true;
}

/** Takes `win`'s tab to the PDF: at an address that lasts while the PDF is shown, so the viewer's Download, Share, Print and reload can read it again (pdf-keep.ts); at a blob: address, which
 *  dies with this page, only where this page has no worker to keep it. `made`: what it was made of ('' with a figure missing). `env` and `blob` are the page's own (stand-ins in the tests). */
export async function showPdf(
  win: Pick<Window, 'location'>, bytes: Uint8Array, talk: string, title: string,
  env: KeepEnv = keepEnvOf(win as Window), blob: (b: Blob) => string = (b) => URL.createObjectURL(b), made = '',
): Promise<string> {
  const kept = await keepPdf(env, new URL('./', win.location.href).href, talk, title, bytes, made);
  const to = kept ?? blob(new Blob([bytes as BlobPart], { type: 'application/pdf' }));
  win.location.replace(to);
  return to;
}
