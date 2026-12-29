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
import type { FirstPage } from './first-page.ts';

// lint-ok raw-colour: a printed page is white under every look, and the first paint has no tokens to read
const PAPER_LOOK = 'background: #fff; box-shadow: 0 1px 2px rgba(40, 32, 20, .10), 0 14px 36px rgba(40, 32, 20, .14);';
/** The sheet's grid (his pick, 22 Dec: "screen B"): page 1 of the notes at the left, the words beside it; on a phone held upright the page stands over them. The first paint wears the same
 *  declarations (index.html, held equal by tests/notes-cover.test.ts), so nothing moves when the sheet takes over. */
export const GRID = {
  box: 'container-type: size; padding: 24px;',
  col: '--ph: min(70cqh, 660px, 60cqw); display: grid; grid-template: "p ." 1fr "p n" auto "p b" auto "p s" auto "p ." 1fr / auto minmax(0, 340px); column-gap: min(56px, 5cqw); '
    + 'height: 100%; max-width: 100%; text-align: left; box-sizing: border-box;',
  narrow: '--ph: min(50cqh, 420px); grid-template: "p" auto "." 20px "n" auto "b" auto "s" auto / calc(var(--ph) * .7737); row-gap: 0; align-content: center; justify-content: center;',
  page: 'grid-area: p; align-self: center; height: var(--ph); width: calc(var(--ph) * .7737); ' + PAPER_LOOK,
  /** two lines of title, its last line standing on the line under it */
  title: 'font-size: 26px; font-weight: 600; line-height: 1.2; letter-spacing: -.01em; height: 2.4em;',
  /** the longest name takes two lines of a phone's column too */
  titleNarrow: 'font-size: 22px;',
  sub: 'margin: 8px 0 0; font-size: 15px; font-weight: 400; line-height: 1.45;',
  stage: 'grid-area: b; width: 100%; padding: 22px 0 14px; box-sizing: border-box;',
  foot: 'grid-area: s; height: 96px;',
} as const;
/** The page's and the words' narrow form comes at this width of the sheet. */
export const NARROW = '(max-width: 640px)';

/** The words of the sheet (plain, a person's; HUMANIZED-DESIGN.md). */
export const FIG_WORDS = {
  eyebrow: 'Lecture notes',
  pages: (n: number) => `, ${n} pages`,
  title: 'Preparing the notes',
  opening: 'Opening the talk…',
  progress: (n: number, of: number) => `Drawing figure ${n} of ${of}`,
  done: (n: number, of: number) => (n === of ? `All ${of} figures are drawn.` : `${n} of ${of} figures are drawn; the others print without a picture.`),
  none: 'This talk has no figures to draw.',
  failed: 'The figures couldn’t be drawn on this device. The notes print without them.',
  stopping: 'Putting the app back as it was…',
  laying: 'Laying out the notes',
  open: 'Open the notes',
  cancel: 'Cancel',
  skip: 'Skip the figures',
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
  /** the notes page (notes-page.ts): the notes are laid out in this page as soon as the walk ends, with no tap; the way out is "Skip the figures" */
  auto?: boolean;
  /** the notes page: page 1 of the notes, in the sheet's white page (first-page.ts) */
  page?: (slot: HTMLElement) => FirstPage;
  /** no figure is drawn (?nofig): there is nothing to skip */
  bare?: boolean;
}
export interface Run {
  /** the reader closed the sheet (Cancel, or after Open the notes) */
  close(): void;
  /** advance the same bar monotonically (0..1) with optional status words */
  progress?(p: number, words?: string): void;
}

/** The bar's share for the talk's opening, and where it stands once the figures are in and the notes are being laid out. */
const OPENING_SHARE = 0.12;
/** Where the figures end on the bar and the notes' own laying and drawing begin (20 Dec: at 0.94 the whole PDF had 6 points of the bar, and stood at 94% while it laid the talk;
 *  22 Dec: 0.6 was half a minute of laying, which a recorded layout does in seconds). */
export const LAID_SHARE = 0.8;
/** The bar's share once `n` of `of` figures are done: the opening, then the figures evenly, up to where the laying out begins. Pure. */
export const shareAt = (n: number, of: number): number => (of > 0 ? OPENING_SHARE + ((LAID_SHARE - OPENING_SHARE) * Math.min(n, of)) / of : LAID_SHARE);

const STYLE_ID = 'nf-style';
const CSS = `
.nf-sheet { position: fixed; inset: 0; z-index: 2147482000; box-sizing: border-box; ${GRID.box}
  background: var(--bg); color: var(--text); font-family: var(--font-ui); touch-action: none; overscroll-behavior: none; animation: nf-in var(--d-small) var(--ease-arrive) both; }
.nf-col { ${GRID.col} justify-content: center; }
.nf-page { ${GRID.page} position: relative; overflow: hidden; }
.nf-paper { position: absolute; left: 0; top: 0; width: 816px; height: 1056px; border: 0; transform-origin: 0 0; opacity: 0; transition: opacity 500ms var(--ease-arrive); }
.nf-name { grid-area: n; }
.nf-title { margin: 0; ${GRID.title} display: flex; align-items: flex-end; }
.nf-sub { ${GRID.sub} color: var(--text-2); }
.nf-late { opacity: 0; transition: opacity 360ms var(--ease-arrive); }
.nf-late[data-in], .nf-paper[data-in] { opacity: 1; }
.nf-stage { ${GRID.stage} }
.nf-track { height: 4px; border-radius: 2px; overflow: hidden; background: color-mix(in srgb, var(--text) 12%, transparent); }
.nf-fill { height: 100%; border-radius: 2px; background: var(--text); transform-origin: 0 50%; transform: scaleX(0); transition: transform 280ms var(--ease-arrive); }
.nf-foot { ${GRID.foot} }
.nf-say { margin: 0; font-size: 15px; line-height: 1.45; color: var(--text-2); font-variant-numeric: tabular-nums; }
.nf-acts { display: flex; } .nf-btn + .nf-btn { margin-inline-start: 10px; }
.nf-btn { min-height: 44px; padding: 0 20px; border-radius: var(--r-control); border: 0; font: inherit; font-size: 15px; font-weight: 600; cursor: pointer; align-items: center;
  background: var(--text); color: var(--bg); }
.nf-btn.nf-quiet { background: transparent; color: var(--text-2); padding: 0; font-weight: 500; }
@container ${NARROW} { .nf-col { ${GRID.narrow} } .nf-title { ${GRID.titleNarrow} } }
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
/** The sheet's own parts: the white page, the talk's name, "Lecture notes" with its page count, the bar, the line under it and the row of buttons (the Complete Book's sheet is the same). */
export interface Sheet { sheet: HTMLElement; page: HTMLElement; title: HTMLElement; sub: HTMLElement; stage: HTMLElement; fill: HTMLElement; say: HTMLElement; acts: HTMLElement }
export function makeSheet(doc: Document, sub: string, say: string): Sheet {
  sheetStyle(doc);
  const s = {
    sheet: el(doc, 'div', 'nf-sheet'), page: el(doc, 'div', 'nf-page'), title: el(doc, 'h2', 'nf-title nf-late'), sub: el(doc, 'p', 'nf-sub', sub), stage: el(doc, 'div', 'nf-stage'),
    fill: el(doc, 'div', 'nf-fill'), say: el(doc, 'p', 'nf-say', say), acts: el(doc, 'div', 'nf-acts'),
  };
  // (a cover, not a dialog: the app under it is made inert while it stands, so nothing behind it is reached by a tap, the keyboard or a screen reader; the walk moves it by its stores)
  s.sheet.setAttribute('role', 'region'); s.sheet.setAttribute('aria-label', FIG_WORDS.title);
  s.say.setAttribute('aria-live', 'polite'); s.page.setAttribute('aria-hidden', 'true');
  s.fill.setAttribute('role', 'progressbar'); s.fill.setAttribute('aria-label', FIG_WORDS.title); s.fill.setAttribute('aria-valuemin', '0'); s.fill.setAttribute('aria-valuemax', '100');
  const col = el(doc, 'div', 'nf-col'), name = el(doc, 'div', 'nf-name'), track = el(doc, 'div', 'nf-track'), foot = el(doc, 'div', 'nf-foot');
  name.append(s.title, s.sub); track.append(s.fill); s.stage.append(track); foot.append(s.say, s.acts);
  col.append(s.page, name, s.stage, foot); s.sheet.append(col);
  doc.body.append(s.sheet);
  return s;
}
/** The sheet's bar: at a share (0..1), never back, by its transform. */
export function barOf(fill: HTMLElement): (p: number) => void {
  let high = 0;
  return (p) => {
    high = Math.max(high, Math.min(1, Math.max(0, p)));
    fill.style.transform = `scaleX(${high.toFixed(3)})`;
    fill.setAttribute('aria-valuenow', String(Math.round(high * 100)));
  };
}
/** The talk's name comes in, and its page count beside "Lecture notes" where it is known. */
export function sayTalk(doc: Document, s: Sheet, title: string, pages = ''): void {
  if (s.title.textContent !== title) { s.title.textContent = title; s.title.setAttribute('data-in', ''); }
  if (!pages) return;
  const late = el(doc, 'span', 'nf-late', pages);
  s.sub.append(late);
  clock.afterReal(() => late.setAttribute('data-in', ''), 40, 'notes-figures');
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
  const s = makeSheet(doc, FIG_WORDS.eyebrow, FIG_WORDS.opening), { sheet, say, stage, acts } = s, bar = barOf(s.fill);
  const app = doc.getElementById('root');
  app?.setAttribute('inert', '');
  // (page 1 stands on the notes page only: over the open app the walk's own patient is still being drawn)
  const page = env.auto ? env.page?.(s.page) : undefined;
  fade(stage, true, 'y');
  const cancel = el(doc, 'button', 'nf-btn nf-quiet'), go = el(doc, 'button', 'nf-btn');
  // (Open the notes comes in once the figures are drawn, its room easing open as Cancel's gives way; fade.tsx)
  cancel.append(el(doc, 'span', 'fade-in', env.auto ? FIG_WORDS.skip : FIG_WORDS.cancel)); fade(cancel, !env.bare, 'x');
  go.append(el(doc, 'span', 'fade-in', FIG_WORDS.open)); fade(go, false, 'x');
  cancel.type = 'button'; go.type = 'button';
  acts.append(cancel, go);

  const figures = new Map<string, string>();
  let asks: FigureAsk[] = [], drawn = 0, stopped = false, closed = false;
  const after = (fn: () => void, ms: number): unknown => clock.afterReal(fn, ms, 'notes-figures');
  bar(OPENING_SHARE / 2);
  const finish = (words: string): void => {
    if (closed) return;
    if (env.auto) {
      // (the notes page: what was drawn goes straight into the notes, laid out in this page; the sheet stands until they replace it)
      say.textContent = FIG_WORDS.laying;
      bar(LAID_SHARE);
      page?.last(stopped ? new Map() : figures);
      fade(cancel, false, 'x');
      closed = true;
      if (dk && !stopped && asks.length && asks.every((a) => figures.has(a.block))) env.keep?.(dk.id, figures);
      open(stopped ? new Map() : figures);
      return;
    }
    if (stopped) { close(); return; }
    if (!drawn) fade(stage, false, 'y'); else bar(1);
    say.textContent = words;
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
    took: (i, svg) => { bar(shareAt(i + 1, asks.length)); if (svg == null) return; if (!figures.has(asks[i]!.block)) drawn++; figures.set(asks[i]!.block, svg); page?.took(asks[i]!.block, figures); },
    extra: (key, svg) => { figures.set(key, svg); },
    stopped: () => stopped,
  };
  void deck.then((got) => {
    if (closed) return;
    if (!got) { if (!env.auto) close(); gone?.('no-talk'); return; }
    dk = got;
    sayTalk(doc, s, got.title);
    void page?.open(got).catch((): null => null).then((n) => { if (n) sayTalk(doc, s, got.title, FIG_WORDS.pages(n)); });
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
