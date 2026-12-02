// The patient's stay clock as the page reads it: seconds since this patient began (bedside seconds plus 86400 for every disease day, and a day's fraction).
// The engine owns the clock (`frame.clockS`, hales-engine WS1). Until that pin lands this falls back to the day number and the model's bedside time since the day began;
// once the frame carries `clockS` the fallback below is deleted.
import type { StayDays } from './types.ts';

/** the frame's own fields the stay clock reads */
export interface StayFrame { clockS?: number; day?: number; t?: number; gen?: number }

// (the fallback's memory: the model time at the frame where this disease day began, and the day and generation it is for)
let fbGen = NaN, fbDay = NaN, fbT0 = 0;

/** seconds since this patient began: bedside seconds plus 86400 per disease day (and fraction) */
export function staySecondsOf(frame: StayFrame): number {
  if (typeof frame.clockS === 'number' && Number.isFinite(frame.clockS)) return frame.clockS;
  const day = frame.day ?? 0, t = frame.t ?? 0, gen = frame.gen ?? 0;
  if (gen !== fbGen || day !== fbDay || t < fbT0) { fbGen = gen; fbDay = day; fbT0 = t; }
  return day * 86400 + (t - fbT0);
}
/** the same moment in stay days */
export const stayDaysOf = (frame: StayFrame): StayDays => staySecondsOf(frame) / 86400;
