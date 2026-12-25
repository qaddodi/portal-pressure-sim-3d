// @ts-check
// Where the HVPG summary (the two readings, their bracket and the HVPG) sits on the stage (pure, no DOM).
// It keeps clear of the cards and of what it names: the catheter's tip, the wedged balloon and the point
// ahead of it, so the label never covers its target.

// The area of the box (x0, y0, w, h) that the rects rs cover, each grown by pad.
/** @import { Box } from './kit-types.js' */

const area = (/** @type {number} */ x0, /** @type {number} */ y0, /** @type {number} */ w, /** @type {number} */ h, /** @type {Box[]} */ rs, /** @type {number} */ pad) => {
  let n = 0;
  for (let i = 0; i < rs.length; i++) {
    const b = rs[i];
    n += Math.max(0, Math.min(x0 + w, b.x1 + pad) - Math.max(x0, b.x0 - pad)) * Math.max(0, Math.min(y0 + h, b.y1 + pad) - Math.max(y0, b.y0 - pad));
  }
  return n;
};

// One placement at a time: its numbers and the best spot so far are kept here (no closures made per call), and its answer is one kept
// object, rewritten by each call (the stage reads x and y at once).
/** @type {Box[]} */
const NONE = [];
let sBw = 0, sBh = 0, sBlockers = NONE, sKeep = NONE;
let bestFound = false, bestC = 0, bestX = 0, bestY = 0;
const PLACE = { x: 0, y: 0 };

// The stack's candidate places, tried one at a time (kept state, no closures per call): the box's top-left, clamped into the free band, costs
// the cards and the keep-clear rects it would cover (heavily), what the clamp moved it (so a box pushed onto the points is dear), and the side's
// own preference and slide.
/** @param {number} x0 @param {number} y0 @param {number} pen @param {number} xMin @param {number} xMax @param {number} top @param {number} yMax */
const tryBox = (x0, y0, pen, xMin, xMax, top, yMax) => {
  const x = Math.min(Math.max(x0, xMin), xMax), y = Math.min(Math.max(y0, top), yMax);
  const h = area(x, y, sBw, sBh, sBlockers, 4) + area(x, y, sBw, sBh, sKeep, 6), c = h * 1e3 + pen + (Math.abs(x - x0) + Math.abs(y - y0)) * 0.5;
  if (!bestFound || c < bestC) { bestFound = true; bestC = c; bestX = x; bestY = y; }
};

/**
 * The HVPG stack's top-left, close to the points it names (the leaders are short: `off` px from the points' box to the stack's edge).
 * A: the readings' points ({ tip, ahead }, stage pixels); bw, bh: the box; W: the stage width; top, lim: the free band; off: the stand-off;
 * blockers: the cards' rects; keep: what it must never cover (the stretch of vein between the points, the balloon, the points).
 * Above the points, below them, or to their right (its readings' left edge faces them, so each leader runs out of its own row with nothing
 * in the way), each slid sideways to the nearest clear spot; the side with nothing under it wins, else the one covering least.
 * The answer ({ x, y }) is one kept object, rewritten by each call.
 */
export function placeBeside(/** @type {{ A: { tip: number[], ahead: number[] }, bw: number, bh: number, W: number, top: number, lim: number, off?: number, blockers?: Box[], keep?: Box[] }} */
  { A, bw, bh, W, top, lim, off = 16, blockers = NONE, keep = NONE }) {
  const minX = Math.min(A.tip[0], A.ahead[0]), maxX = Math.max(A.tip[0], A.ahead[0]), minY = Math.min(A.tip[1], A.ahead[1]), maxY = Math.max(A.tip[1], A.ahead[1]);
  const midX = (minX + maxX) / 2, midY = (minY + maxY) / 2, xMin = 28, xMax = Math.max(28, W - bw - 12), yMax = Math.max(top, lim - bh - 12);
  sBw = bw; sBh = bh; sBlockers = blockers; sKeep = keep;
  bestFound = false;
  for (let d = 0; d <= W; d += 8) for (let si = d ? 0 : 1; si < 2; si++) {
    const dx = (si ? 1 : -1) * d, x0 = midX - bw / 2 + dx;
    tryBox(x0, minY - off - bh, d * 0.3, xMin, xMax, top, yMax);
    tryBox(x0, maxY + off, 30 + d * 0.3, xMin, xMax, top, yMax);
  }
  for (let d = 0; d <= lim - top; d += 8) for (let si = d ? 0 : 1; si < 2; si++) tryBox(maxX + off, midY - bh / 2 + (si ? 1 : -1) * d, 60 + d * 0.3, xMin, xMax, top, yMax);
  PLACE.x = bestX; PLACE.y = bestY;
  sBlockers = NONE; sKeep = NONE;   // (nothing of the caller's is held between calls)
  return PLACE;
}
