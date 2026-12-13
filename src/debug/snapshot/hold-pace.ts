// The model's pace while the capture holds a control down (host-press.ts). Its own file: a test reads it without the page.
/** How long a hold control is kept down before its picture, in the model's own seconds (3.92 s: the 4 s of real time it was held for at the model's pace of one).
 *  Hold to strain builds over 1.5 s of model time, the rest of the wait is the circulation answering. */
export const HOLD_MODEL_S = 3.9;
/** The model's pace while a control is held: three seconds of it in each real one, so the wait is 1.3 s, not 4 s (the worker's steps are the same size below a pace of 4:
 *  worker-core.js hemoStep, so the state at the end is the one the pace of one reaches). The page's own hold asks for one (controls-run.ts strainHold). */
export const HOLD_PACE = 3;
export const PACE_NORMAL = 1;
