// Whether the slide's data cards follow the live model because of the hold-to-strain button (controls-run.ts strainHold): live from the press, and after the release until the live model is back
// at rest on the slide's own state (the figure's labels' own rule, scene/labels/settled.ts atRest), or at most STRAIN_BACK_MS; the slide leaving ends it at once.
// (Portal day 7, 4 Dec 2026: the strain raised the figure while the tiles stood at 17.7 and 113/72.) The flag itself is pin.ts setSlideLive, which every slide card reads.
import { onFrame } from '../../engine/index.ts';
import { clock, type TimerId } from '../../clock/frame.ts';
import { atRest, shownFp } from '../../scene/labels/settled.ts';
import { setSlideLive } from '../tests/slide/pin.ts';

/** The longest a released strain keeps the cards live: the strain's fall (engine STRAIN_FALL, 1.5 s), the shown means' window (a breath and a beat, display-mean.js, about 5 s) and room. */
export const STRAIN_BACK_MS = 9000;
let backOff: (() => void) | null = null, backTimer: TimerId | null = null;
const stopBack = (): void => { backOff?.(); backOff = null; if (backTimer != null) clock.cancel(backTimer); backTimer = null; };

/** The strain is pressed: the cards follow the live model. */
export function strainLiveOn(): void { stopBack(); setSlideLive(true); }
/** The strain is let go: the cards stay live while the model recovers, and read the slide's own numbers again once it rests there. */
export function strainLiveRelease(): void {
  stopBack();
  const back = (): void => { stopBack(); setSlideLive(false); };
  backOff = onFrame((f) => { if (atRest(f, shownFp())) back(); });
  backTimer = clock.after(back, STRAIN_BACK_MS, 'strain-back');
}
/** The slide leaves: the cards read the slide's numbers at once (the next slide's cards land on their own numbers, never a recovering model's). */
export function strainLiveOff(): void { stopBack(); setSlideLive(false); }
