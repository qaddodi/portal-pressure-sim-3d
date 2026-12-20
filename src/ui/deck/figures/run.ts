// Print notes with the slides' figures (owner, 13 Dec 2026: "if we could add figures with labels would be perfect"; he picked option A of recs.md): the figures are drawn on the reader's
// own device when Print notes is pressed, by the app the reader has open (in-app.ts walks the talk the way Settings > Capture does), and laid into the notes with their names as real text.
// Nothing is stored in the repo, so a figure can never be older than the talk it prints.
//
// The flow is two taps (recs.md section 5): a tab may only open from a tap, and the figures are drawn while the app's own tab is in front (a tab behind gets no frames). Print notes covers
// the app with a quiet sheet with a progress bar (14 Dec 2026, Mohammad: "I keep seeing the figures being drawn it's so weird ... I see loading bar"): the figures are never shown as they are
// drawn, only how far the notes have got; when the last is in and the app is put back as it was, "Open the notes" opens them. A figure that
// could not be drawn prints none, never a wrong one; a walk that failed prints the notes as they were, without figures. The figures a talk drew are kept until the page is reloaded (a new
// build reloads it): the next Print notes of that talk opens at once, in one tap.
import { clock } from '../../../clock/frame.ts';
import type { Deck } from '../../../decks/schema.ts';
import { fadeAttrs, fadeAway, type FadeAxis } from '../../fade-dom.ts';
import { D_SMALL, EASE_ARRIVE } from '../../motion.ts';
import { figureAsks, type FigureAsk } from './blocks.ts';

/** The progress bar's width, CSS px (the sheet's column). */
export const BAR_W = 300;

/** The words of the sheet (plain, a person's; HUMANIZED-DESIGN.md). */
export const FIG_WORDS = {
  eyebrow: 'Lecture notes',
  title: 'Preparing the notes',
  ready: 'Ready to print',
  opening: 'Opening the talk…',
  progress: (n: number, of: number) => `Figure ${n} of ${of}`,
  done: (n: number, of: number) => (n === of ? `All ${of} figures are drawn.` : `${n} of ${of} figures are drawn; the others print without a picture.`),
  none: 'This talk has no figures to draw.',
  failed: 'The figures couldn’t be drawn on this device. The notes print without them.',
  stopping: 'Putting the app back as it was…',
  laying: 'Laying out the notes',
  open: 'Open the notes',
  cancel: 'Cancel',
  skip: 'Notes without figures',
} as const;

/** What the walk is told and asked as it goes (in-app.ts). */
export interface WalkHooks {
  /** figure `i` is being drawn now */
  at(i: number): void;
  /** figure `i` is drawn (its SVG), or could not be (null) */
  took(i: number, svg: string | null): void;
  /** an instrument's picture of a slide, drawn at the slide's state (protocol.ts isInstrumentKey); optional: the old walk draws none */
  extra?(key: string, svg: string): void;
  /** Cancel was tapped: draw no more */
  stopped(): boolean;
}
/** Walks the talk and draws each figure asked for; resolves once the app is put back as it was. */
export type Walk = (deck: Deck, asks: readonly FigureAsk[], on: WalkHooks) => Promise<void>;

export interface RunEnv {
  doc: Document;
  /** the app's walk (in-app.ts walkInApp; a stand-in in the tests) */
  walk: Walk;
  /** a built-in talk whose every figure was drawn: the menu keeps them for this visit (talk/library.ts), so the next Print notes opens in one tap */
  keep?: (id: string, figures: ReadonlyMap<string, string>) => void;
  /** the notes page (notes-page.ts): the notes are laid out in this page as soon as the walk ends, with no tap; the way out is "Notes without figures" */
  auto?: boolean;
}
export interface Run {
  /** the reader closed the sheet (Cancel, or after Open the notes) */
  close(): void;
  /** advance the same bar and percentage readout monotonically (0..1) with optional status words */
  progress?(p: number, words?: string): void;
}

/** The bar's share for the talk's opening, and where it stands once the figures are in and the notes are being laid out. */
const OPENING_SHARE = 0.12;
/** Where the figures end on the bar and the notes' own laying and drawing begin (20 Dec: at 0.94 the whole PDF had 6 points of the bar, and stood at 94% while it laid the talk). */
export const LAID_SHARE = 0.6;
/** The bar's share once `n` of `of` figures are done: the opening, then the figures evenly, up to where the laying out begins. Pure. */
export const shareAt = (n: number, of: number): number => (of > 0 ? OPENING_SHARE + ((LAID_SHARE - OPENING_SHARE) * Math.min(n, of)) / of : LAID_SHARE);

const STYLE_ID = 'nf-style';
const CSS = `
.nf-sheet { position: fixed; inset: 0; z-index: 2147482000; display: flex; align-items: center; justify-content: center; padding: 24px 16px; box-sizing: border-box;
  background: var(--bg); color: var(--text); font-family: var(--font-ui); touch-action: none; overscroll-behavior: none; animation: nf-in var(--d-small) var(--ease-arrive) both; }
.nf-col { display: flex; flex-direction: column; align-items: center; gap: 12px; width: ${BAR_W}px; max-width: 100%; text-align: center; }
.nf-eyebrow { margin: 0; font-size: 12px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--text-3); }
.nf-title { margin: 0; font-size: 20px; font-weight: 600; line-height: 1.25; }
.nf-say { margin: 0; min-height: 2.9em; font-size: 15px; line-height: 1.45; color: var(--text-2); font-variant-numeric: tabular-nums; }
.nf-stage { width: ${BAR_W}px; max-width: 100%; padding: 6px 0 10px; }
.nf-track { height: 4px; border-radius: 2px; overflow: hidden; background: color-mix(in srgb, var(--text) 12%, transparent); }
.nf-fill { height: 100%; border-radius: 2px; background: var(--text); transform-origin: 0 50%; transform: scaleX(0); transition: transform 280ms var(--ease-arrive); }
.nf-pct { margin: 8px 0 0; font-size: 13px; font-weight: 600; line-height: 1.2; color: var(--text-2); font-variant-numeric: tabular-nums; font-feature-settings: "tnum"; }
.nf-acts { display: flex; justify-content: center; } .nf-btn + .nf-btn { margin-inline-start: 10px; }
.nf-btn { min-height: 44px; padding: 0 20px; border-radius: var(--r-control); border: 0; font: inherit; font-size: 15px; font-weight: 600; cursor: pointer;
  background: var(--text); color: var(--bg); }
.nf-btn.nf-quiet { background: transparent; color: var(--text-2); }
@keyframes nf-in { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .nf-sheet { animation: none; } .nf-fill { transition: none; } }`;

/** The sheet's style, put in `doc` once (the Complete Book's sheet wears it too: notes-page.ts runBook). */
export function sheetStyle(doc: Document): void {
  if (!doc.getElementById(STYLE_ID)) { const st = doc.createElement('style'); st.id = STYLE_ID; st.textContent = CSS; doc.head.append(st); }
}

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
 * Covers the app with the sheet, has the app draw `deck`'s figures under it, and calls `open` with them when the reader taps Open the notes (inside that tap, so the notes' tab is not blocked).
 * `deck` may still be being read. A talk with no figure, or a walk that failed, offers Open the notes with what it has.
 */
export function drawFigures(deck: Promise<Deck | null>, env: RunEnv, open: (figures: ReadonlyMap<string, string>) => void, gone?: (why: string) => void): Run {
  const { doc } = env;
  sheetStyle(doc);
  const sheet = el(doc, 'div', 'nf-sheet'), col = el(doc, 'div', 'nf-col');
  // (a cover, not a dialog: the app under it is made inert while it stands, so nothing behind it is reached by a tap, the keyboard or a screen reader; the walk moves it by its stores)
  sheet.setAttribute('role', 'region'); sheet.setAttribute('aria-labelledby', 'nf-title');
  const app = doc.getElementById('root');
  app?.setAttribute('inert', '');
  const title = el(doc, 'h2', 'nf-title', FIG_WORDS.title); title.id = 'nf-title';
  const say = el(doc, 'p', 'nf-say', FIG_WORDS.opening); say.setAttribute('aria-live', 'polite');
  // (the progress bar: how far the notes have got, never the figures themselves; it eases along by its transform, and gives its height back, easing, only when a talk has no figure; fade.tsx)
  const stage = el(doc, 'div', 'nf-stage'), track = el(doc, 'div', 'nf-track'), fill = el(doc, 'div', 'nf-fill'), pct = el(doc, 'p', 'nf-pct', '6%');
  fill.setAttribute('role', 'progressbar'); fill.setAttribute('aria-labelledby', 'nf-title'); fill.setAttribute('aria-valuemin', '0'); fill.setAttribute('aria-valuemax', '100');
  fade(stage, true, 'y');
  track.append(fill); stage.append(track, pct);
  const acts = el(doc, 'div', 'nf-acts'), cancel = el(doc, 'button', 'nf-btn nf-quiet'), go = el(doc, 'button', 'nf-btn');
  // (Open the notes comes in once the figures are drawn, its room easing open as Cancel's gives way; fade.tsx)
  cancel.append(el(doc, 'span', 'fade-in', env.auto ? FIG_WORDS.skip : FIG_WORDS.cancel)); fade(cancel, true, 'x');
  go.append(el(doc, 'span', 'fade-in', FIG_WORDS.open)); fade(go, false, 'x');
  cancel.type = 'button'; go.type = 'button';
  acts.append(cancel, go);
  col.append(el(doc, 'p', 'nf-eyebrow', FIG_WORDS.eyebrow), title, say, stage, acts);
  sheet.append(col);
  doc.body.append(sheet);

  const figures = new Map<string, string>();
  let asks: FigureAsk[] = [], drawn = 0, stopped = false, closed = false, high = 0;
  const after = (fn: () => void, ms: number): unknown => clock.afterReal(fn, ms, 'notes-figures');
  /** the bar at `p` (0..1): monotonic, its transform only, eased by the sheet's own transition, with tabular % readout */
  const bar = (p: number): void => {
    const v = Math.max(high, Math.max(0, Math.min(1, p)));
    high = v;
    const n = Math.round(v * 100);
    fill.style.transform = `scaleX(${v.toFixed(3)})`;
    fill.setAttribute('aria-valuenow', String(n));
    pct.textContent = `${n}%`;
  };
  bar(OPENING_SHARE / 2);
  const finish = (words: string): void => {
    if (closed) return;
    if (env.auto) {
      // (the notes page: what was drawn goes straight into the notes, laid out in this page; the sheet stands until they replace it)
      say.textContent = stopped ? FIG_WORDS.skip : words;
      title.textContent = FIG_WORDS.laying;
      bar(LAID_SHARE);
      fade(cancel, false, 'x');
      closed = true;
      if (dk && !stopped && asks.length && asks.every((a) => figures.has(a.block))) env.keep?.(dk.id, figures);
      open(stopped ? new Map() : figures);
      return;
    }
    if (stopped) { close(); return; }
    if (!drawn) fade(stage, false, 'y'); else bar(1);
    say.textContent = words;
    title.textContent = FIG_WORDS.ready;
    fade(cancel, false, 'x'); fade(go, true, 'x');
    if (dk && !dk.mine && asks.length && asks.every((a) => figures.has(a.block))) env.keep?.(dk.id, figures);
  };
  let dk: Deck | null = null;

  const close = (): void => {
    if (closed) return;
    closed = true;
    app?.removeAttribute('inert');
    // (it eases out where it stands, then goes; fade.tsx)
    fadeAway(sheet, D_SMALL, EASE_ARRIVE, after);
  };
  // (Cancel stops the walk after the figure it is on; the sheet stays until the app is put back as it was, so nothing half-walked is ever seen)
  cancel.addEventListener('click', () => { if (stopped) return; stopped = true; if (!env.auto) say.textContent = FIG_WORDS.stopping; cancel.setAttribute('inert', ''); });
  go.addEventListener('click', () => { open(figures); close(); });

  const hooks: WalkHooks = {
    at: (i) => { say.textContent = FIG_WORDS.progress(i + 1, asks.length); bar(shareAt(i, asks.length)); },
    took: (i, svg) => { bar(shareAt(i + 1, asks.length)); if (svg == null) return; if (!figures.has(asks[i]!.block)) drawn++; figures.set(asks[i]!.block, svg); },
    extra: (key, svg) => { figures.set(key, svg); },
    stopped: () => stopped,
  };
  void deck.then((got) => {
    if (closed) return;
    if (!got) { if (!env.auto) close(); gone?.('no-talk'); return; }
    dk = got;
    asks = figureAsks(got);
    if (!asks.length) { finish(FIG_WORDS.none); return; }
    env.walk(got, asks, hooks).then(() => finish(FIG_WORDS.done(drawn, asks.length)), (e: unknown) => {
      console.warn('[notes] the figures could not be drawn:', e);
      finish(FIG_WORDS.failed);
    });
  }, () => { if (!closed) { if (!env.auto) close(); gone?.('no-talk'); } });
  return {
    close,
    progress: (p: number, words?: string) => {
      if (words !== undefined) say.textContent = words;
      bar(p);
    },
  };
}
