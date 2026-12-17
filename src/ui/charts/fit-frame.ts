// A chart's words keep their size under the card's fit (rule: text never shrinks to fit). One place for every chart family, so a family cannot forget it.
//
// The card's fit (`zoom`, and a ladder cell's `--lad-k`) shrinks everything inside the card, the chart's words with it: a 13 px word under a fit of 0.5 is 6.5 px on the screen.
// So a chart under a fit is built at the SCREEN's width (`w x fit`, the width the box really has on the screen), where its words are at their own size and its layout is the one a screen
// of that width gets; the frame it builds is then scaled back up by `1 / fit` (scaleFrame) where it is shown (ChartPainter.setFit, so every frame a card draws for itself is covered, not
// only the ones the host builds): the card's zoom takes it down to the size it was built at, and the words are again at their own size. What the card's fit buys is the plot's room, never the type.
//
// Lengths a chart gets from its card in the box's own pixels (a height, a room, a cell's height) are in the pixels `w` was in, so a family multiplies them by `ctx.fit`
// (fitHeight, scene.ts) to put them in the built frame's pixels, as it did for the heights it took from the width.
import type { ChartCtx } from './Chart.tsx';
import { scaleFrame, type Frame } from './scene.ts';

/** The fit under which a chart is built at the screen's width (above it nothing shrinks, so nothing changes). */
export const FIT_BELOW = 0.99;

/** The scale a chart in a box under the zoom `fit` is built at: the fit when it is under FIT_BELOW, else 1. */
export const builtScale = (fit: number | undefined): number => (fit && fit > 0 && fit < FIT_BELOW ? fit : 1);

/** The context a family builds in: the box's width in the screen's pixels (`w x fit`). `fit` stays, for the lengths the family takes from the card (fitHeight). */
export const builtCtx = (c: ChartCtx): ChartCtx => { const k = builtScale(c.fit); return k === 1 ? c : { ...c, w: c.w * k }; };

/** The factor a frame built at the screen's width `bw` is scaled by: `1 / fit`, so its words are as big as they were built. A family that keeps a least width of its own (a layout cannot be
 *  narrower than a few words) builds wider than the box it is given; then it is scaled to the box instead, its words only as small as that least layout needs, never cut at the edge. */
export const backScale = (fit: number, bw: number, frameW: number): number => (frameW > bw + 0.5 ? (bw / fit) / frameW : 1 / fit);

/** The frame a chart draws in a box `c.w` own pixels wide that lives under the zoom `c.fit`, as the painter shows it: built at `c.w x fit`, scaled back by `1 / fit`. */
export function buildFitted(build: (c: ChartCtx) => Frame, c: ChartCtx): Frame {
  const k = builtScale(c.fit);
  if (k === 1) return build(c);
  const b = builtCtx(c), f = build(b);
  return scaleFrame(f, backScale(k, b.w, f.w));
}
