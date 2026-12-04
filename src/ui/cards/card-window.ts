// The card's height glide, drawn with translates only (review P10-12, owner's pick 4 Dec 2026, "Build the transform version"; mock /mnt/project-files/mocks/2026-12-04-card-glide).
// Before, the drawn box was a `clip-path: inset(... round r)` animated on the glass card: clip-path is not a compositor property, so the card was painted again on every frame of the glide
// (headless Chromium: 34 to 40 rasters a glide against 8 to 10). Now the same box is cut by two windows that only slide: A carries the drawn top edge, B the drawn foot, and C, inside them,
// slides the card back by what A and B moved it, so the card (its glass, words, tab and edge) never moves and never repaints. The box drawn is today's inset frame for frame: [top, bot] of the
// held height H, its corners the card's own radius. At rest the windows are plain boxes: no transform and no clip (a cell zoom lets a cell stand outside the card: deck-ui.css).
// The glide's logic (what height is held, the words' shift, settle) stays card-glide.ts's; only how the box is cut changed.

export type Anchor = 'foot' | 'mid' | 'top';
/** [top, bottom] of the drawn box, px from the top of the held frame */
export type Span = readonly [number, number];

/** A card that gets shorter by d, held at its old height h: the box it ends at (a card on the foot loses its top, a centred one half from each side, the rest their foot). */
export const sinkSpan = (a: Anchor, h: number, d: number): Span => (a === 'foot' ? [d, h] : a === 'mid' ? [d / 2, h - d / 2] : [0, h - d]);
/** A card that gets taller by g, at its new height h at once: the box it starts from. */
export const revealSpan = (a: Anchor, h: number, g: number): Span => (a === 'foot' ? [g, h] : a === 'mid' ? [g / 2, h - g / 2] : [0, h - g]);

/** The three translates that draw `span` of a frame `h` high: A's offset, B's offset inside A, C's offset inside B. They sum to 0 for C's content. */
export function windowOffsets(h: number, span: Span): [number, number, number] {
  const [t, b] = span;
  return [t, b - h - t, h - b];
}
/** The box the two windows leave of a card `h` high (what the viewer sees): A spans [a, a + h], B spans [a + bOff, a + bOff + h]. Pure, for the tests. */
export function drawnBox(h: number, [a, bOff]: readonly [number, number, number?]): Span {
  return [Math.max(a, a + bOff), Math.min(a + h, a + bOff + h)];
}

export interface Windows { a: HTMLElement; b: HTMLElement; c: HTMLElement }
export const windowsOf = (a: HTMLElement | null, b: HTMLElement | null, c: HTMLElement | null): Windows | null => (a && b && c && typeof a.animate === 'function' ? { a, b, c } : null);

/** Start the glide from one box to another; returns the three animations (A's first: its end is the glide's end). The windows clip only while it runs. */
export function slideWindows(w: Windows, h: number, from: Span, to: Span, radius: string, o: KeyframeAnimationOptions): Animation[] {
  w.a.style.setProperty('--dk-win-r', radius);
  w.a.setAttribute('data-gliding', '');
  const f = windowOffsets(h, from), t = windowOffsets(h, to);
  const ty = (v: number) => `translateY(${v}px)`;
  return [w.a, w.b, w.c].map((el, i) => el.animate([{ transform: ty(f[i]!) }, { transform: ty(t[i]!) }], o));
}

/** The glide let go (settle, a cancel, the commit after a sink): the windows are plain boxes again. */
export function unclipWindows(a: HTMLElement | null): void {
  if (!a) return;
  a.removeAttribute('data-gliding');
  a.style.removeProperty('--dk-win-r');
}

/** A card's shadow plate: the card stands in its windows, so the plate is its carrier's (.dk-pos) own child, no longer the card's sibling. */
export const plateOf = (card: Element): HTMLElement | null => card.closest('.dk-pos')?.querySelector<HTMLElement>(':scope > .dk-plate') ?? null;
