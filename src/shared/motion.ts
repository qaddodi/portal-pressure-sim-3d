// The motion scale in TS: the face of the tokens.css (--d-flip, --d-small, --d-surface; --ease-arrive, --ease-move, --ease-in). Every TS file that times or eases a
// thing in the page imports from here, and the CSS reads the custom properties: there is no third copy. tests/ui-vocabulary.test.ts parses tokens.css and fails when
// the two differ, and fails a `cubic-bezier(` literal anywhere else in the 3D-only UI. Pure: no DOM, no imports, so a node test loads it. Also the curves as functions and the one carry.
//   D_FLIP     a state changes: pressed, lit, on, a colour swap, a hover, a close
//   D_SMALL    a word, a chip, a row, a tooltip, a text swap, a popover
//   D_SURFACE  a card, a sheet, a menu, the figure's dim, a lens crossfade
//   EASE_ARRIVE for what comes in (quick off the mark, settling gently), EASE_MOVE for what travels (symmetric), EASE_IN for what leaves.
// A time that is deliberately its own pace is named where it lives and carries an "own pace" comment (tokens.css describes the rule).

/** ms, = tokens.css --d-flip. */
export const D_FLIP = 120;
/** ms, = tokens.css --d-small. */
export const D_SMALL = 240;
/** ms, = tokens.css --d-surface. */
export const D_SURFACE = 420;
/** = tokens.css --ease-arrive. */
export const EASE_ARRIVE = 'cubic-bezier(.2, .8, .2, 1)';
/** = tokens.css --ease-move. */
export const EASE_MOVE = 'cubic-bezier(.5, 0, .5, 1)';
/** = tokens.css --ease-in. */
export const EASE_IN = 'cubic-bezier(.4, 0, 1, 1)';
/** The card's two times (the owner's 340/520; review A8-11): a card that opens, closes or moves place outside a slide change takes CARD_OUT_MS and CARD_IN_MS,
 *  in CSS (--d-card-in, shell/global.css), the card zoom and the camera's room change. */
export const CARD_OUT_MS = 340;
export const CARD_IN_MS = 520;
/** A slide change on the card rail is shorter than the two above (owner, 22 Dec: "B: same move, much shorter"). */
export const CARD_SLIDE_OUT_MS = 220, CARD_SLIDE_IN_MS = 360;
/** own pace: the card rail's curve (old cards ride out, new ones come in; cards/rail.ts easeRail is the same curve as a function). */
export const EASE_RAIL = 'cubic-bezier(.32, .72, 0, 1)';
/** own pace: a frame or two on top of a leave's CSS time before its element is unmounted, so the leave is never cut short by the unmount. */
export const LEAVE_SLACK_MS = 60;

// ── the curves as functions (one module, 19 Dec review R1): every eased value in the TS takes its curve from here; clock/tween.ts re-exports them ──
export type Curve = (t: number) => number;

/** cubic-bezier(x1,y1,x2,y2) as a function of 0..1 (Newton on x, bisection when it stalls). Make it once, keep it. */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number): Curve {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const X = (t: number) => ((ax * t + bx) * t + cx) * t, Y = (t: number) => ((ay * t + by) * t + cy) * t;
  const dX = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) {
      const err = X(t) - x;
      if (Math.abs(err) < 1e-6) return Y(t);
      const d = dX(t);
      if (Math.abs(d) < 1e-6) break;
      t -= err / d;
    }
    let lo = 0, hi = 1; t = x;
    for (let i = 0; i < 24; i++) { const v = X(t); if (Math.abs(v - x) < 1e-6) break; if (v < x) lo = t; else hi = t; t = (lo + hi) / 2; }
    return Y(t);
  };
}
/** A token's own string ("cubic-bezier(.5, 0, .5, 1)") as the function: the CSS and the function are one curve because the one string makes both. */
export function cubicBezierOf(css: string): Curve {
  const n = /cubic-bezier\(([^)]*)\)/.exec(css)?.[1]?.split(',').map(Number);
  if (!n || n.length !== 4 || n.some((v) => !Number.isFinite(v))) throw new Error(`not a cubic-bezier: ${css}`);
  return cubicBezier(n[0]!, n[1]!, n[2]!, n[3]!);
}
export const easeArrive: Curve = cubicBezierOf(EASE_ARRIVE);
export const easeMove: Curve = cubicBezierOf(EASE_MOVE);
export const linear: Curve = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t);
/** The cubic smoothstep 3t² − 2t³ (a fade's weight, the rail's opacity, the dive's half): the one copy. */
export const smoothstep: Curve = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
/** The quintic smoothstep 6t⁵ − 15t⁴ + 10t³ (the camera curve): speed and acceleration both start and end at zero. */
export const smootherstep: Curve = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * t * (t * (6 * t - 15) + 10));
/** The old default of `Ease` (19 Dec: the default is now `easeMove`, the owner's pick on the motion mock); kept for the eases that name it. */
export const easeInOutCubic: Curve = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

// ── the one carry (19 Dec review I-5): a glide begun while another still moves starts at the speed it has ──
/** The most carried slope a glide takes (the camera's 3; 0.8 dipped at every retarget and the picture pulsed). */
export const CARRY_MAX = 3;
/** The glide's progress at its clock `t` with the old speed `c` (in its own progress per its whole time): the cubic Hermite from 0 to 1 that starts with slope c and ends
 *  at rest, blended into `base` (the glide's own curve, smootherstep by default) so a carry of 0 is exactly that curve. */
export function easeCarry(t: number, c: number, base: Curve = smootherstep): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  if (!(c > 0)) return base(t);
  const m = Math.min(c, CARRY_MAX), t2 = t * t, t3 = t2 * t;
  const hermite = (t3 - 2 * t2 + t) * m + (3 * t2 - 2 * t3);
  const w = Math.min(1, m / 0.8);   // (a carry of 0.8 or more is all Hermite; a smaller one eases in from the base curve)
  return Math.min(1, Math.max(0, base(t) * (1 - w) + hermite * w));
}
/** The slope of `easeCarry` (smootherstep base) at `t`, per the glide's whole time: what a glide that is retargeted carries on. */
export function carrySlope(t: number, c: number): number {
  if (t <= 0 || t >= 1) return t <= 0 ? Math.max(0, Math.min(c, CARRY_MAX)) : 0;
  const q = 30 * t * t * (1 - t) * (1 - t);
  if (!(c > 0)) return q;
  const m = Math.min(c, CARRY_MAX), w = Math.min(1, m / 0.8), h = (3 * t * t - 4 * t + 1) * m + (6 * t - 6 * t * t);
  return q * (1 - w) + h * w;
}
