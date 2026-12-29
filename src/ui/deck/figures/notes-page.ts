// The notes page (./?notes=<id>; owner, 13 Dec 2026: "When drawing the notes the figures render Mac size so the notes are always good anywhere I open them"). Print notes leaves the app for
// this page in the same tab (talk/library.ts, location.replace), so the app the reader had open is gone and its memory with it. The page is not the app (src/entry.ts): it holds the app in a
// 1280 x 800 frame (frame-walk.ts), the one app on the device, which lays out and frames each figure exactly as a Mac does, draws them, and posts them here; then the notes are laid out in
// this page with a way back to the app. The frame stands under the sheet, on the screen, so the device gives it frames to draw with (a frame out of view may get none).
import { clock } from '../../../clock/frame.ts';
import { NOTES_FRAME } from '../../../boot/started.ts';
import { fadeAway } from '../../fade-dom.ts';
import { D_SMALL, EASE_ARRIVE } from '../../motion.ts';
import type { Deck } from '../../../decks/schema.ts';
import { loadDeck } from '../deck-of.ts';
import { W } from '../words.ts';
import { FIG_WORDS, LAID_SHARE, barOf, drawFigures, makeSheet, sayTalk, type Run, type Walk, type WalkHooks } from './run.ts';
import { firstPage } from './first-page.ts';
import { findPdf, keepEnvOf } from '../pdf-keep.ts';
import { isFigureMsg, isInstrumentKey, type FigureMsg } from './protocol.ts';
import { madeKey, readKept, keepFigures, readFigureSet, keepFigureSet } from './keep.ts';
import { figureKey } from './figure-key.ts';
import { figureAsks, WIDE_FRAME, type FigureAsk } from './blocks.ts';
import { readMine } from '../script-library.ts';
import type { BookId } from '../notes-book.ts';
import { patience } from '../../capture/patience.ts';

/** The Complete Book's two ids (menu › Complete Book; notes-book.ts, loaded only when a book is asked for). */
const isBook = (id: string): id is BookId => id === 'book' || id === 'book-core';

/** Several talks named at once (?notes=a,b,c, picked on the list): one PDF, a chapter each. */
const picked = (id: string): string[] => (id.includes(',') ? [...new Set(id.split(',').filter(Boolean))] : []);

/** The Mac the figures are framed for: the app's own default screen (ui-store.ts vp). */
export const MAC = { w: 1280, h: 800 } as const;
/** The longest the frame may take to boot and say hello, and to draw one figure, ms of real time; past it the notes are laid out with what was drawn. */
const HELLO_MS = 90000, FIGURE_MS = 60000;

/** The figures' pixel ratio: no more pixels than this screen's own app draws at its usual ratio (at most 2), never under 1, so the frame never asks more of the device than the app does. */
export function frameRatio(screenW: number, screenH: number, deviceRatio: number): number {
  const own = screenW * screenH * Math.min(Math.max(deviceRatio, 1), 2) ** 2;
  return Math.round(Math.min(2, Math.max(1, Math.sqrt(own / (MAC.w * MAC.h)))) * 100) / 100;
}

/** The walk, done by the app in the frame: the frame is asked for the talk once it is up, and each figure it posts is handed on. */
export function frameWalk(
  frame: HTMLIFrameElement, win: Pick<Window, 'addEventListener' | 'removeEventListener'> & { location: { origin: string } }, ratio: number,
  o: { only?: string[]; ready?: boolean; size?(wide: boolean): void } = {},
): Walk {
  return (deck: Deck, asked, on) => new Promise<void>((done, fail) => {
    let timer = clock.afterReal(() => end(new Error('the app did not start in the frame')), HELLO_MS * patience(), 'notes-page');
    let poll = clock.afterReal(function look() { if (on.stopped()) { send({ nf: 'stop' }); end(); } else poll = clock.afterReal(look, 200, 'notes-page'); }, 200, 'notes-page');
    const send = (m: FigureMsg): void => { try { frame.contentWindow?.postMessage(m, win.location.origin); } catch { /* (the frame is gone) */ } };
    const again = (): void => { clock.cancel(timer); timer = clock.afterReal(() => end(), FIGURE_MS * patience(), 'notes-page'); };
    const end = (err?: Error): void => {
      clock.cancel(timer); clock.cancel(poll);
      win.removeEventListener('message', onMsg as EventListener);
      if (err) fail(err); else done();
    };
    const start = (): void => { again(); send({ nf: 'start', deck: deck.id, ratio, ...(o.only ? { only: o.only } : {}) }); };
    const onMsg = (e: MessageEvent): void => {
      if (e.origin !== win.location.origin || e.source !== frame.contentWindow || !isFigureMsg(e.data)) return;
      const m = e.data;
      if (m.nf === 'hello') start();
      else if (m.nf === 'at') { again(); on.at(Math.min(m.i, asked.length - 1)); }
      // (a figure is filed by its own key: the frame's list can differ from the page's, a slide cut into cards at the frame's size and not the page's, and its numbers then run apart)
      else if (m.nf === 'shot' || m.nf === 'miss') { again(); const j = m.block == null ? m.i : asked.findIndex((a) => a.block === m.block); if (j >= 0) on.took(j, m.nf === 'shot' ? m.svg : null); }
      else if (m.nf === 'extra') { again(); on.extra?.(m.key, m.svg); }
      else if (m.nf === 'size') { again(); o.size?.(m.wide); send({ nf: 'sized' }); }
      else if (m.nf === 'done') end();
      else if (m.nf === 'failed') end(new Error(m.why));
    };
    win.addEventListener('message', onMsg as EventListener);
    if (o.ready) clock.afterReal(start, 50, 'notes-page');
  });
}

/** Where a failure is said: on the sheet, as the menu says it (deck/words.ts). */
const why = (e: unknown): string => {
  const w = (e as { why?: string } | null)?.why;
  return w === 'no-talk' ? W.notFound : w === 'numbers' ? W.notesNumbers : W.notesFailed;
};

/** The figures' walk of the notes page, one frame for every talk it walks (a book walks many): the figures this device kept for this build are read back, the others drawn by the app in the
 *  Mac-size frame, made only when one must be drawn. `release` lets the frame's app go (before the notes' own numbers are worked out: never two engines at once). */
function pageWalk(env: { doc: Document; win: Window }, bare: boolean): { walk: Walk; release(): void; keysOf(d: Deck, asks: readonly FigureAsk[]): Map<string, string> } {
  const { doc, win } = env;
  if (!doc.getElementById('nf-frame-style')) {
    const st = doc.createElement('style'); st.id = 'nf-frame-style';
    // (on the screen and under the sheet, at the Mac's size: the part past a small screen's edge is drawn all the same)
    // (the page itself never scrolls or zooms out to the frame's width while it stands)
    st.textContent = `.nf-frame { position: fixed; left: 0; top: 0; width: ${MAC.w}px; height: ${MAC.h}px; border: 0; z-index: 2147481999; } .nf-drawing { overflow: hidden; }`;
    doc.head.append(st);
  }
  // (the frame, made only when the figures must be drawn: a talk whose figures this device kept for this build (keep.ts) starts no app at all)
  let frame: HTMLIFrameElement | null = null;
  const makeFrame = (size?: { w: number; h: number }): HTMLIFrameElement => {
    const f = doc.createElement('iframe');
    f.name = NOTES_FRAME; f.title = 'The figures being drawn'; f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1;
    f.className = 'nf-frame';
    f.src = new URL('./', win.location.href).href;
    // (a frame of another shape than the Mac's, for the views that lie across the stage: blocks.ts WIDE_VIEWS)
    if (size) { f.style.width = `${size.w}px`; f.style.height = `${size.h}px`; }
    doc.body.append(f);
    doc.body.classList.add('nf-drawing');
    return f;
  };
  const ratio = frameRatio(win.innerWidth, win.innerHeight, win.devicePixelRatio);
  /** each figure's key (figure-key.ts), for a talk of the app's own: a figure is kept on this device by it, until its slide view changes */
  const keysOf = (d: Deck, asks: readonly FigureAsk[]): Map<string, string> => new Map(asks.map((a) => [a.block, figureKey(d, a)]));
  const walk: Walk = async (d, asks, on) => {
    const mine = d.mine ? readMine().find((x) => x.id === d.id) ?? null : null;
    // (a talk of your own: kept whole by its words; a talk of the app's: each figure by its key, figures/keep.ts)
    const kept = mine ? await readKept(d.id, mine).catch((): null => null) ?? new Map<string, string>() : await readFigureSet(d.id, keysOf(d, asks)).catch(() => new Map<string, string>());
    asks.forEach((a, i) => { if (kept.has(a.block)) { on.at(i); on.took(i, kept.get(a.block) ?? null); } });
    for (const [k, v] of kept) if (isInstrumentKey(k)) on.extra?.(k, v);
    const left = asks.map((a, i) => ({ a, i })).filter((x) => !kept.has(x.a.block));
    // (?nofig: the figures this device already drew are laid in, and no app is started for the rest)
    if (!left.length || bare) return;
    // (only the figures not kept are drawn, by the app in the frame, in one walk: the frame asks to be made wide for the wide views' figures, after the others, so the talk is opened once)
    const reused = !!frame, fit = (wide: boolean): void => {
      const size = wide ? WIDE_FRAME : MAC;
      if (frame) { frame.style.width = `${size.w}px`; frame.style.height = `${size.h}px`; }
    };
    if (!frame) frame = makeFrame();
    // (a book walks talk after talk in the one frame: each talk starts at the Mac's size)
    else fit(false);
    // (a figure drawn in the wide frame is marked, so the page prints it across the sheet: notes-wrap.ts WIDE_MARK)
    const mark = (wide: boolean | undefined, svg: string | null): string | null => (wide && svg ? svg.replace(/^<svg /, '<svg data-wide="" ') : svg);
    const sub: WalkHooks = { ...on, at: (j) => on.at(left[j]?.i ?? j), took: (j, svg) => on.took(left[j]?.i ?? j, mark(left[j]?.a.wide, svg)) };
    const only = left.length < asks.length ? { only: left.map((x) => x.a.block) } : {};
    await frameWalk(frame, win, ratio, { ...only, ready: reused, size: fit })(d, left.map((x) => x.a), sub);
  };
  const release = (): void => {
    if (frame) fadeAway(frame, D_SMALL, EASE_ARRIVE, (fn, ms) => clock.afterReal(fn, ms, 'notes-page'))();   // (under the sheet: nothing is seen go)
    frame = null;
  };
  return { walk, release, keysOf };
}

/** Opens the notes page for talk `id`: the Mac-size frame under the sheet, the figures drawn in it, then the notes written into this page. `env` is the page (a stand-in in the tests). */
export function runNotesPage(id: string, env: { doc: Document; win: Window } = { doc: document, win: window }): Run {
  const { doc, win } = env;
  // (the Complete Book: every chapter one talk's notes, made the way this page makes a talk's own; runBook)
  if (isBook(id) || picked(id).length) return runBook(id, env);
  const bare = new URLSearchParams(win.location.search).has('nofig');
  // (a page opened as a tab of its own (talk/library.ts, &tab) leaves the app in the tab it came from: it has no way back, the reader goes back to that tab)
  const tab = new URLSearchParams(win.location.search).has('tab');
  const back = tab ? undefined : new URL('./', win.location.href).href;
  // (the PDF this device finished from the same build and the same words is opened again, and nothing is drawn or laid: pdf-keep.ts findPdf)
  const made = madeKey(id, readMine().find((x) => x.id === id) ?? null);
  const deck = (tab ? reopened(win, id, made) : Promise.resolve(false)).then((went) => (went ? new Promise<null>(() => undefined) : loadDeck(id))).catch((): null => null);
  const { walk, release, keysOf } = pageWalk(env, bare);
  let whole = false;
  const run: Run = drawFigures(deck, {
    doc, walk, auto: true, bare, page: (slot) => firstPage(doc, slot),
    // (every figure drawn: kept on this device, each by its key (a talk of your own whole, by its words), so the next Print notes of this talk draws none of them)
    keep: (_id, figures) => {
      whole = true;
      void deck.then((d) => {
        if (!d) return;
        if (d.mine) void keepFigures(d.id, figures, readMine().find((x) => x.id === d.id) ?? null);
        else void keepFigureSet(d.id, keysOf(d, figureAsks(d)), figures, isInstrumentKey);
      });
    },
  }, (figures) => {
    // (the frame's app is let go before the notes' own numbers are worked out: never two engines at once)
    release();
    // (a notes tab of its own goes straight to the notes as a PDF, made here and shown by the browser's own viewer (notes-pdf.ts, owner 14 Dec: "just have the notes open as PDF right away");
    //  where a PDF could not be made, or in this tab with the app (no tab of its own), the notes page with its Print button, as before)
    const page = (): Promise<void> => import('../handout.ts').then((h) => h.openHandout(deck, win, figures, back));
    const pdf = tab ? import('../notes-pdf.ts').then((m) => m.openNotesPdf(deck, win, figures, { progress: pdfProgress, made: whole ? made : '' })) : Promise.resolve(false);
    void pdf.then((made) => (made ? undefined : page())).catch((e: unknown) => say(why(e)));
  }, () => say(W.notFound));
  /** the PDF's progress, on the sheet's own line and bar: from where the figures end (LAID_SHARE) to the whole */
  const pdfProgress = (done: number, words: string): void => run.progress?.(LAID_SHARE + (1 - LAID_SHARE) * Math.min(1, Math.max(0, done)), words);
  /** a failure, said on the sheet (its words line), with the way back */
  const say = (words: string): void => {
    const line = doc.querySelector('.nf-say'), t = doc.querySelector('.nf-title');
    if (t) t.textContent = 'The notes couldn’t be made';
    if (line) line.textContent = words;
    if (!back) return;
    const a = doc.createElement('a'); a.className = 'nf-btn nf-quiet nf-back'; a.href = back; a.textContent = 'Back to the app';
    doc.querySelector('.nf-acts')?.append(a);
  };
  return run;
}

/** Takes the tab to the PDF of `id` this device already finished, made of `made`; false where there is none. */
async function reopened(win: Window, id: string, made: string): Promise<boolean> {
  const url = await findPdf(keepEnvOf(win), new URL('./', win.location.href).href, id, made);
  if (url) win.location.replace(url);
  return !!url;
}

/** The words of the book's sheet (plain, a person's; HUMANIZED-DESIGN.md). */
export const BOOK_WORDS = {
  title: 'Complete Book',
  picked: (n: number) => `${n} talks`,
  chapter: (c: number, of: number, talk: string) => `Chapter ${c} of ${of}: ${talk}`,
  opening: 'Opening the talks…',
  figure: (c: number, of: number, talk: string, n: number, figs: number) => `Chapter ${c} of ${of}, ${talk}: figure\u00a0${n}\u00a0of\u00a0${figs}`,
  laying: 'Laying out the chapters',
  failed: 'The book couldn’t be made',
  noPdf: 'The PDF couldn’t be made on this device. Print each talk’s notes from the menu instead.',
  left: (talks: string) => `Left out, its notes couldn’t be made: ${talks}`,
} as const;

/** The title of a PDF of talks picked on the list (also its file's name). */
export const pickedTitle = (n: number): string => `Portal hypertension: ${n} talks`;

/** The Complete Book (?notes=book-core, ?notes=book) and the talks picked on the list (?notes=a,b): each chapter is that talk's printed notes, page for page,
 *  made by the same steps as a talk's own and put in one PDF (owner, 16 Dec 2026: "it should print the notes of those chapters really well"; tests/notes-book.test.ts). */
function runBook(id: string, env: { doc: Document; win: Window }): Run {
  const { doc, win } = env;
  const s = makeSheet(doc, FIG_WORDS.eyebrow, BOOK_WORDS.opening), { say } = s, move = barOf(s.fill), page = firstPage(doc, s.page);
  const own = picked(id), bare = new URLSearchParams(win.location.search).has('nofig');
  sayTalk(doc, s, own.length ? BOOK_WORDS.picked(own.length) : BOOK_WORDS.title);
  let stopped = false;
  /** the bar at `p` (0..1), with its words */
  const bar = (p: number, words?: string): void => { move(p); if (words !== undefined) say.textContent = words; };
  const fail = (words: string): void => { s.title.textContent = BOOK_WORDS.failed; say.textContent = words; };
  /** the figures' share of the bar; the laying out of the chapters and the PDF take the rest */
  const FIGS = 0.7;
  const { walk, release, keysOf } = pageWalk(env, bare);
  void (async () => {
    try {
      const [{ deckOrder }, { bookTalks, bookTitle }] = await Promise.all([import('../../../decks/registry.ts'), import('../notes-book.ts')]);
      const made = madeKey(id, null);
      if (await reopened(win, isBook(id) ? id : 'picked', made)) return;
      const ids = isBook(id) ? bookTalks(id, deckOrder()) : own;
      // (a selection is kept under one name, so its address stays short; `made` above tells one selection from another)
      const key = isBook(id) ? id : 'picked', title = (n: number): string => (isBook(id) ? bookTitle(id, n) : pickedTitle(n));
      const decks = (await Promise.all(ids.map((t) => loadDeck(t).catch((): null => null)))).filter((d): d is Deck => !!d);
      if (!decks.length) throw new Error('no talk to print');
      const parts: { deck: Deck; figures: Map<string, string> }[] = [];
      let whole = decks.length === ids.length;
      for (let c = 0; c < decks.length && !stopped; c++) {
        const d = decks[c]!, asks = figureAsks(d), figures = new Map<string, string>();
        const at = (n: number): number => (FIGS * (c + (asks.length ? Math.min(n, asks.length) / asks.length : 1))) / decks.length;
        bar(at(0), bare ? BOOK_WORDS.chapter(c + 1, decks.length, d.title) : BOOK_WORDS.figure(c + 1, decks.length, d.title, 1, asks.length));
        // (each chapter's first page stands while its figures are drawn)
        void page.open(d).catch(() => undefined);
        // (the same hooks drawFigures gives the walk for one talk: figure.block → its SVG, an instrument's picture by its key)
        const hooks: WalkHooks = {
          at: (i) => bar(at(i), BOOK_WORDS.figure(c + 1, decks.length, d.title, i + 1, asks.length)),
          took: (i, svg) => { bar(at(i + 1)); if (svg != null) { figures.set(asks[i]!.block, svg); page.took(asks[i]!.block, figures); } },
          extra: (key, svg) => { figures.set(key, svg); },
          stopped: () => stopped,
        };
        if (asks.length) await walk(d, asks, hooks).catch((e: unknown) => console.warn(`[notes] book: the figures of ${d.id} could not be drawn:`, e));
        // (kept as a talk's own Print notes keeps them, so printing the talk alone later draws none)
        if (!asks.every((a) => figures.has(a.block))) whole = false;
        else if (asks.length) void keepFigureSet(d.id, keysOf(d, asks), figures, isInstrumentKey);
        parts.push({ deck: d, figures });
      }
      // (the frame's app is let go before the notes' own numbers are worked out: never two engines at once)
      release();
      if (stopped) return;
      say.textContent = BOOK_WORDS.laying;
      const m = await import('../notes-pdf.ts');
      const left: string[] = [];
      const pdf = await m.makePartsPdf(parts, win, {
        talk: key, title: title(decks.length),
        progress: (done, words) => bar(FIGS + (1 - FIGS) * done, words),
        // (a talk whose notes cannot be made (its numbers did not come) is left out, and said, rather than costing the reader the whole book)
        lacking: (d) => { left.push(d?.title ?? 'a talk'); },
      });
      if (stopped) return;
      if (left.length) console.warn(`[notes] book: ${BOOK_WORDS.left(left.join(', '))}`);
      if (!pdf) { fail(BOOK_WORDS.noPdf); return; }
      await m.showPdf(win, pdf.bytes, pdf.talk, pdf.title, undefined, undefined, whole && !left.length ? made : '');
    } catch (e) {
      console.warn('[notes] book: not made:', e);
      release();
      if (!stopped) fail(why(e));
    }
  })();
  return { close: () => { stopped = true; page.close(); release(); }, progress: (p, words) => bar(p, words) };
}
