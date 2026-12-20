// A second picture of the slide the page already stands on (the tucked view after the untucked one, a retake after a check that was not about the model): the model is where the last
// picture's pin put it, so putting it back again, and waiting for the page to be still after that, buys nothing. Pure (a Node test drives it: tests/held-slide.test.ts); host-slide.ts reads the page.
//
// Root cause of the 31 to 36 ms the model step cost every picture of a slide after the first (his d34fa43a brief, timing.csv: model_pin 5 to 9 ms, model_still 25 to 33 ms, on all six
// tucked pictures): `modelSlide` sent a restore of the very state the model was already paused on, waited for the worker's answer and for a frame of it, and then waited again for the page to
// be still, which the settle step does a moment later with the same check. Nothing had moved the model between the two requests; the host's own pin state says so.

/** What the last finished model step left: which slide it was, how many moves of the model the page had made then, and the saved state it put back. */
export interface HeldSlide { key: string; moves: number; snap: unknown }

/** What the page says now, as plain values. */
export interface HeldNow {
  key: string;
  /** the talk is open on the slide's talk, at the slide's stop and beat */
  atSlide: boolean;
  moves: number;
  /** the page has eased to a saved state, or never pinned one (pin-state.ts `stale`) */
  stale: boolean;
  /** the saved state the page last eased to */
  snap: unknown;
  /** the live frame: whether the model runs, and its time */
  frame: { running: boolean; t: number } | null;
  /** the slide's procedure is walked to a step, or its time-lapse asked: those run the model */
  walks: boolean;
}

/** '' when the model may be left as it stands; else the reason it may not (the full put-back runs and says so in the log). */
export function keepsModel(held: HeldSlide | null, now: HeldNow): string {
  if (!held) return 'no picture of a slide before this one';
  if (held.key !== now.key) return 'another slide or beat than the last picture';
  if (!now.atSlide) return 'the talk does not stand at the slide';
  if (now.walks) return 'a procedure step or a time-lapse is asked';
  if (now.moves !== held.moves) return 'the page has moved the model since the last pin';
  if (now.stale) return 'the page has eased to a saved state since the last pin';
  const snap = now.snap as { t?: unknown } | null;
  if (!snap || snap !== held.snap || typeof snap.t !== 'number' || !Number.isFinite(snap.t)) return 'no saved state is pinned';
  if (!now.frame || now.frame.running) return 'the model is running';
  if (Math.abs(now.frame.t - snap.t) > 1e-9) return 'the model is not at the pinned moment';
  return '';
}

/** Whether the model step waits for the page to be still after its pin. Not in the static apply (the capture's): the settle step that follows always runs the same check, so the
 *  second one only proved the same stillness twice (20 Dec: 5.0 of the 18 s a talk's figures spent being set, 22 of 29 pictures, Ascites). */
export const modelWaitsStill = (staticApply: boolean): boolean => !staticApply;
