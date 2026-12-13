// Print notes with the slides' figures (owner, 13 Dec 2026: "if we could add figures with labels would be perfect"; he picked option A of recs.md): the figures are drawn on the reader's
// own device when Print notes is pressed, by the app itself in a small frame at the paper box's size (frame-child.ts), and laid into the notes with their names as real text.
// Nothing is stored in the repo, so a figure can never be older than the talk it prints.
//
// The flow is two taps (recs.md section 5): a tab may only open from a tap, and the figures are drawn while the app's own tab is in front (a tab behind gets no frames). Print notes covers
// the app with a quiet sheet that shows the figure being drawn and how far it has got; when the last is in, "Open the notes" opens them. A figure that could not be drawn prints none, never a
// wrong one; a talk whose frame did not start prints its notes as they were, without figures. The figures a talk drew are kept until the page is reloaded (a new build reloads it): the next
// Print notes of that talk opens at once, in one tap.
import { clock, type TimerId } from '../../../clock/frame.ts';
import type { Deck } from '../../../decks/schema.ts';
import { fadeAttrs, fadeAway, type FadeAxis } from '../../fade-dom.ts';
import { D_SMALL, EASE_ARRIVE } from '../../motion.ts';
import { NOTES_FRAME } from '../../../boot/started.ts';
import { figureAsks, BOX, type FigureAsk } from './blocks.ts';
import { isFigureMsg, type FigureMsg } from './protocol.ts';

/** The words of the sheet (plain, a person's; HUMANIZED-DESIGN.md). */
export const FIG_WORDS = {
  eyebrow: 'Lecture notes',
  title: 'Drawing the figures',
  ready: 'Ready to print',
  opening: 'Opening the talk on this device…',
  progress: (n: number, of: number) => `Figure ${n} of ${of}`,
  done: (n: number, of: number) => (n === of ? `All ${of} figures are drawn.` : `${n} of ${of} figures are drawn; the others print without a picture.`),
  none: 'This talk has no figures to draw.',
  failed: 'The figures could not be drawn on this device. The notes print without them.',
  open: 'Open the notes',
  cancel: 'Cancel',
  frame: 'The figure being drawn',
} as const;

/** The longest the frame may take to start and open the talk, and to draw one figure, ms of real time; past it the run goes on without that figure. */
export const START_MS = 90000, FIGURE_MS = 45000;


export interface RunEnv {
  doc: Document;
  win: Pick<Window, 'addEventListener' | 'removeEventListener'> & { location: { origin: string } };
  /** the app's own address, for the frame */
  frameUrl: string;
  /** a built-in talk whose every figure was drawn: the menu keeps them for this visit (talk/library.ts), so the next Print notes opens in one tap */
  keep?: (id: string, figures: ReadonlyMap<string, string>) => void;
}
export interface Run {
  /** the reader closed the sheet (Cancel, or after Open the notes) */
  close(): void;
}

const STYLE_ID = 'nf-style';
const CSS = `
.nf-sheet { position: fixed; inset: 0; z-index: 2147482000; display: flex; align-items: center; justify-content: center; padding: 24px 16px; box-sizing: border-box;
  background: var(--bg); color: var(--text); font-family: var(--font-ui); touch-action: none; overscroll-behavior: none; animation: nf-in var(--d-small) var(--ease-arrive) both; }
.nf-col { display: flex; flex-direction: column; align-items: center; gap: 12px; width: ${BOX.tall.w}px; max-width: 100%; text-align: center; }
.nf-eyebrow { margin: 0; font-size: 12px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--text-3); }
.nf-title { margin: 0; font-size: 20px; font-weight: 600; line-height: 1.25; }
.nf-say { margin: 0; min-height: 2.9em; font-size: 15px; line-height: 1.45; color: var(--text-2); font-variant-numeric: tabular-nums; }
.nf-stage { width: ${BOX.tall.w}px; max-width: 100%; }
.nf-room { display: grid; place-items: center; height: ${BOX.tall.h}px; }
.nf-room > * { grid-area: 1 / 1; }
.nf-room iframe { display: block; width: ${BOX.wide.w}px; height: ${BOX.wide.h}px; border: 0; border-radius: var(--r-card); background: var(--bg); }
.nf-pic { width: ${BOX.wide.w}px; max-width: 100%; overflow: hidden; border-radius: var(--r-card); animation: nf-in var(--d-small) var(--ease-arrive) both; }
.nf-pic svg { display: block; width: 100%; height: auto; }
.nf-acts { display: flex; justify-content: center; } .nf-btn + .nf-btn { margin-inline-start: 10px; }
.nf-btn { min-height: 44px; padding: 0 20px; border-radius: var(--r-control); border: 0; font: inherit; font-size: 15px; font-weight: 600; cursor: pointer;
  background: var(--text); color: var(--bg); }
.nf-btn.nf-quiet { background: transparent; color: var(--text-2); }
@keyframes nf-in { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .nf-sheet, .nf-pic { animation: none; } }`;

/** The one fade's attributes on a plain element (fade.tsx fadeAttrs): shown, or easing away and inert at once. */
function fade(e: HTMLElement, on: boolean, axis: FadeAxis): void {
  const a = fadeAttrs(on, axis);
  e.setAttribute('data-fade', a['data-fade']); e.setAttribute('data-fade-axis', axis);
  if (a.inert) e.setAttribute('inert', ''); else e.removeAttribute('inert');
}
/** One element, with its class and words. */
function el<K extends keyof HTMLElementTagNameMap>(doc: Document, tag: K, cls: string, text = ''): HTMLElementTagNameMap[K] {
  const e = doc.createElement(tag);
  e.className = cls;
  if (text) e.textContent = text;
  return e;
}

/**
 * Covers the app with the sheet, draws `deck`'s figures in the frame, and calls `open` with them when the reader taps Open the notes (inside that tap, so the notes' tab is not blocked).
 * `deck` may still be being read. A talk with no figure, or one whose frame did not start, offers Open the notes at once with what it has (no figure).
 */
export function drawFigures(deck: Promise<Deck | null>, env: RunEnv, open: (figures: ReadonlyMap<string, string>) => void, gone?: (why: string) => void): Run {
  const { doc, win } = env;
  if (!doc.getElementById(STYLE_ID)) { const st = doc.createElement('style'); st.id = STYLE_ID; st.textContent = CSS; doc.head.append(st); }
  const sheet = el(doc, 'div', 'nf-sheet'), col = el(doc, 'div', 'nf-col');
  // (a cover, not a dialog: the app under it is made inert while it stands, so nothing behind it is reached by a tap, the keyboard or a screen reader)
  sheet.setAttribute('role', 'region'); sheet.setAttribute('aria-labelledby', 'nf-title');
  const app = doc.getElementById('root');
  app?.setAttribute('inert', '');
  const title = el(doc, 'h2', 'nf-title', FIG_WORDS.title); title.id = 'nf-title';
  const say = el(doc, 'p', 'nf-say', FIG_WORDS.opening); say.setAttribute('aria-live', 'polite');
  // (the figure's room: it gives its height back, easing, only when a talk has no figure to draw; fade.tsx)
  const stage = el(doc, 'div', 'nf-stage'), room = el(doc, 'div', 'nf-room fade-in'), frame = doc.createElement('iframe');
  fade(stage, true, 'y');
  frame.name = NOTES_FRAME; frame.title = FIG_WORDS.frame; frame.setAttribute('aria-hidden', 'true'); frame.tabIndex = -1;
  room.append(frame); stage.append(room);
  const acts = el(doc, 'div', 'nf-acts'), cancel = el(doc, 'button', 'nf-btn nf-quiet', FIG_WORDS.cancel), go = el(doc, 'button', 'nf-btn');
  // (Open the notes comes in once the figures are drawn, its room easing open beside Cancel; fade.tsx)
  go.append(el(doc, 'span', 'fade-in', FIG_WORDS.open)); fade(go, false, 'x');
  cancel.type = 'button'; go.type = 'button';
  acts.append(cancel, go);
  col.append(el(doc, 'p', 'nf-eyebrow', FIG_WORDS.eyebrow), title, say, stage, acts);
  sheet.append(col);
  doc.body.append(sheet);

  const figures = new Map<string, string>();
  let asks: FigureAsk[] = [], d: Deck | null = null, at = -1, drawn = 0, closed = false, timer: TimerId | null = null;
  const after = (fn: () => void, ms: number): unknown => clock.afterReal(fn, ms, 'notes-figures');
  const later = (ms: number, fn: () => void): void => { clock.cancel(timer); timer = clock.afterReal(fn, ms, 'notes-figures'); };
  const send = (m: FigureMsg): void => { try { frame.contentWindow?.postMessage(m, win.location.origin); } catch { /* (the frame is gone) */ } };

  const finish = (words: string): void => {
    clock.cancel(timer); timer = null;
    send({ nf: 'stop' });
    // (the frame's app is let go once its work is done, its GL and its engine freed; the last figure drawn stands in its place, so the sheet keeps its shape)
    const last = [...figures.values()].at(-1);
    if (last) { const pic = el(doc, 'div', 'nf-pic'); pic.innerHTML = last; room.append(pic); } else fade(stage, false, 'y');
    fadeAway(frame, D_SMALL, EASE_ARRIVE, after);
    say.textContent = words;
    title.textContent = FIG_WORDS.ready;
    fade(go, true, 'x');
    if (d && !d.mine && asks.length && figures.size === asks.length) env.keep?.(d.id, figures);
  };
  const next = (): void => {
    at++;
    if (at >= asks.length) { finish(FIG_WORDS.done(drawn, asks.length)); return; }
    const a = asks[at]!, s = d!.slides.find((x) => x.id === a.slide);
    say.textContent = FIG_WORDS.progress(at + 1, asks.length);
    later(FIGURE_MS, next);
    send({ nf: 'take', i: at, slide: a.slide, title: s?.title ?? a.slide });
  };
  const onMsg = (e: MessageEvent): void => {
    if (closed || e.origin !== win.location.origin || e.source !== frame.contentWindow || !isFigureMsg(e.data)) return;
    const m = e.data;
    if (m.nf === 'hello' && d) send({ nf: 'start', deck: d.id });
    else if (m.nf === 'ready' && at < 0) next();
    else if (m.nf === 'failed') finish(FIG_WORDS.failed);
    else if ((m.nf === 'shot' || m.nf === 'miss') && m.i === at) {
      if (m.nf === 'shot') { figures.set(asks[at]!.block, m.svg); drawn++; }
      else console.warn(`[notes] figure ${at + 1} of ${asks.length} printed without a picture: ${m.why}`);
      next();
    }
  };
  win.addEventListener('message', onMsg as EventListener);

  const close = (): void => {
    if (closed) return;
    closed = true;
    clock.cancel(timer);
    win.removeEventListener('message', onMsg as EventListener);
    send({ nf: 'stop' });
    app?.removeAttribute('inert');
    // (it eases out where it stands, then goes; fade.tsx)
    fadeAway(sheet, D_SMALL, EASE_ARRIVE, after);
  };
  cancel.addEventListener('click', close);
  go.addEventListener('click', () => { open(figures); close(); });

  void deck.then((got) => {
    if (closed) return;
    if (!got) { close(); gone?.('no-talk'); return; }
    d = got;
    asks = figureAsks(got);
    if (!asks.length) { finish(FIG_WORDS.none); return; }
    // (the frame starts only now: the talk is known, and the sheet is already up)
    later(START_MS, () => finish(FIG_WORDS.failed));
    frame.src = env.frameUrl;
  }, () => { if (!closed) { close(); gone?.('no-talk'); } });
  return { close };
}
