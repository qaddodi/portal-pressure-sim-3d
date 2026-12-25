// @ts-check
// Which vessel segments a label's box touches, for the figure's label placement (stage.js layoutLabels).
//
// The segments sit in a grid of `cell`-px buckets (key gx * 4096 + gy), each segment in every bucket its box, grown by its
// half width, reaches. A label tries dozens of spots per frame while a pinch re-solves the labels, so these run thousands
// of times a frame: they allocate nothing.

/** @import { Box, SegLike } from './kit-types.js' */

/** Does the segment cross the box `r` grown by `m` on every side? (Liang-Barsky.) */
export function segHitsBox(/** @type {Box} */ sg, /** @type {Box} */ r, /** @type {number} */ m) {
  const x0 = r.x0 - m, y0 = r.y0 - m, x1 = r.x1 + m, y1 = r.y1 + m;
  let t0 = 0, t1 = 1, p, q, u;
  const dx = sg.x1 - sg.x0, dy = sg.y1 - sg.y0;
  // The four sides, in order: left, right, top, bottom.
  p = -dx; q = sg.x0 - x0;
  if (p === 0) { if (q < 0) return false; } else { u = q / p; if (p < 0) { if (u > t1) return false; if (u > t0) t0 = u; } else { if (u < t0) return false; if (u < t1) t1 = u; } }
  p = dx; q = x1 - sg.x0;
  if (p === 0) { if (q < 0) return false; } else { u = q / p; if (p < 0) { if (u > t1) return false; if (u > t0) t0 = u; } else { if (u < t0) return false; if (u < t1) t1 = u; } }
  p = -dy; q = sg.y0 - y0;
  if (p === 0) { if (q < 0) return false; } else { u = q / p; if (p < 0) { if (u > t1) return false; if (u > t0) t0 = u; } else { if (u < t0) return false; if (u < t1) t1 = u; } }
  p = dy; q = y1 - sg.y0;   // (the last side: only whether it cuts the span left)
  if (p === 0) return q >= 0;
  u = q / p;
  return p < 0 ? u <= t1 : u >= t0;
}

// ---- The line index, as data (plan rev 2 step 2: labels off the DOM, the solver headed for a worker). ----
// Everything here is plain numbers in and out: no element, no stage state, so the same code runs on the page and in a worker.

/** @param {number} px @param {number} py @param {number} qx @param {number} qy @param {number} rx @param {number} ry */
const o = (px, py, qx, qy, rx, ry) => Math.sign((qx - px) * (ry - py) - (qy - py) * (rx - px));
/** Do two segments cross (or touch)? Each is [x0, y0, x1, y1] or { x0, y0, x1, y1 }. */
export function segsCross(/** @type {SegLike} */ a, /** @type {SegLike} */ b) {
  const a0 = a.x0 ?? a[0], a1 = a.y0 ?? a[1], a2 = a.x1 ?? a[2], a3 = a.y1 ?? a[3];
  const b0 = b.x0 ?? b[0], b1 = b.y0 ?? b[1], b2 = b.x1 ?? b[2], b3 = b.y1 ?? b[3];
  return o(a0, a1, a2, a3, b0, b1) !== o(a0, a1, a2, a3, b2, b3) && o(b0, b1, b2, b3, a0, a1) !== o(b0, b1, b2, b3, a2, a3);
}

// ---- A leader against the vessels (the Circuit's readings: a leader never runs through a vessel it does not start on). ----

