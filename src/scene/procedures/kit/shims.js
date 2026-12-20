// What the copied procedure modules take from three files this repo does not carry:
// frame.js (its frame clock: here the one clock, src/clock/, drives procedures, so the callers that ask for frames are not used),
// motion.js (the move helpers: the curves are from ease.js), and shape-gl.js (only `flattenPath`, the outline polygon the balloon is fitted to).
import { easeIn, easeMove } from './ease.js';

export { easeIn, easeMove };
/**
 * The frame scheduler. A copied module may make one at load; none of the copied pure functions calls it.
 * @param {string} [_tag]
 * @returns {(cb: () => void) => number}
 */
export const frameFor = (_tag) => (_cb) => 0;
/** @param {number} [_id] */
export const cancelFrame = (_id) => {};
/** Reduce Motion is read by the 3D app's own settings, not here. */
export const reduced = () => false;
export const reduceMotionMQ = { matches: false, addEventListener() {}, removeEventListener() {} };
/** The reversible move (`playProcedure` uses it). The 3D player runs `procFrame(kind, t)` on the clock instead (src/scene/procedures/player.ts). */
/**
 * @param {{ ms: number, min: number, max: number, land: boolean, x: number }} _opts
 * @returns {{ aim: (goal: number, speed: number) => void, step: (dt: number) => number }}
 */
export function createReversible(_opts) { throw new Error('createReversible is the move clock: the 3D app plays procFrame(kind, t) on its own clock'); }

/**
 * The polygons of an SVG path of absolute M, L, C and Z commands, curves cut finely enough to stay within `tol` (world units): [{ pts: [x0, y0, x1, y1, …], closed }].
 *
 */
export function flattenPath(d, tol = 0.25) {
  const toks = d.match(/[MLCZ]|-?\d*\.?\d+(?:e-?\d+)?/gi) || [];
  const out = [];
  let cur = null, i = 0, cmd = '', cx = 0, cy = 0, sx = 0, sy = 0;
  const push = (x, y) => { cur.pts.push(x, y); cx = x; cy = y; };
  while (i < toks.length) {
    if (/^[MLCZ]$/i.test(toks[i])) cmd = toks[i++].toUpperCase();
    if (cmd === 'M') { cur = { pts: [], closed: false }; out.push(cur); sx = +toks[i++]; sy = +toks[i++]; push(sx, sy); cmd = 'L'; }
    else if (cmd === 'L') push(+toks[i++], +toks[i++]);
    else if (cmd === 'C') {
      const x1 = +toks[i++], y1 = +toks[i++], x2 = +toks[i++], y2 = +toks[i++], x3 = +toks[i++], y3 = +toks[i++];
      const len = Math.hypot(x1 - cx, y1 - cy) + Math.hypot(x2 - x1, y2 - y1) + Math.hypot(x3 - x2, y3 - y2);
      const n = Math.max(4, Math.ceil(Math.sqrt(len / tol) * 0.7));
      const x0 = cx, y0 = cy;
      for (let k = 1; k <= n; k++) {
        const t = k / n, u = 1 - t;
        push(u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3);
      }
    } else if (cmd === 'Z') { if (cur) cur.closed = true; cx = sx; cy = sy; cmd = ''; }
    else throw new Error(`unsupported path command in ${d.slice(0, 30)}`);
  }
  return out;
}
