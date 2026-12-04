// History's strip readings and its paced axis (docs/approved/timeline-story.md, option A): the readings a course can be followed by, the days paced as the Over time chart paces them
// (bigtime/pace.ts: a busy stretch gets room), and a reading at a day. The case bar's rail (case/strip.ts) and the story view read them. The drawn strip itself had no caller and is gone
// (4 Dec UI review, C-16).
import { withUnit } from '../charts/fmt.ts';
import { valueAt, type Series } from '../bigtime/record.ts';
import { paceOf, type Pace } from '../bigtime/pace.ts';
import type { Visit } from '../bigtime/reader-types.ts';
import type { MedBar } from '../bigtime/marks.ts';
import { MEASURE_OF } from '../bigtime/measures.ts';
import type { Chapter, Tone } from './story.ts';

/** the readings the strip can draw: id (the measure's), name, unit, colour token (the Chart's measure's, so READING_COLOUR's), scale to the unit, decimals, and the line a gradient is judged by */
export const STRIP_METRICS = [
  { id: 'ppg', name: 'PPG', unit: 'mmHg', tok: MEASURE_OF.ppg!.tok, k: 1, dp: 1, ref: 12 },
  { id: 'hvpg', name: 'HVPG', unit: 'mmHg', tok: MEASURE_OF.hvpg!.tok, k: 1, dp: 1, ref: 12 },
  { id: 'asc', name: 'Ascites', unit: 'L', tok: MEASURE_OF.asc!.tok, k: 1, dp: 1, ref: null },
  { id: 'shunt', name: 'Shunt', unit: '%', tok: MEASURE_OF.shunt!.tok, k: 100, dp: 0, ref: null },
] as const;
export type StripMetric = (typeof STRIP_METRICS)[number]['id'];

export interface StripIn {
  series: Readonly<Record<string, Series | undefined>>;
  metric: StripMetric;
  chapters: readonly Chapter[];
  /** the key moments' days and tones (a line each) */
  marks: readonly { day: number; tone: Tone }[];
  meds: readonly MedBar[];
  /** the whole course, in days */
  full: readonly [number, number];
  /** the day the figure is at when it is not the last (the days after it are the future, dimmed), else null */
  cut: number | null;
  /** the day the first stent went in, or null: after it the gradient is the PSG, against its target (hv-flag.ts, F-17) */
  stentDay?: number | null;
  /** the bedside visits (stay days): pieces of their own on the same axis the Chart draws; whoever draws the playhead over this strip passes the same list to `stripAxis` */
  visits?: readonly Visit[];
}


/** where a day sits along the strip, 0 at the start and 1 at today: the paced axis, from the key days (the scene and the playhead both read it) */
export function stripAxis(keyDays: readonly number[], full: readonly [number, number], visits: readonly Visit[] = [], plotW = 600): { pace: Pace; frac(day: number): number } {
  const pace = paceOf(keyDays, full, { visits, plotW }), a = pace.at(full[0]), span = Math.max(1e-9, pace.at(full[1]) - a);
  return { pace, frac: (d) => Math.max(0, Math.min(1, (pace.at(d) - a) / span)) };
}

/** the strip's reading at a day, in its unit ("16.4 mmHg"), or null */
export function stripReading(series: StripIn['series'], metric: StripMetric, day: number, stentDay: number | null = null): string | null {
  const m = STRIP_METRICS.find((x) => x.id === metric)!, v = m.id === 'hvpg' && stentDay != null && day >= stentDay ? null : valueAt(series[m.id], day);
  return v == null ? null : withUnit((v * m.k).toFixed(m.dp), m.unit);
}
