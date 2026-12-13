// The pure loop of the static layout solve (layout-once.ts): run a step a bounded number of times and stop at the first reading that is the same as the one before it for `calm`
// readings running. No page, no timer, no clock: the step is injected, so the loop is tested in node (tests/static-layout.test.ts).

export interface FixedPointOpts {
  /** The most steps taken, however the readings move (the bound that keeps a name that never settles from holding the capture). */
  max: number;
  /** Equal readings running that count as a fixed point (2: the reading after a step did not change from the one before it). */
  calm?: number;
  /** A reason the reading cannot be called still even when it is equal to the last (a placement still running, a stale chip): '' when none. */
  why?: (reading: string) => string;
  /** The layout as it read before the first step: the first reading that equals it is calm already (one frame confirms a layout the step left as it stood, not two).
   *  Absent: the first step has nothing to equal. */
  seed?: string;
}
export interface FixedPointResult {
  /** Steps taken. */
  steps: number;
  converged: boolean;
  /** The last reading. */
  reading: string;
  /** What kept the last reading from being a fixed point ('' when it is one). */
  why: string;
  /** Every reading in order: the log says what moved. */
  readings: string[];
}

/** Takes `step` (which returns a reading of the layout after it) until `calm` readings in a row are equal and `why` has nothing to say, at most `max` times. */
export async function fixedPoint(step: (i: number) => Promise<string> | string, o: FixedPointOpts): Promise<FixedPointResult> {
  const calmNeed = Math.max(1, o.calm ?? 2), readings: string[] = [];
  let run = 0, why = '', last = o.seed;
  for (let i = 0; i < o.max; i++) {
    const reading = await step(i);
    run = last !== undefined && last === reading ? run + 1 : 0;
    last = reading;
    readings.push(reading);
    why = o.why?.(reading) ?? '';
    // (a reading equal to the one before it is the first calm one; `calm` of them in all)
    if (!why && run + 1 >= calmNeed) return { steps: i + 1, converged: true, reading, why: '', readings };
  }
  return { steps: readings.length, converged: false, reading: readings[readings.length - 1] ?? '', why: why || 'the readings kept changing', readings };
}
