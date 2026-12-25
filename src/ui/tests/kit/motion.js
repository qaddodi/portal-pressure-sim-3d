// @ts-check

// The one motion module (production review PR-22, PR-28, 4 Nov 2026): the duration scale, the three curves, and the one Reduce Motion read.
//   durations  D_FLIP, D_SMALL, D_SURFACE (tokens.css --d-flip, --d-small, --d-surface), CAM_MS_MIN/MAX for the camera
//   curves     EASE_ARRIVE, EASE_MOVE, EASE_IN as CSS text; easeArrive, easeMove, easeIn as functions; cssCurve(text) for any other
//   reduced    reduceMotionMQ, the page's one MediaQueryList for prefers-reduced-motion, and reduced() for its current answer
//   clocks     createReversible (a progress that turns round without a kink) and createStepClock (the one clock rule), below
// Policy (docs/ACCESSIBILITY.md): with Reduce Motion nothing travels, but nothing pops either (owner, 15 Nov 2026: "Nothing can pop in or
// out"): whatever appears or disappears still cross-fades, over fadeMs / fadeStep below, never in one frame. The figure still follows the
// hand (following is not an animation). scripts/rules-lint.mjs keeps new code from reading the media query anywhere else or writing its own ease/lerp/cubic-bezier:
// import from here. (The scales themselves live in ease.js; this module is the name every other file imports.)
//
// Reduce Motion, the exceptions to "instant" (docs/ACCESSIBILITY.md says the same):
//   - A camera glide (stage-glide.js, the presenter's framing) keeps a short glide, REDUCED_MOVE_MS (300 ms), and never jumps: a jump of the
//     whole figure is harder to follow than a short move. It is the one move allowed to run, and only that short.
//   - The change between Anatomy and Circuit takes the same short form: the morph and its camera run REDUCED_MOVE_MS instead of 1.3 s, as a
//     crossfade-and-move (22 of docs/recommendations/animation-and-transitions.md). Fades that stand in for a move last D_FLIP.
//   - Everything that moves is skipped (the dive and the rise travel no distance, the turn is set outright), but what appears, disappears
//     or changes look cross-fades: fadeMs(ms) is a fade's length (at least D_SMALL, never 0), fadeStep(dt, ms) a per-frame fade's step.
//     tests/reduced-fade.test.js keeps new code from answering 0 ms or a step of 1 under Reduce Motion.
//
// One clock rule (item 19 of the same recommendations, 8 Nov 2026). A move runs on the honest wall clock (frame.js easeNow: a long frame
// shows the move where the wall clock puts it, so a move ends when its own duration says), with one exception: the FIRST_FRAMES first
// frames of any move advance it by at most FIRST_STEP_MAX ms each (glide-clock.js STEP_MAX, 40 ms). Those are the frames that follow the
// layout and label passes which set the move off, so they are the long ones, and a move that took their length at once would show its
// first third in one step. After them the move is on the wall clock for good. createStepClock and createReversible apply the rule; an
// ease timed from a start time (t0) that is not one of these has no cap and is the plain wall clock. simTime (200 ms) and the blood's
// clock (100 ms) are the model's own clocks, not moves, and keep their caps.
export {
  D_FLIP, D_SMALL, D_SURFACE, EASE_ARRIVE, EASE_MOVE, EASE_IN, easeMove, easeArrive, easeOut3, cssCurve,
} from './ease.js';

/** The dive into the lobule, ms. */
export const DIVE_MS = 2200;   // motion-scale: own pace (the longest camera moves that are not the view change)
/** Every timed number roll, ms: Explore's numbers (util.js countTo, its odometer and its GPU words' count), a figure reading's count
 *  (stage-sites-paint.js siteCount), the data card's tween (presenter.js tweener). One duration on one curve, easeArrive (the odometer's CSS
 *  --ease, ease-arrive). The owner, 13 Nov 2026: one speed, 400 ms (it was 950 here and 240 in util.js). A number that follows the page's shown
 *  state (the bottom bar and the slide tiles while they follow, with their bars) is a follower (display-state.js SHOWN_TAU), not a roll. */
export const COUNT_MS = 400;   // motion-scale: own pace (decided: one roll speed, 13 Nov 2026)
/** The slack a timer adds to a CSS transition it waits for (the transition ends, then the timer: closeModal's D_FLIP + 20), ms. */
export const SLACK_MS = 20;
/** A timer that waits for a CSS transition of `ms` to end: the token plus the fixed slack. */
export const afterMs = (/** @type {number} */ ms) => ms + SLACK_MS;

/** The smoothstep 3t² − 2t³ of t clamped to 0..1: the ease of a FADE or a mix against a clock (a thing that travels takes easeMove). num.js. */
export { smooth01 } from './num.js';

/** The page's one Reduce Motion read and its short forms are a11y/motion.ts's (review CH-08): this file re-exports them, so the copied panes and the
 *  app answer Reduce Motion from one place, by one rule. `reduceMotionMQ` reads that answer for the copied code that asks the list. */
import { reduced, REDUCED_MOVE_MS, reducedMs, fadeMs } from '../../a11y/motion.ts';
export { reduced, REDUCED_MOVE_MS, reducedMs, fadeMs };
export const reduceMotionMQ = { get matches() { return reduced(); }, addEventListener() {}, removeEventListener() {} };

