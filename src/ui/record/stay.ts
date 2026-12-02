// The patient's stay clock as the page reads it: seconds since this patient began (bedside seconds plus 86400 for every disease day, and a day's fraction).
// The engine owns the clock: every frame carries `clockS` (hales-engine, `Engine.clockS`); this only reads it.
import type { StayDays } from './types.ts';

/** the frame field the stay clock reads (an engine frame has it, with `day`, `t` and `gen` beside it) */
export interface StayFrame { clockS: number; day?: number; t?: number; gen?: number }

/** seconds since this patient began: bedside seconds plus 86400 per disease day (and fraction) */
export function staySecondsOf(frame: StayFrame): number {
  return frame.clockS;
}
/** the same moment in stay days */
export const stayDaysOf = (frame: StayFrame): StayDays => staySecondsOf(frame) / 86400;
