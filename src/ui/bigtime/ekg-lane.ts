// The EKG lane at the top of the Chart for windows of 30 s or less (what Over time showed under Tests): a schematic EKG timed to the model's own beats (copied/ekg.copied.js), in stay days.
import { ekgSeries } from '../tests/copied/ekg.copied.js';
import { DAY_S } from './lod.ts';

/** the beats the lane is timed by (the moments the heart's phase wrapped, stay days) and the heart rate */
export interface EkgIn { beats: ArrayLike<number>; hr: number }
/** the lane's samples over a..b (stay days): x in stay days, v as a fraction of the R wave (-0.26 … 1) */
export function ekgLane(e: EkgIn, a: number, b: number): { x: number[]; v: number[] } {
  const secs: number[] = [];
  for (let i = 0; i < e.beats.length; i++) secs.push(e.beats[i]! * DAY_S);
  const o = ekgSeries(secs, a * DAY_S, b * DAY_S, 60 / (e.hr > 20 ? e.hr : 70)) as { x: number[]; v: number[] };
  return { x: o.x.map((t) => t / DAY_S), v: o.v.slice() };
}
