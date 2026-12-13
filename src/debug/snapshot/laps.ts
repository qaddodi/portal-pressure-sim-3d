// The request's own laps, real ms by name: a phase's parts (the model phase is `model.find`, `model.open`, `model.apply`, `model.pin`,
// `model.still`, `model.beats`...). A lap adds to its name, so a step that runs twice (a slide landed again) is the sum of both.
// The coordinator clears them with the phases and hands them out with the stats; the timing log has a column for each (capture-fast-plan.ts).
import { clock } from '../../clock/frame.ts';

const laps: Record<string, number> = {};
export const lapsClear = (): void => { for (const k of Object.keys(laps)) delete laps[k]; };
export const lapsNow = (): Record<string, number> => ({ ...laps });
/** Adds the time since `from` (clock.nowReal ms) to the lap `name` and returns now, so laps chain: `t = lap('model.find', t)`. */
export function lap(name: string, from: number): number {
  const t = clock.nowReal();
  laps[name] = Math.round(((laps[name] ?? 0) + (t - from)) * 10) / 10;
  return t;
}
