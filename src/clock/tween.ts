// The curves and the motion scale in TS. The one eased value is clock/ease.ts `Ease` (review A8-24: the second primitive, Tweened, is gone, so the audit's pop
// detector sees every eased value). Every curve here is a token's string made a function (cubicBezierOf) or named for what it is (smootherstep).
import { CARD_IN_MS, D_SMALL, EASE_ARRIVE, cubicBezier, cubicBezierOf, easeArrive, easeInOutCubic, easeMove, linear, smoothstep, smootherstep, type Curve } from '../shared/motion.ts';
export { easeArrive, easeInOutCubic, easeMove, linear, smoothstep, smootherstep };

export type Ease = Curve;
export { cubicBezier, cubicBezierOf };
/** Motion scale (docs/look-and-feel.md section 7): one curve family, one set of times. */
export const MOTION = {
  /** card enters (= ui/motion.ts CARD_IN_MS, the owner's 340/520) */ cardInMs: CARD_IN_MS,
  /** tags fade back in after the camera lands (D_SMALL, the owner's pick on the 19 Dec motion mock) */ tagBackMs: D_SMALL,
  /** number roll */ rollMs: 400,
} as const;
/** the original --ease-arrive (tokens.css, ease.js EASE_ARRIVE), the one curve for what comes in: the CSS string and the function are the same curve. */
export const ARRIVE_CSS = EASE_ARRIVE;
/** The roll's glide: one time and one curve for everything that moves because a number rolled (a card's Roll box easing to its new width, Roll.tsx easeWidth; a chart's words beside
 *  a rolling number, charts/text-layer.ts ends; rec 74). */
export const ROLL_GLIDE = { duration: MOTION.rollMs, easing: ARRIVE_CSS } as const;
