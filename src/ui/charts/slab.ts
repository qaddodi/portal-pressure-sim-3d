// A slab is a stack of filled rectangles that make one flat area (a chart's tinted zones, the two halves of a plane): drawn inside ONE rounded clip over their union, so the area has the plot's
// rounded corners and no rectangle of a figure has a sharp one (his rule, 13 Dec: no sharp-cornered rectangle in a figure, rounded or faded; the SAAG slab of Ascites Fig. 17, 17 Dec review).
// The tests' `judge` (tests/charts-helpers.ts squareSlabs) fails a chart that draws a big filled square-cornered rectangle outside such a clip.
import type { RectShape, Shape } from './scene.ts';

/** The corner radius of a plot w × h px: 10 px, less on a plot too small for it (the same as plotR in criteria/zones.ts, the cards' plot panel). */
export const slabR = (w: number, h: number): number => Math.max(0, Math.min(10, w / 4, h / 4));

/** Pushes the rectangles (their own radius left alone) inside one rounded clip over their union, and closes it. Nothing is pushed for none. */
export function pushSlab(shapes: Shape[], rects: readonly RectShape[]): void {
  if (!rects.length) return;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const r of rects) { x0 = Math.min(x0, r.x); y0 = Math.min(y0, r.y); x1 = Math.max(x1, r.x + r.w); y1 = Math.max(y1, r.y + r.h); }
  shapes.push({ k: 'clip', x: x0, y: y0, w: x1 - x0, h: y1 - y0, r: slabR(x1 - x0, y1 - y0) }, ...rects, { k: 'unclip' });
}
