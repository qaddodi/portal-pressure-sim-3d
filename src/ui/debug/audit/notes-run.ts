// ?audit, Notes pages: the run. For each talk of the plan it does what Print notes does (the figures drawn by the app in a Mac-size frame, kept on this device for this build; the
// notes made and laid out
// as sheets by handout.ts), once for each device asked (a Mac's Letter sheet and an iPhone's print-dialog sheet, whatever this device is), then makes a picture of each sheet the plan
// took (notes-sheets.ts)
// and the files a reviewer reads (notes-pack.ts). It never prints a stand-in: a talk whose figures were not all drawn, or whose charts printed their waiting words, gives no pages and says why.
import { loadDeck } from '../../deck/deck-of.ts';
import { figureAsks } from '../../deck/figures/blocks.ts';
import { frameWalk, frameRatio } from '../../deck/figures/notes-page.ts';
import { readKept, keepFigures } from '../../deck/figures/keep.ts';
import { handoutPage, layOutSheets, NotesError } from '../../deck/handout.ts';
import { fontFilesAt, notesPdf, type PdfStats } from '../../deck/notes-pdf.ts';
import { paperOf, PAPERS } from '../../deck/notes-pages.ts';
import { readMine } from '../../deck/script-library.ts';
import { NOTES_FRAME } from '../../../boot/started.ts';
import { buildInfo } from '../build-info.ts';
import { clock } from '../../../clock/frame.ts';
import type { Deck } from '../../../decks/schema.ts';
import type { ZipFile } from '../../capture/zip.ts';
import { pagesOf, type Device, type Plan } from './notes-command.ts';
import { contactSheets, inlineFonts, jpegOf } from '../../deck/notes-sheets.ts';
import { paintSheet } from '../../deck/notes-paint.ts';
import { manifestJson, pageStem, pagesMd, readmeFirst, type DeviceRec, type NotesRun, type PageRec, type TalkRec } from './notes-pack.ts';

/** 200 dpi: the sheet's CSS px are 96 to the inch. */
export const DPI200 = 200 / 96;
/** What the run holds in memory before it stops and says so (a phone's tab is ended well before a computer's). */
export const MAX_BYTES = 400 * 1024 * 1024;

/** What the page gives the run: where the figure frame stands, a line of words, the progress, whether Stop was pressed. */
export interface NotesHost {
  doc: Document;
  win: Window;
  /** puts the figure frame where it is drawn (on screen, at 1280 x 800); returns what takes it away */
  placeFrame(frame: HTMLIFrameElement): () => void;
  say(text: string): void;
  /** `n` steps of about `total` are done */
  step(n: number, total: number): void;
  stopped(): boolean;
}
export interface NotesDone { run: NotesRun; files: ZipFile[] }

const enc = new TextEncoder();
const text = (name: string, s: string): ZipFile => ({ name, data: enc.encode(s) });
const bytesOf = (files: readonly ZipFile[]): number => files.reduce((n, f) => n + f.data.length, 0);
const wait = (ms: number): Promise<void> => new Promise((ok) => { clock.afterReal(ok, ms, 'notes-pages'); });

/** The talk's figures, from this device's keep for this build or drawn now in a frame. `missing` are the ones that could not be drawn. */
async function figuresOf(deck: Deck, host: NotesHost, fresh: boolean, tick: () => void): Promise<{ map: Map<string, string>; asked: number; how: string; missing: string[] }> {
  const asks = figureAsks(deck), mine = deck.mine ? readMine().find((x) => x.id === deck.id) ?? null : null;
  if (!asks.length) return { map: new Map(), asked: 0, how: 'the talk has none', missing: [] };
  if (!fresh) {
    const kept = await readKept(deck.id, mine).catch((): null => null);
    if (kept && asks.every((a) => kept.has(a.block))) { asks.forEach(tick); return { map: kept, asked: asks.length, how: 'kept on this device for this build', missing: [] }; }
  }
  const map = new Map<string, string>();
  // (a second talk's frame starts while the first's app is still being let go, with the audit page's own app standing beside it: a frame that never says hello, or fails, is tried once more
  // after a pause, and every frame is given a moment to be let go before the next talk begins)
  for (let attempt = 1; attempt <= 2 && !host.stopped() && asks.some((a) => !map.has(a.block)); attempt++) {
    if (attempt > 1) { host.say(`${deck.title}: the figure frame did not finish, trying once more`); await wait(3000); }
    const frame = host.doc.createElement('iframe');
    frame.name = NOTES_FRAME; frame.title = 'The figures being drawn'; frame.setAttribute('aria-hidden', 'true'); frame.tabIndex = -1;
    frame.src = new URL('./', host.win.location.href).href;
    const away = host.placeFrame(frame);
    try {
      await frameWalk(frame, host.win, frameRatio(host.win.innerWidth, host.win.innerHeight, host.win.devicePixelRatio))(deck, asks, {
        at: (i) => { host.say(`${deck.title}: drawing figure ${i + 1} of ${asks.length}`); },
        took: (i, svg) => { tick(); if (svg != null) map.set(asks[i]!.block, svg); },
        extra: (key, svg) => { map.set(key, svg); },
        stopped: () => host.stopped(),
      });
    } catch (e) { host.say(`${deck.title}: the figure frame stopped (${String((e as Error)?.message ?? e)})`); } finally { away(); }
    await wait(1500);
  }
  const missing = asks.filter((a) => !map.has(a.block)).map((a) => a.block);
  if (!missing.length && !host.stopped()) void keepFigures(deck.id, map, mine);
  return { map, asked: asks.length, how: 'drawn now', missing };
}

/** The bytes of a font file at an address of the app's own. */
const fontBytes = async (url: string): Promise<Uint8Array | null> => {
  const r = await fetch(url);
  return r.ok ? new Uint8Array(await r.arrayBuffer()) : null;
};

/** One talk, one device: lay the notes out as that device's sheets, and take the pictures of the sheets the plan names. */
interface DeviceJob {
  host: NotesHost; plan: Plan; deck: Deck; html: string; device: Device; lay: HTMLIFrameElement;
  contact: { thumb: HTMLCanvasElement; label: string }[];
  add(f: ZipFile): void;
  tick(): void;
}
async function onDevice(o: DeviceJob): Promise<DeviceRec | null> {
  const { host, plan, deck, device, lay } = o, fw = lay.contentWindow!, id = deck.id;
  host.say(`${deck.title}: laying out the ${device} sheets`);
  fw.document.open(); fw.document.write(o.html); fw.document.close();
  await layOutSheets(fw, { dialog: device === 'iphone' });
  await fw.document.fonts.ready;
  const full = fw.document.getElementById('full');
  if (!full) throw new Error(`${device}: the notes had no page to lay out`);
  // (a phone shows the sheets scaled to its screen; they are drawn at their own size)
  full.style.setProperty('--sheet-fit', '1');
  await wait(300);
  const sheets = [...full.querySelectorAll<HTMLElement>('.sheet')], total = sheets.length;
  if (!total) throw new Error(`${device}: the notes laid out no sheets`);
  // (charts not yet worked out print "Working this out": such a page is not a picture of the notes)
  const isWaiting = (e: Element): boolean => !e.children.length && !e.closest('.pic-cap, .fig-key') && /^\s*Working this out\b/.test(e.textContent ?? '');
  const waiting = sheets.flatMap((s, i) => ([...s.querySelectorAll('p, div, span, text')].some(isWaiting) ? [i + 1] : []));
  if (waiting.length) throw new Error(`${device}: charts on page(s) ${waiting.join(', ')} printed their waiting words (the chart data is not ready for this talk): run it again in a few minutes`);
  const want = pagesOf(plan, id, total);
  if (!want.length) {
    if (plan.perTalk) return null;
    throw new Error(`${device}: --pages "${plan.pages}" names no page of this talk (it has ${total})`);
  }
  const css = [...fw.document.querySelectorAll('style')].map((s) => s.textContent ?? '').join('\n');
  const fonts = await inlineFonts(css, fontBytes);
  const sheetWords = (): string => {
    if (device === 'iphone') return 'iPhone print dialog sheet, 186 x 212 mm';
    const p = paperOf(fw.navigator.language);
    return `${p === 'a4' ? 'A4' : 'Letter'} ${PAPERS[p].w} x ${PAPERS[p].h} mm`;
  };
  const paper = sheetWords();
  const pages: PageRec[] = [];
  for (const n of want) {
    if (host.stopped()) break;
    const sheet = sheets[n - 1]!, stem = pageStem(id, device, n);
    host.say(`${deck.title}: picture of ${device} page ${n} of ${total}`);
    const rec: PageRec = {
      page: n, of: total, file: null, text: null, figures: sheet.querySelectorAll('figure.fig').length, charts: sheet.querySelectorAll('figure.pic').length,
      figureNos: [...sheet.querySelectorAll('figure.fig .fk-no')].map((e) => (e.textContent ?? '').trim()).filter(Boolean), picture: 'not taken',
    };
    o.add(text(`text/${stem}.txt`, `${(sheet.innerText || sheet.textContent || '').trim()}\n`)); rec.text = `text/${stem}.txt`;
    try {
      // (drawn from the layout this page already has, never laid out again; a drawing that does not match its layout is not written)
      const drawn = await paintSheet(sheet, { scale: DPI200, fontCss: fonts.css });
      const r = drawn.report;
      rec.checked = `${r.drawn} of ${r.letters} letters drawn, ${r.inked} of ${r.lines} lines of words checked for ink, ${r.figuresDrawn} of ${r.figures} figures drawn`;
      if (r.warnings.length) rec.warnings = r.warnings;
      if (!r.ok) {
        rec.picture = `rejected, not written (${r.reasons.join('; ')})`;
      } else {
        const pic = await jpegOf(host.doc, drawn.canvas);
        o.add({ name: `pages/${stem}.jpg`, data: pic.jpeg });
        const picture = pic.ink < 0.002 ? 'ok, but the picture came out almost blank' : 'ok';
        Object.assign(rec, { file: `pages/${stem}.jpg`, picture, width: pic.width, height: pic.height, ink: Math.round(pic.ink * 1000) / 1000 });
        o.contact.push({ thumb: pic.thumb, label: `${id} · page ${n} of ${total}` });
      }
      drawn.canvas.width = 0; drawn.canvas.height = 0;
    } catch (e) { rec.picture = String((e as Error)?.message ?? e).slice(0, 240); }
    pages.push(rec);
    o.tick();
  }
  // (the whole talk's laid-out notes, to open and print: the sheets at their own size)
  const html = `<!doctype html>\n${fw.document.documentElement.outerHTML}`;
  o.add(text(`html/${id}-${device}.html`, html));
  return { sheets: total, sheet: paper, html: `html/${id}-${device}.html`, pages };
}

/** Runs a plan: every talk, every device. Never throws for a talk: a talk that gives no pages is listed with why. */
export async function runNotesPages(plan: Plan, host: NotesHost): Promise<NotesDone> {
  const t0 = clock.nowReal(), files: ZipFile[] = [], talks: TalkRec[] = [], failed: Record<string, string> = {}, notes: string[] = [...plan.notes];
  const contact: Record<Device, { thumb: HTMLCanvasElement; label: string }[]> = { letter: [], iphone: [] };
  const lay = host.doc.createElement('iframe');
  // (the laid-out sheets, wide so they lie at their own size; on screen's edge, never in view, and not hidden so their words can be read back)
  lay.setAttribute('aria-hidden', 'true'); lay.tabIndex = -1; lay.title = 'The notes being laid out';
  lay.style.cssText = 'position:fixed;left:-10000px;top:0;width:2000px;height:1400px;border:0;pointer-events:none';
  host.doc.body.append(lay);
  let done = 0, held = 0, stopped = false, stopWhy = '';
  const spent: number[] = [];
  const guess = (own: number): number => done + own + (plan.talks.length - spent.length - 1) * (spent.length ? Math.round(spent.reduce((a, b) => a + b, 0) / spent.length) : 40);
  try {
    for (const id of plan.talks) {
      if (host.stopped()) { stopped = true; stopWhy = 'the Stop button was pressed'; break; }
      const at = done, mine: ZipFile[] = [];
      let ownSteps = 40, title = id;
      const tick = (): void => { done++; host.step(done, guess(Math.max(ownSteps, done - at))); };
      try {
        host.say(`${id}: opening the talk`);
        const deck = await loadDeck(id);
        if (!deck) throw new Error('no such talk');
        title = deck.title;
        const fig = await figuresOf(deck, host, plan.fresh, tick);
        if (host.stopped()) { stopped = true; stopWhy = 'the Stop button was pressed'; break; }
        // (never a stand-in: a talk missing any figure is not printed at all)
        if (fig.missing.length) {
          const some = `${fig.missing.slice(0, 6).join(', ')}${fig.missing.length > 6 ? ', …' : ''}`;
          throw new Error(`${fig.missing.length} of ${fig.asked} figures were not drawn (${some}); the device was too busy or too slow: run this talk alone`);
        }
        ownSteps = fig.asked + (plan.pdf ? 1 : plan.devices.length * 4);
        host.say(`${deck.title}: making the notes`);
        let html: string;
        try { html = await handoutPage(deck, fig.map); } catch (e) {
          throw e instanceof NotesError && e.why === 'numbers' ? new Error('its numbers or charts are not ready (the chart data is not baked for this talk yet): run it again in a few minutes') : e;
        }
        const rec: TalkRec = { id, title: deck.title, figures: { asked: fig.asked, drawn: fig.asked - fig.missing.length, how: fig.how }, devices: {} };
        if (plan.pdf) {
          // (the talk as one PDF, made by the code Print notes uses; never a stand-in: a PDF that cannot be made fails the talk with its reason)
          const got: { stats: PdfStats | null } = { stats: null };
          const bytes = await notesPdf(html, deck.title, {
            doc: host.doc, files: fontFilesAt(new URL('./fonts/pdf/', host.win.location.href).href), lay: (w) => layOutSheets(w, { dialog: false }),
            progress: (_done, words) => { host.say(`${deck.title}: ${words}`); },
            stats: (t) => { got.stats = t; },
          });
          mine.push({ name: `pdf/${id}.pdf`, data: bytes });
          rec.pdf = { file: `pdf/${id}.pdf`, bytes: bytes.length, ...(got.stats ? { pages: got.stats.sheets, letters: got.stats.letters, drawn: got.stats.drawn, lost: got.stats.lost } : {}) };
          tick();
        }
        for (const device of plan.pdf ? [] : plan.devices) {
          const d = await onDevice({ host, plan, deck, html, device, lay, contact: contact[device], add: (f) => { mine.push(f); }, tick });
          if (d) rec.devices[device] = d;
          if (host.stopped()) { stopped = true; stopWhy = 'the Stop button was pressed'; break; }
        }
        files.push(...mine); held += bytesOf(mine);
        talks.push(rec);
        if (held > MAX_BYTES) {
          notes.push(`Stopped after ${id}: the zip passed ${Math.round(MAX_BYTES / 1048576)} MB, more than this device holds safely. Ask for fewer talks or pages.`);
          stopped = true; stopWhy = 'the zip passed its size cap'; break;
        }
      } catch (e) {
        // (what this talk wrote before it failed is dropped, so no half-checked page is looked at)
        failed[id] = String((e as Error)?.message ?? e);
        host.say(`${title}: no pages (${failed[id]})`);
      }
      spent.push(Math.max(1, done - at));
      host.step(done, guess(0));
    }
  } finally { lay.remove(); }
  if (stopped) notes.push(`The run ended early because ${stopWhy || 'it was stopped'}: the talks that were finished are here.`);
  const info = buildInfo(), at = new Date().toISOString();
  const run: NotesRun = {
    build: info.badge || info.commit || 'dev', at, userAgent: host.win.navigator.userAgent, command: plan.command, seed: plan.seed, devices: plan.pdf ? [] : plan.devices,
    asked: plan.talks, talks, failed, stopped, stopWhy, notes,
    contact: {}, seconds: (clock.nowReal() - t0) / 1000,
  };
  for (const d of plan.devices) {
    if (!contact[d].length) continue;
    const sheets = await contactSheets(host.doc, contact[d]);
    run.contact[d] = sheets.map((b, i) => `contact-${d}${sheets.length > 1 ? `-${i + 1}` : ''}.jpg`);
    sheets.forEach((b, i) => files.push({ name: run.contact[d]![i]!, data: b }));
  }
  files.unshift(text('README-FIRST.md', readmeFirst(run)), text('manifest.json', manifestJson(run)), text('pages.md', pagesMd(run)));
  return { run, files };
}
