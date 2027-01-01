// When the labels call a picture cut, at rest, or too small for names (controller.ts).
import { FADE } from './alpha.ts';

/** A dot that moves farther than this in one frame was cut (a new shot, a dive), not carried by a hand: its names leave. */
export const FOLLOW_JUMP = 60;
/** How long the picture must be still, after a hand on it, before the names are placed again. */
export const FOLLOW_MS = FADE.followMs;
/** A step long enough to finish any fade or crossing at once: what the labels take while the loading cover is up (nothing behind it is seen easing). */
export const COVERED_DT = 1e6;
/** A dot that moves more than this in a frame (px) is still moving: above float noise and below any motion, because a glide slowing as a flick does
 *  was taken for rest at 0.01 px a frame and the names then moved off spots that were legal mid-glide. */
export const REST_PX = 1e-6;
/** The names stand aside on a figure smaller than this (px) and come back above FIG_BACK: text never shrinks, so there they would lie over each other.
 *  The stations a slide names, the vessel picked and a reading the slide asks for stay. */
export const FIG_MIN_H = 200;
export const FIG_BACK = 230;
