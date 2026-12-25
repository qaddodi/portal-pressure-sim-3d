// @ts-check

// Trace callouts (V-CHART-6, N6): a small marker that drops onto a trace where a reading is taken, so the room sees where the number
// came from: "Free 8.1", "Wedge 22.4", "HVPG 14.3" on the HVPG tracing, "Peak 84" and "Trough 12" on a Doppler trace with calipers.
// Pure placement and one drawer; both traces hand it the GPU's drawing context (trace-gl.js), so a marker is drawn by the GPU with the trace
// it sits on and moves with it, never as a DOM label. Nothing here allocates per frame (the words are kept per marker: a cell).

import { D_SMALL, easeOut3 } from '../../kit/motion.js';

/** How long a marker takes to drop onto its point (ms) and how far above (or below) its place it starts (px). */
export const DROP_MS = D_SMALL;
/** The share of a marker that has dropped, `since` ms after its reading was taken (0 before it, 1 from DROP_MS on; eased out). */
export function dropK(/** @type {number} */ since) {
  if (!(since > 0)) return 0;
  const u = Math.min(1, since / DROP_MS);
  return easeOut3(u);
}

/** A line of width `w` from (x0, y0) to (x1, y1) added to the open path as small round boxes, to be filled with ctx.fill() (fillStyle set by the caller).
 *  The GPU lays boxes and fills straight onto the picture; a stroked line goes through its coverage target, and where that target gave nothing the
 *  tracing showed its axes, its numbers and its dot but no line (HVPG TRACING, 4 Nov 2026). So the monitors' lines are boxes, which draw wherever the dot does. */
export function inkSeg(/** @type {Pick<CanvasRenderingContext2D, 'roundRect'>} */ ctx, /** @type {number} */ x0, /** @type {number} */ y0,
  /** @type {number} */ x1, /** @type {number} */ y1, /** @type {number} */ w) {
  const r = w / 2, dx = x1 - x0, dy = y1 - y0, n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / Math.max(0.5, w * 0.45)));
  for (let i = 0; i <= n; i++) { const u = i / n; ctx.roundRect(x0 + dx * u - r, y0 + dy * u - r, w, w, r); }
}

