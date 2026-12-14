// Print notes, as a PDF the notes tab opens straight away (owner, 14 Dec 2026: "just have the notes open as PDF right away, no need to click another button to print or save").
// A browser cannot write a web page out as a PDF by itself: only its print dialog does, and that is a button the reader must press. So the PDF is made here: the notes engine lays the notes out as
// sheets (handout.ts layOutSheets, in a page out of sight), each sheet is drawn from that layout by notes-paint.ts (never laid out a second time, and refused if the drawing does not
// match the layout), written as a JPEG, and the JPEGs are set one to a page in a PDF file (buildPdf, below).
// The tab then goes to the file, so the browser's own PDF viewer shows it, on a Mac, an iPad and an iPhone alike.
// A sheet that fails its own check, or any step that cannot finish, makes no PDF: the caller shows the notes as the page with its Print button, as before. A wrong PDF is worse than none.
import { clock, type TimerId } from '../../clock/frame.ts';
import { readBox } from '../layout-snap.ts';
import type { Deck } from '../../decks/schema.ts';
import { inlineFonts, jpegOf } from './notes-sheets.ts';
import { paintSheet } from './notes-paint.ts';

/** The words said while the PDF is made (the notes page's own line, under "Laying out the notes"). */
export const PDF_WORDS = { page: (n: number, of: number) => `Drawing page ${n} of ${of}`, fonts: 'Getting the fonts ready' } as const;
/** How sharp the sheets are drawn: pixels to an inch of paper (the audit's pages are drawn at the same). */
export const PDF_DPI = 200;
/** The JPEG quality of a drawn sheet. */
export const PDF_QUALITY = 0.88;
/** The longest the PDF may take to make, ms of real time: past it the notes page is shown instead, so a drawing that never finishes never holds the reader on the loading sheet. */
export const PDF_MS = 150000;
/** The most sheets one PDF is made of: a bound, so a runaway layout cannot fill a phone's memory. */
export const PDF_MAX_PAGES = 120;

/** One page of the PDF: a JPEG, its size in pixels, and the paper it is set on in points (1/72 inch). */
export interface PdfPage { jpeg: Uint8Array; px: { w: number; h: number }; pt: { w: number; h: number } }

const latin = (s: string): Uint8Array => { const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 0xff; return b; };
/** A PDF text string: UTF-16 with a byte-order mark, in hex, so any title is safe to write. Pure. */
export function pdfText(s: string): string {
  let h = 'FEFF';
  for (const ch of s) { const c = ch.codePointAt(0)!; if (c > 0xffff) { const v = c - 0x10000; h += hex16(0xd800 + (v >> 10)) + hex16(0xdc00 + (v & 0x3ff)); } else h += hex16(c); }
  return `<${h}>`;
}
const hex16 = (n: number): string => n.toString(16).padStart(4, '0').toUpperCase();
const num = (n: number): string => String(Math.round(n * 100) / 100);

/** A PDF file of the pages, one JPEG to a page filling it. Pure: the same pages give the same bytes (the date is not written). Throws on no page. */
export function buildPdf(pages: readonly PdfPage[], o: { title: string }): Uint8Array {
  if (!pages.length) throw new Error('a PDF needs a page');
  const chunks: Uint8Array[] = [], at: number[] = [];
  let len = 0;
  const put = (b: Uint8Array | string): void => { const u = typeof b === 'string' ? latin(b) : b; chunks.push(u); len += u.length; };
  const begin = (n: number): void => { at[n] = len; put(`${n} 0 obj\n`); };
  const kids = pages.map((_, i) => `${4 + 3 * i} 0 R`).join(' ');
  put('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  begin(1); put('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  begin(2); put(`<< /Type /Pages /Count ${pages.length} /Kids [${kids}] >>\nendobj\n`);
  begin(3); put(`<< /Title ${pdfText(o.title)} /Producer ${pdfText('Portal Pressure Simulator 3D')} >>\nendobj\n`);
  pages.forEach((p, i) => {
    const page = 4 + 3 * i, content = page + 1, image = page + 2, w = num(p.pt.w), h = num(p.pt.h);
    begin(page); put(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /Im0 ${image} 0 R >> /ProcSet [/PDF /ImageC] >> /Contents ${content} 0 R >>\nendobj\n`);
    const draw = `q ${w} 0 0 ${h} 0 0 cm /Im0 Do Q`;
    begin(content); put(`<< /Length ${draw.length} >>\nstream\n${draw}\nendstream\nendobj\n`);
    begin(image); put(`<< /Type /XObject /Subtype /Image /Width ${p.px.w} /Height ${p.px.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.length} >>\nstream\n`);
    put(p.jpeg); put('\nendstream\nendobj\n');
  });
  const count = 3 + 3 * pages.length, xref = len;
  put(`xref\n0 ${count + 1}\n0000000000 65535 f \n`);
  for (let n = 1; n <= count; n++) put(`${String(at[n]).padStart(10, '0')} 00000 n \n`);
  put(`trailer\n<< /Size ${count + 1} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  const out = new Uint8Array(len);
  let p = 0;
  for (const c of chunks) { out.set(c, p); p += c.length; }
  return out;
}

const wait = (ms: number): Promise<void> => new Promise((ok) => { clock.afterReal(ok, ms, 'notes-pdf'); });
const fontBytes = async (url: string): Promise<Uint8Array | null> => { const r = await fetch(url); return r.ok ? new Uint8Array(await r.arrayBuffer()) : null; };

/** The PDF of a notes page's HTML text: the notes laid out as the reader's paper's sheets in a page out of sight, each drawn and checked, then set in a PDF.
 *  `lay` lays the page out (handout.ts layOutSheets) so this file stays free of the notes engine;
 *  `progress` hears how far it has got (0 to 1) and the words for it. Throws, with the reason, when any sheet cannot be made right. */
export async function notesPdf(
  html: string,
  title: string,
  env: { doc: Document; lay(win: Window): Promise<void>; progress(done: number, words: string): void },
): Promise<Uint8Array> {
  const { doc } = env;
  // (one frame out of sight, wide, so the sheets lay out at their own size; the paper itself, never the iPhone print dialog's smaller sheet)
  const frame = doc.body.appendChild(Object.assign(doc.createElement('iframe'), { tabIndex: -1 }));
  frame.setAttribute('aria-hidden', 'true'); frame.title = 'The notes being laid out';
  frame.style.cssText = 'position: fixed; left: -10000px; top: 0; width: 2000px; height: 1400px; border: 0; visibility: hidden;';
  const fw = frame.contentWindow;
  try {
    if (!fw) throw new Error('no page to lay the notes out in');
    fw.document.open(); fw.document.write(html); fw.document.close();
    await env.lay(fw);
    await fw.document.fonts.ready;
    const full = fw.document.getElementById('full');
    if (!full) throw new Error('the notes had no page to lay out');
    // (the sheets at their own size, not scaled to a screen)
    full.style.setProperty('--sheet-fit', '1');
    await wait(300);
    const sheets = [...full.querySelectorAll<HTMLElement>('.sheet')];
    if (!sheets.length) throw new Error('the notes laid out no sheets');
    if (sheets.length > PDF_MAX_PAGES) throw new Error(`the notes are ${sheets.length} sheets long`);
    // (a chart not yet worked out prints "Working this out": a sheet that says so is not made into a page)
    const isWaiting = (e: Element): boolean => !e.children.length && !e.closest('.pic-cap, .fig-key') && /^\s*Working this out\b/.test(e.textContent ?? '');
    const waiting = sheets.findIndex((s) => [...s.querySelectorAll('p, div, span, text')].some(isWaiting));
    if (waiting >= 0) throw new Error(`page ${waiting + 1} has a chart still being worked out`);
    env.progress(0, PDF_WORDS.fonts);
    const css = [...fw.document.querySelectorAll('style')].map((s) => s.textContent ?? '').join('\n');
    const fonts = await inlineFonts(css, fontBytes);
    if (fonts.missing.length) throw new Error(`a font file could not be read (${fonts.missing[0]})`);
    const scale = PDF_DPI / 96, pages: PdfPage[] = [];
    for (let i = 0; i < sheets.length; i++) {
      env.progress(i / sheets.length, PDF_WORDS.page(i + 1, sheets.length));
      const { canvas, report } = await paintSheet(sheets[i]!, { scale, fontCss: fonts.css });
      if (!report.ok) { canvas.width = 0; canvas.height = 0; throw new Error(`page ${i + 1}: ${report.reasons.join('; ')}`); }
      const box = readBox(sheets[i]!), pic = await jpegOf(doc, canvas, PDF_QUALITY, 1);
      canvas.width = 0; canvas.height = 0;
      if (pic.ink < 0.002) throw new Error(`page ${i + 1} came out blank`);
      pages.push({ jpeg: pic.jpeg, px: { w: pic.width, h: pic.height }, pt: { w: (box.width * 72) / 96, h: (box.height * 72) / 96 } });
    }
    return buildPdf(pages, { title });
  } finally { frame.remove(); }
}

/** Opens the notes of `deck` as a PDF in `win`'s tab: makes it, and takes the tab to it. Returns false, leaving the tab as it is, when a PDF could not be made (the caller then shows the notes page
 *  with its Print button). A talk with no notes or no numbers throws as the notes page does (handout.ts NotesError). */
export async function openNotesPdf(
  deck: Deck | Promise<Deck | null>, win: Window, figures: ReadonlyMap<string, string> | undefined,
  env: { progress(done: number, words: string): void },
): Promise<boolean> {
  const h = await import('./handout.ts');
  const html = await h.handoutPage(deck, figures);
  const d = await Promise.resolve(deck).catch((): null => null);
  const title = d?.title ?? 'Lecture notes';
  let bytes: Uint8Array, over = false, timer: TimerId | null = null;
  const late = new Promise<never>((_ok, no) => { timer = clock.afterReal(() => { over = true; no(new Error(`it took over ${PDF_MS / 1000} s`)); }, PDF_MS, 'notes-pdf'); });
  try {
    const made = notesPdf(html, title, { doc: win.document, lay: (w) => h.layOutSheets(w, { dialog: false }), progress: (d, words) => { if (!over) env.progress(d, words); } });
    bytes = await Promise.race([made, late]);
  } catch (e) { console.warn('Print notes: no PDF made, the notes page is shown instead:', e); return false; } finally { if (timer) clock.cancel(timer); }
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/pdf' }));
  win.location.replace(url);
  return true;
}
