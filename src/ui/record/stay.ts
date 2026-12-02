// The patient's stay clock as the page reads it: seconds since this patient began (bedside seconds plus 86400 for every disease day, and a day's fraction).
// The engine owns the clock: every frame carries `clockS` (hales-engine, `Engine.clockS`); this only reads it.
import type { StayDays } from './types.ts';

/** the frame's own fields the stay clock reads (an engine frame always has `clockS`; a hand-made frame in a test may carry only `day` and `t`) */
export interface StayFrame { clockS?: number; day?: number; t?: number; gen?: number }

/**
 * seconds since this patient began: the engine's `clockS`. A frame without it (a test's, one made before the engine posted it) reads by the clock's own
 * definition, whole disease days at 86400 s each plus the bedside seconds: no memory kept, so the same frame always reads the same.
 */
export function staySecondsOf(frame: StayFrame): number {
  const c = frame.clockS;
  return typeof c === 'number' && Number.isFinite(c) ? c : (frame.day ?? 0) * 86400 + (frame.t ?? 0);
}
/** the same moment in stay days */
export const stayDaysOf = (frame: StayFrame): StayDays => staySecondsOf(frame) / 86400;
