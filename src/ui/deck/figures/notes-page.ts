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
import { drawFigures, type Run, type Walk } from './run.ts';
import { isFigureMsg, type FigureMsg } from './protocol.ts';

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
export function frameWalk(frame: HTMLIFrameElement, win: Pick<Window, 'addEventListener' | 'removeEventListener'> & { location: { origin: string } }, ratio: number): Walk {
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
    const onMsg = (e: MessageEvent): void => {
      if (e.origin !== win.location.origin || e.source !== frame.contentWindow || !isFigureMsg(e.data)) return;
      const m = e.data;
      if (m.nf === 'hello') { again(); send({ nf: 'start', deck: deck.id, ratio }); }
      else if (m.nf === 'at') { again(); on.at(m.i); }
      else if (m.nf === 'shot' || m.nf === 'miss') { again(); on.took(m.i, m.nf === 'shot' ? m.svg : null); }
      else if (m.nf === 'done') end();
      else if (m.nf === 'failed') end(new Error(m.why));
    };
    win.addEventListener('message', onMsg as EventListener);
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
  const deck = loadDeck(id).catch((): null => null);
  if (!doc.getElementById('nf-frame-style')) {
    const st = doc.createElement('style'); st.id = 'nf-frame-style';
    // (on the screen and under the sheet, at the Mac's size: the part past a small screen's edge is drawn all the same)
    // (the page itself never scrolls or zooms out to the frame's width while it stands)
    st.textContent = `.nf-frame { position: fixed; left: 0; top: 0; width: ${MAC.w}px; height: ${MAC.h}px; border: 0; z-index: 2147481999; } .nf-drawing { overflow: hidden; }`;
    doc.head.append(st);
  }
  const frame = doc.createElement('iframe');
  frame.name = NOTES_FRAME; frame.title = 'The figures being drawn'; frame.setAttribute('aria-hidden', 'true'); frame.tabIndex = -1;
  frame.className = 'nf-frame';
  frame.src = new URL('./', win.location.href).href;
  doc.body.append(frame);
  doc.body.classList.add('nf-drawing');
  const back = new URL('./', win.location.href).href;
  const walk = frameWalk(frame, win, frameRatio(win.innerWidth, win.innerHeight, win.devicePixelRatio));
  const run: Run = drawFigures(deck, { doc, walk, auto: true }, (figures) => {
    // (the frame's app is let go before the notes' own numbers are worked out: never two engines at once)
    fadeAway(frame, D_SMALL, EASE_ARRIVE, (fn, ms) => clock.afterReal(fn, ms, 'notes-page'))();   // (under the sheet: nothing is seen go)
    void import('../handout.ts').then((h) => h.openHandout(deck, win, figures, back)).catch((e: unknown) => say(why(e)));
  }, () => say(W.notFound));
  /** a failure, said on the sheet (its words line), with the way back */
  const say = (words: string): void => {
    const line = doc.querySelector('.nf-say'), t = doc.querySelector('.nf-title');
    if (t) t.textContent = 'The notes couldn’t be made';
    if (line) line.textContent = words;
    const a = doc.createElement('a'); a.className = 'nf-btn nf-quiet nf-back'; a.href = back; a.textContent = 'Back to the app';
    doc.querySelector('.nf-acts')?.append(a);
  };
  return run;
}
