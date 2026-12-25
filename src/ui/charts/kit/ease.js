// @ts-check

// One easing family and one duration scale for the camera and the things that arrive (combined plan M2), the same curves in CSS
// (tokens.css --ease-move, --ease-arrive) and here.
//
// One motion scale (premium-feel R3): D_FLIP, D_SMALL and D_SURFACE are tokens.css --d-flip, --d-small and --d-surface in ms, and
// EASE_ARRIVE, EASE_MOVE and EASE_IN are --ease-arrive, --ease-move and --ease-in as strings for the Web Animations API and inline
// transitions. Nothing outside this file writes a cubic-bezier or a bare duration (tests/motion-scale.test.js reads the CSS and the
// sources). A leave takes the step below its entrance.
//
// easeMove: the quintic smoothstep 6t⁵ − 15t⁴ + 10t³, for symmetric moves (the camera's glides). Its speed and its acceleration
// both start and end at zero and change continuously, so a long glide has no catch half way, as the quadratic in-out it replaces
// had (its acceleration flips at once at the midpoint). CSS: cubic-bezier(.5, 0, .5, 1), within 0.9 % of it.
// easeArrive: cubic-bezier(.2, .8, .2, 1), quick off the mark and settling gently, for what comes in (cards); the curve --ease
// has always been.
//
// camMs: a camera glide's time from how far it goes on screen: 480 ms up to half a screen, then in proportion, at most 900 ms, so
// a short pan is not slow and a move across the figure is not rushed. lobuleMs: the same reach on the lobule's own view, 480 ms up to
// half a screen and then in proportion, at most LOBULE_MS_MAX (its long dives are the longest camera moves that are not a view change).

export const D_FLIP = 120, D_SMALL = 240, D_SURFACE = 420;   // (a state change; a word, chip, row or popover; a card, sheet, menu or lens crossfade)
export const EASE_ARRIVE = 'cubic-bezier(.2, .8, .2, 1)', EASE_MOVE = 'cubic-bezier(.5, 0, .5, 1)', EASE_IN = 'cubic-bezier(.4, 0, 1, 1)';

export { easeMove } from '../../../engine/hales/core/ease-move.js';   // (defined with the engine: the simulation worker takes it from there)

// (The curve's polynomial and its slope at t, for coefficients a, b, c: plain functions, so a curve makes no closure but its own.)
const poly = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c, /** @type {number} */ t) => ((a * t + b) * t + c) * t,
  slope = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c, /** @type {number} */ t) => (3 * a * t + 2 * b) * t + c;
/** A CSS cubic-bezier(x1, y1, x2, y2) as a function of 0..1 (Newton's method on x, with bisection when it stalls).
 *  It makes the curve once: callers keep it (module constants, label-track's memo, cssCurve's map), never one per frame. */
export function cubicBezier(/** @type {number} */ x1, /** @type {number} */ y1, /** @type {number} */ x2, /** @type {number} */ y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  // alloc-rare: the curve itself, made once per easing (callers memoize it: label-track memo, cssCurve curves, module constants)
  return (/** @type {number} */ x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) {
      const e = poly(ax, bx, cx, t) - x, d = slope(ax, bx, cx, t);
      if (Math.abs(e) < 1e-7) return poly(ay, by, cy, t);
      if (Math.abs(d) < 1e-6) break;
      t -= e / d;
    }
    let lo = 0, hi = 1;
    t = x;
    for (let i = 0; i < 40; i++) { const v = poly(ax, bx, cx, t); if (Math.abs(v - x) < 1e-7) break; if (v < x) lo = t; else hi = t; t = (lo + hi) / 2; }
    return poly(ay, by, cy, t);
  };
}
export const easeArrive = cubicBezier(0.2, 0.8, 0.2, 1);
// (The ease-out cubic 1 − (1 − u)³, as four moves have always run it (13 Nov 2026, unification audit 9: one name for it, no curve changed): the
// catheter's glide, the timeline's day count, the readings slide, a trace marker's drop. Not clamped: callers give 0..1. No CSS twin.)
export const easeOut3 = (/** @type {number} */ u) => 1 - (1 - u) ** 3;
// (A CSS easing as a function of 0..1: cubic-bezier(...) as given, the named curves by their CSS values. 2 Nov 2026: an ease the page
// runs, worked out in script where the drawing follows it on the GPU. 13 Nov 2026, unification audit 9: the one CSS-curve reader;
// cssCurveOf gives null for a curve it does not follow exactly (steps, linear() with stops), cssCurve linear for it.)
const NAMED = /** @type {Record<string, number[]>} */ ({ ease: [0.25, 0.1, 0.25, 1], 'ease-in': [0.42, 0, 1, 1], 'ease-out': [0, 0, 0.58, 1], 'ease-in-out': [0.42, 0, 0.58, 1] });
const LINEAR = (/** @type {number} */ t) => t;
const curves = /** @type {Map<string | null | undefined, ((t: number) => number) | null>} */ (new Map());
export function cssCurveOf(/** @type {string | null | undefined} */ easing) {
  let f = curves.get(easing);
  if (f === undefined) {
    // alloc-rare: only the first time an easing text is met (the curve is then kept by its text)
    const s = String(easing ?? 'linear').trim() || 'linear', m = /^cubic-bezier\(([^)]*)\)$/.exec(s), v = m ? m[1].split(',').map(Number) : NAMED[s];
    // alloc-rare: only the first time an easing text is met
    f = s === 'linear' ? LINEAR : v?.length === 4 && v.every(Number.isFinite) ? cubicBezier(.../** @type {[number, number, number, number]} */ (v)) : null;
    if (curves.size >= 400) curves.clear();   // (bounded: easing texts are read from page styles, so a long session cannot grow it without end)
    curves.set(easing, f);
  }
  return f;
}
export const cssCurve = (/** @type {string | null | undefined} */ easing) => cssCurveOf(easing) || LINEAR;

export const CAM_MS_MIN = 480, CAM_MS_MAX = 900;
/** A glide's reach on screen: the pan in screen widths and the zoom (a doubling counts as half a screen) together. */
const reach = (/** @type {{ k: number, x: number, y: number }} */ a, /** @type {{ k: number, x: number, y: number }} */ b,
  /** @type {number} */ w) => Math.hypot(Math.hypot(b.x - a.x, b.y - a.y) / Math.max(1e-6, w), Math.abs(Math.log(Math.max(1e-6, b.k) / Math.max(1e-6, a.k))) / (2 * Math.LN2));
/**
 * A camera glide's time, from `a` to `b` (views { k, x, y }: the screen at k times, offset by x, y in units of a screen `w` wide).
 * 480 ms up to half a screen of reach, then in proportion. `max`: the longest it takes.
 */
export function camMs(/** @type {{ k: number, x: number, y: number }} */ a, /** @type {{ k: number, x: number, y: number }} */ b,
  /** @type {number} */ w, max = CAM_MS_MAX) {
  return Math.round(Math.min(max, CAM_MS_MIN * Math.max(1, reach(a, b, w) / 0.5)));
}

// A glide begun while another is still moving (the zoom pill pressed twice, a Fit or a refit mid-glide) starts from where the view is and
// at the speed it has, instead of from rest (R13: nothing snaps, and nothing stops dead and starts over). The new glide's progress p(t)
// runs from 0 to 1 along the same path, p = ease(t) + c·t(1−t)², t the glide's own 0..1 clock: the extra term has slope c at the start
// and nothing at the end (value, slope), and the eased progress has no slope at its start, so p'(0) = c per glide: the old speed
// carried onto the new path. Capped, so the progress never passes 1 on the way.
export const CARRY_MAX = 0.8;

/** The glide's progress at its clock `raw` (0..1), its eased value `eased`, with the old speed (carryRate × ms) as `c`. */
export const carried = (/** @type {number} */ eased, /** @type {number} */ raw, /** @type {number} */ c) => (c > 0 ? Math.min(1, eased + Math.min(c, CARRY_MAX) * raw * (1 - raw) * (1 - raw)) : eased);

/**
 * How fast a finger was moving down the screen when it lifted, in px per ms (negative: up): over the last 100 ms of its trail
 * [[time, y], …], and 0 if it had paused for 80 ms or more before lifting (a held finger lets go at rest).
 */
export function releaseSpeed(/** @type {number[][] | null | undefined} */ trail, /** @type {number} */ now) {
  if (!trail?.length) return 0;
  const last = trail[trail.length - 1];
  if (now - last[0] > 80) return 0;
  let i = trail.length - 1;
  while (i > 0 && last[0] - trail[i - 1][0] <= 100) i--;
  const dt = last[0] - trail[i][0];
  return dt > 0 ? (last[1] - trail[i][1]) / dt : 0;
}

/**
 * The slope a settle should start with so it carries the finger's speed on: the speed toward the target (`v` px per ms along +y,
 * the target `dist` px away, + or − along y) as a fraction of the distance per `ms`, between 0 and `max`.
 */
export function settleSlope(/** @type {number} */ v, /** @type {number} */ dist, /** @type {number} */ ms, max = 3) {
  if (!dist || !Number.isFinite(v)) return 0;
  const toward = (dist > 0 ? v : -v) * ms / Math.abs(dist);
  return Math.min(max, Math.max(0, toward));
}
/**
 * The CSS curve a sheet or a page settles on, as an inline transition: its opening slope is the finger's speed toward the target (settleSlope,
 * up to the .2/.8 curve's own, 4), so a slow let-go starts slowly and a flick carries on at its speed, and it comes to rest as every other curve
 * does. v: px per ms along +axis as the finger lifted; dist: px to go (+ or −, along the same axis); ms: the transition's time.
 */
// alloc-rare: the curve's string is made once per let-go (a swipe or sheet release), not per frame
export const carryCurve = (/** @type {number} */ v, /** @type {number} */ dist, /** @type {number} */ ms) => `cubic-bezier(.2, ${(0.2 * settleSlope(v, dist, ms, 4)).toFixed(3)}, .2, 1)`;

/** The release rules every sheet over the thumb dock shares, cards and menus (dock-sheet.js, util.js swipeSheet): a flick is faster than SHEET_FLICK_MIN px/ms as the finger lifted (or over the pull) and further than SHEET_FLICK_FAR px; a pull down past SHEET_CLOSE_PX (or SHEET_CLOSE_SHARE of the sheet's height) closes it. */
export const SHEET_FLICK_MIN = 0.9, SHEET_FLICK_FAR = 40, SHEET_CLOSE_PX = 90, SHEET_CLOSE_SHARE = 0.3;

/**
 * Whether a pull of `dy` px down (past `far`) was a flick: fast as the finger lifted (`speed`, releaseSpeed, px/ms down), or fast over the whole
 * pull (`avg`, px/ms) and not coming back up as it lifted. Judged by the release alone it caught a quick flick after a slow start, which the
 * whole pull's average (a held finger, a slow start) had let fall short; a pull turned back up before it lifted is not one either way.
 */
export function isFlick(/** @type {number} */ dy, /** @type {number} */ speed, /** @type {number} */ avg, /** @type {number} */ min, /** @type {number} */ far) {
  if (!(dy > far)) return false;
  return speed > min || (avg > min && speed >= 0);
}

