// The curves and the motion scale in TS. The one eased value is clock/ease.ts `Ease` (review A8-24: the second primitive, Tweened, is gone, so the audit's pop
// detector sees every eased value). Every curve here is a token's string made a function (cubicBezierOf) or named for what it is (smootherstep).
import { CARD_IN_MS, EASE_ARRIVE, EASE_MOVE } from '../ui/motion.ts';

export type Ease = (t: number) => number;

/** cubic-bezier(x1,y1,x2,y2) as a function of 0..1 (Newton on x, bisection when it stalls). Make it once, keep it. */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number): Ease {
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

/** A token's own string ("cubic-bezier(.5, 0, .5, 1)", ui/motion.ts) as the function: the CSS and the function are one curve because the one string makes both. */
export function cubicBezierOf(css: string): Ease {
  const n = /cubic-bezier\(([^)]*)\)/.exec(css)?.[1]?.split(',').map(Number);
  if (!n || n.length !== 4 || n.some((v) => !Number.isFinite(v))) throw new Error(`not a cubic-bezier: ${css}`);
  return cubicBezier(n[0]!, n[1]!, n[2]!, n[3]!);
}

/** Motion scale (docs/look-and-feel.md section 7): one curve family, one set of times. */
export const MOTION = {
  /** camera shot to shot */ shotMs: 950,
  /** card enters (= ui/motion.ts CARD_IN_MS, the owner's 340/520) */ cardInMs: CARD_IN_MS,
  /** tags fade back in after the camera lands */ tagBackMs: 180,
  /** number roll */ rollMs: 400,
} as const;
export const easeInOutCubic: Ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
/** 2D's --ease-arrive (tokens.css, ease.js EASE_ARRIVE), the one curve for what comes in: the CSS string and the function are the same curve. */
export const ARRIVE_CSS = EASE_ARRIVE;
export const easeArrive: Ease = cubicBezierOf(EASE_ARRIVE);
/** --ease-move, the curve of a selection sliding along a pill (seg-glide) and of the stain's crossing. The ONE `easeMove` in the TS (review CH-08 / A8-13): the quintic is `smootherstep`. */
export const easeMove: Ease = cubicBezierOf(EASE_MOVE);
/** The quintic smoothstep 6t⁵ − 15t⁴ + 10t³ (2D ui/ease.js's camera curve): speed and acceleration both start and end at zero. Named for what it is, so no second `easeMove`
 *  means a different curve (the camera's `easeCamera`, the labels' crossing weights, the gesture glide and the vessels' draw-on all take it from here). */
export const smootherstep: Ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * t * (t * (6 * t - 15) + 10));
/** The roll's glide: one time and one curve for everything that moves because a number rolled (a card's Roll box easing to its new width, Roll.tsx easeWidth; a chart's words beside
 *  a rolling number, charts/text-layer.ts ends; rec 74). */
export const ROLL_GLIDE = { duration: MOTION.rollMs, easing: ARRIVE_CSS } as const;
export const linear: Ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t);
