// How long a slide's cards wait before they come in as they are: the one place the give-up times of an arrival are named.
// Before (30 Nov review, item 10) five timers were spread over the card layer, the inputs and the landing: 8 s twice, 30 s, 25 s, 6 s. A slide can
// sit half-arrived at any of them, so each is a number here, with the one
// reason it exists, and the card layer arms them all through `giveUpAfter`. All are REAL time (the audit's 20x clock must not shorten a wait on the
// second engine or a fetch). Pure; tests/arrival-times.test.ts.
import { clock } from '../../clock/frame.ts';

/** A piece that stops making progress this long lets its slide in as it is (a failed piece never hides the talk).
 *  Counted from the last step the arrival made, so a slow screen still working is never cut short. Also the longest the numbers are waited for. */
export const NET_MS = 8000;
/** The slide's cap, from its start, whatever progress is made (a card that never stops changing never hides the talk). */
export const HARD_MS = 30000;
/** A Tests pane's code is a fetch: it is waited for longer than the net, because a card let in before it is drawn stands at the placeholder's height and the pane then stands past its foot. */
export const PANE_MS = 25000;
/** A landing that never settles lands anyway (the camera follows something for ever): nothing waits for good. */
export const LANDING_MS = 6000;
/** How long a card's measured height must stand still before the card is let in (a late row or readout has come by then). */
export const SETTLE_MS = 120;
/** The audit's static capture sees no card come in and measures the layout again before every picture, so its cards hold for two frames (a row or readout that mounts in the frame after the first
 *  measure has come by then) and not for the whole of SETTLE_MS. Set by the capture for its run (capture-fast.ts) and put back; a learner's page always holds SETTLE_MS. */
export const CAPTURE_SETTLE_MS = 34;
let held = SETTLE_MS;
export const settleHoldMs = (): number => held;
export const setCaptureSettle = (on: boolean): void => { held = on ? CAPTURE_SETTLE_MS : SETTLE_MS; };

/** How long a slide stands landed before the cards of the next one are built out of sight.
 *  The arrival's own glide and the figure's ease are over by then, and a learner who presses Next at once gets the cards the usual way. */
export const AHEAD_MS = 700;

/** Arm one give-up: after `ms` of real time `set` is called with `key` (the slide's, or the numbers'); the returned remover cancels it.
 *  Written for an effect: `useEffect(() => giveUpAfter(setLate, key, NET_MS), [key])`. */
export function giveUpAfter(set: (key: string) => void, key: string, ms: number): () => void {
  const t = clock.afterReal(() => set(key), ms);
  return () => clock.cancel(t);
}
