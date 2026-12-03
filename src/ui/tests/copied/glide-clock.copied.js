// Copied from the 2D app at b3058ef3 (glide-clock.js). Kept here since 28 Nov 2026: edit this file directly.
// The clock a refit glide runs on. A glide that follows the cards (a data card tucked or untucked, a screen turned) starts just after a
// layout pass and a label pass, on a phone often a frame or two of 100 ms or more. Timed on the wall clock, that frame carries the
// glide a third of the way in one step: the view seems to snap to its new place and then settle. Here the clock moves on by what the
// frame took but never by more than STEP_MAX, so a slow frame holds the glide back a little instead of skipping part of it, and the first
// frame always draws the start. At 60 or 30 frames a second the clock is the wall clock; only a slow frame is held back.

/** The most one frame may advance a refit glide, in ms (two frames at 50 fps). */
export const STEP_MAX = 40;

/** The most any other glide of the camera moves on in one frame, in ms (a frame at 15 fps): a longer frame (a stall: the cards' entry, a label
 *  pass, a solve) holds the glide where it stood for the rest, so the move goes on from there and never lands its next part in one jump
 *  (16 Nov 2026, Sites and causes 2 to 3 on his Mac: a 1 s stall near the end landed the last 8 to 21 % of the move as a jump). stage-glide.js. */
export const STALL_MAX = 66;


