// Copied from the 2D app at b3058ef3 (src/ui/blood.js, the bleed section). Kept here since 28 Nov 2026: edit this file directly.
import { lumenSurface, lumenAt } from './stomach-lumen.js';
// The bleed's strength: one steady level, with no beat in it (Mohammad 6 Nov 2026: "it should stop pulsing everywhere"; the figure's
// stream is steady, a256916, and the scope's tear, jet and drops now are too). t and hr are kept so callers read the same.
export const BLEED_STEADY = 0.5;
export const bleedPulse = (_t, _hr) => BLEED_STEADY;
// How full the pool is (0..1) for the blood lost so far: a puddle at once, full by 1.5 L (the scope's pool uses it as well).
export const poolFill = (total) => Math.min(1, Math.max(0.12, Math.sqrt(Math.max(0, total || 0) / 1500)));
// The share of the stomach's lumen the figure's pool fills at most (the rest is gas and the fundus above the level).
export const POOL_SHARE = 0.8;
/** The pool's surface (world y, down the page) for the blood lost so far. */
export const poolSurface = (total) => lumenSurface(POOL_SHARE * poolFill(total));
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const smooth = (e0, e1, x) => { const u = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return u * u * (3 - 2 * u); };

/** How many shapes bleedShapes makes: the pool and the thread. */
export const BLEED_ROWS = 2;
/** BLEED_ROWS rows of eight numbers to give bleedShapesInto (and fadeBleedShapesInto) to write over: made once, where the figure is set up. */
export function makeBleedRows() {
  const rows = [];
  for (let i = 0; i < BLEED_ROWS; i++) rows.push([0, 0, 0, 0, 0, 0, 0, 0]);
  return rows;
}
const setRow = (o, x0, y0, x1, y1, r0, r1, al, kind) => { o[0] = x0; o[1] = y0; o[2] = x1; o[3] = y1; o[4] = r0; o[5] = r1; o[6] = al; o[7] = kind; };

/** bleedShapes written into `out` (BLEED_ROWS rows, makeBleedRows), which it returns: the same numbers, nothing made. */
export function bleedShapesInto(out, bleed, rate, sites) {
  const gv = bleed.site === 'GV';
  const tx = gv ? sites.fundus[0] : sites.varix[0] + 8, ty = gv ? sites.fundus[1] - 4 : sites.varix[1] + 12;
  const k = clamp((rate || 50) / 90, 0.7, 1.8);
  const spurt = smooth(25, 70, rate || 50);   // 0 an ooze, 1 a fast bleed
  // The pool, and the thread that falls into it: it leaves the tear toward the lumen and lands a little way in.
  const surf = poolSurface(bleed.total), [lo, hi] = lumenAt(surf);
  const land = clamp(gv ? tx + 3 : tx + 62, lo + 14, hi - 14), flow = 0.35 + 0.65 * spurt;
  setRow(out[0], surf, 0.5, land, flow, 4, 0, 0.92, 0);
  // The thread: one steady width and strength, with no beat-timed swell.
  setRow(out[1], tx, ty + 1, land, surf, 2.9 * Math.sqrt(k) * 0.975, 1 - 0.5 * spurt, 0.95 * 0.9, 2);
  return out;
}
/** bleedShapesInto, into new rows (for a caller that keeps what it gets). */
export function bleedShapes(bleed, rate, sites) {
  return bleedShapesInto(makeBleedRows(), bleed, rate, sites);
}
