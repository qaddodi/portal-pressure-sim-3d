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
import { drawFigures, type Run, type Walk, type WalkHooks } from './run.ts';
import { isFigureMsg, isInstrumentKey, type FigureMsg } from './protocol.ts';
import { readKept, keepFigures, readFigureSet, keepFigureSet, readPrebakedFigures } from './keep.ts';
import { figureKey } from './figure-key.ts';
import { figureAsks, WIDE_FRAME, type FigureAsk } from './blocks.ts';
import { readMine } from '../script-library.ts';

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
  o: { only?: string[]; ready?: boolean } = {},
): Walk {
  return (deck: Deck, _asks, on) => new Promise<void>((done, fail) => {
    let timer = clock.afterReal(() => end(new Error('the app did not start in the frame')), HELLO_MS, 'notes-page');
    let poll = clock.afterReal(function look() { if (on.stopped()) { send({ nf: 'stop' }); end(); } else poll = clock.afterReal(look, 200, 'notes-page'); }, 200, 'notes-page');
    const send = (m: FigureMsg): void => { try { frame.contentWindow?.postMessage(m, win.location.origin); } catch { /* (the frame is gone) */ } };
    const again = (): void => { clock.cancel(timer); timer = clock.afterReal(() => end(), FIGURE_MS, 'notes-page'); };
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
      else if (m.nf === 'at') { again(); on.at(m.i); }
      else if (m.nf === 'shot' || m.nf === 'miss') { again(); on.took(m.i, m.nf === 'shot' ? m.svg : null); }
      else if (m.nf === 'extra') { again(); on.extra?.(m.key, m.svg); }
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

/** Opens the notes page for talk `id`: the Mac-size frame under the sheet, the figures drawn in it, then the notes written into this page. `env` is the page (a stand-in in the tests). */
export function runNotesPage(id: string, env: { doc: Document; win: Window } = { doc: document, win: window }): Run {
  const { doc, win } = env;
  const qs = new URLSearchParams(win.location.search);
  // Instant 1-page Bedside Pocket Card (?notes=<id>&pocket=1) or Complete Book (?notes=book): pure HTML, zero WebGL wait.
  if (id === 'book' || qs.has('pocket')) {
    let stopped = false;
    const done = (async () => {
      try {
        if (id === 'book') {
          const [{ deckOrder, loadBuiltin }, { completeBookHTML }] = await Promise.all([import('../../../decks/registry.ts'), import('../notes-book.ts')]);
          const loaded = (await Promise.all(deckOrder().map((k) => loadBuiltin(k)))).filter((d): d is Deck => !!d);
          if (stopped) return;
          doc.open(); doc.write(completeBookHTML(loaded)); doc.close();
        } else {
          const [d, { pocketCardHTML }] = await Promise.all([loadDeck(id).catch((): null => null), import('../notes-pocket.ts')]);
          if (stopped) return;
          if (!d) { doc.body.textContent = W.notFound; return; }
          doc.open(); doc.write(pocketCardHTML(d)); doc.close();
        }
      } catch {
        if (!stopped) doc.body.textContent = W.notesFailed;
      }
    })();
    void done;
    return { close: () => { stopped = true; } };
  }
  const deck = loadDeck(id).catch((): null => null);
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
  // (a page opened as a tab of its own (talk/library.ts, &tab) leaves the app in the tab it came from: it has no way back, the reader goes back to that tab)
  const tab = new URLSearchParams(win.location.search).has('tab');
  const back = tab ? undefined : new URL('./', win.location.href).href;
  const ratio = frameRatio(win.innerWidth, win.innerHeight, win.devicePixelRatio);
  /** each figure's key (figure-key.ts), for a talk of the app's own: a figure is kept on this device by it, until its slide view changes */
  const keysOf = (d: Deck, asks: readonly FigureAsk[]): Map<string, string> => new Map(asks.map((a) => [a.block, figureKey(d, a)]));
  const walk: Walk = async (d, asks, on) => {
    const mine = d.mine ? readMine().find((x) => x.id === d.id) ?? null : null;
    // (a talk of your own: kept whole by its words; a talk of the app's: each figure by its key, figures/keep.ts)
    const kept = mine ? await readKept(d.id, mine).catch((): null => null) ?? new Map<string, string>() : await readFigureSet(d.id, keysOf(d, asks)).catch(() => new Map<string, string>());
    if (!mine && asks.some((a) => !kept.has(a.block))) {
      for (const [k, v] of await readPrebakedFigures(d.id)) if (!kept.has(k)) kept.set(k, v);
    }
    asks.forEach((a, i) => { if (kept.has(a.block)) { on.at(i); on.took(i, kept.get(a.block) ?? null); } });
    for (const [k, v] of kept) if (isInstrumentKey(k)) on.extra?.(k, v);
    const left = asks.map((a, i) => ({ a, i })).filter((x) => !kept.has(x.a.block));
    if (!left.length) return;
    // (only the figures not kept are drawn, by the app in the frame; reuse the one booted iframe and resize it in place for wide figures instead of cold-booting a second app)
    const parts = [{ size: undefined, part: left.filter((x) => !x.a.wide) }, { size: WIDE_FRAME, part: left.filter((x) => x.a.wide) }].filter((x) => x.part.length);
    for (const { size, part } of parts) {
      if (on.stopped()) break;
      const reused = !!frame;
      if (!frame) frame = makeFrame(size);
      else if (size) { frame.style.width = `${size.w}px`; frame.style.height = `${size.h}px`; }
      // (a figure drawn in the wide frame is marked, so the page prints it across the sheet: notes-wrap.ts WIDE_MARK)
      const mark = (svg: string | null): string | null => (size && svg ? svg.replace(/^<svg /, '<svg data-wide="" ') : svg);
      const sub: WalkHooks = { ...on, at: (j) => on.at(part[j]?.i ?? j), took: (j, svg) => on.took(part[j]?.i ?? j, mark(svg)) };
      await frameWalk(frame, win, ratio, { ...(part.length < asks.length ? { only: part.map((x) => x.a.block) } : {}), ready: reused })(d, part.map((x) => x.a), sub);
    }
  };
  const run: Run = drawFigures(deck, {
    doc, walk, auto: true,
    // (every figure drawn: kept on this device, each by its key (a talk of your own whole, by its words), so the next Print notes of this talk draws none of them)
    keep: (_id, figures) => {
      void deck.then((d) => {
        if (!d) return;
        if (d.mine) void keepFigures(d.id, figures, readMine().find((x) => x.id === d.id) ?? null);
        else void keepFigureSet(d.id, keysOf(d, figureAsks(d)), figures, isInstrumentKey);
      });
    },
  }, (figures) => {
    // (the frame's app is let go before the notes' own numbers are worked out: never two engines at once)
    if (frame) fadeAway(frame, D_SMALL, EASE_ARRIVE, (fn, ms) => clock.afterReal(fn, ms, 'notes-page'))();   // (under the sheet: nothing is seen go)
    // (a notes tab of its own goes straight to the notes as a PDF, made here and shown by the browser's own viewer (notes-pdf.ts, owner 14 Dec: "just have the notes open as PDF right away");
    //  where a PDF could not be made, or in this tab with the app (no tab of its own), the notes page with its Print button, as before)
    const page = (): Promise<void> => import('../handout.ts').then((h) => h.openHandout(deck, win, figures, back));
    const pdf = tab ? import('../notes-pdf.ts').then((m) => m.openNotesPdf(deck, win, figures, { progress: pdfProgress })) : Promise.resolve(false);
    void pdf.then((made) => (made ? undefined : page())).catch((e: unknown) => say(why(e)));
  }, () => say(W.notFound));
  /** the PDF's progress, on the sheet's own line, bar and % readout: from where the notes were laid out (0.94) to 100% */
  const pdfProgress = (done: number, words: string): void => {
    const p = 0.94 + 0.06 * Math.min(1, Math.max(0, done));
    if (run.progress) { run.progress(p, words); return; }
    const line = doc.querySelector('.nf-say'), fill = doc.querySelector<HTMLElement>('.nf-fill'), pct = doc.querySelector('.nf-pct');
    if (line) line.textContent = words;
    if (fill) { fill.style.transform = `scaleX(${p.toFixed(3)})`; fill.setAttribute('aria-valuenow', String(Math.round(p * 100))); }
    if (pct) pct.textContent = `${Math.round(p * 100)}%`;
  };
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
