// The responder rule as a ruler (owner, 21 Dec 2026, mock 53): the HVPG fall on a scale with the cut-off marked and this patient's fall on it.
// Pure, so the card and its test read it.
import { fmt, NOT_SHOWN } from '../charts/fmt.ts';
import { RESPONSE_CUT, type ResponseRule } from './ratings.ts';

/** The scale's marks stand one primary cut-off apart and it runs to three of them or two cut-offs, whichever is longer: room for a quarter, and for the cut after a bleed. */
const STEP = RESPONSE_CUT.primary;
export const rulerMax = (cut: number): number => Math.max(3 * STEP, 2 * cut);
export interface RulerModel {
  /** the HVPG before and now as the tile prints them (mmHg), and the fall in whole percent */
  before: string; now: string; fall: string;
  /** the fall's place on the scale in percent of its length (0 to 100), null while a reading is not in or the HVPG cannot be measured */
  at: number | null;
  /** the cut-off, in percent of the scale's length and as the fall that marks it */
  cut: number; cutAt: number;
  /** the scale's marks: the fall each stands for and its place */
  ticks: readonly { text: string; at: number; cut: boolean }[];
  /** the side of the cut-off the fall is on (at it counts as over), for the words read aloud */
  side: 'over' | 'under' | null;
}

/** The ruler for a slide: `read` its readings (the baseline slide's under `from`), `rule` the use the response is judged by. A fall under 0 stands at the start, one past the scale at its end.
 *  `gone`: the HVPG is not read at the baseline or now (a blocked hepatic vein, a stent in: hv-flag.ts), so that number is a dash and there is no fall. */
export function rulerOf(read: (k: string, at?: string) => number | null | undefined, from: string, rule: ResponseRule, gone: { before?: boolean; now?: boolean } = {}): RulerModel {
  const cutAt = RESPONSE_CUT[rule], max = rulerMax(cutAt);
  const b = read('hvpg', from), v = read('hvpg');
  const known = !gone.before && !gone.now && typeof b === 'number' && b > 0 && typeof v === 'number';
  const fallPct = known ? ((b - v) / b) * 100 : null;
  const place = (x: number) => Math.round(Math.min(Math.max(x / max, 0), 1) * 1000) / 10;
  return {
    before: typeof b === 'number' && !gone.before ? fmt(b, 1) : NOT_SHOWN, now: typeof v === 'number' && !gone.now ? fmt(v, 1) : NOT_SHOWN,
    fall: fallPct == null ? NOT_SHOWN : `${fmt(fallPct, 0)}%`,
    at: fallPct == null ? null : place(fallPct),
    cut: place(cutAt), cutAt,
    ticks: Array.from({ length: Math.floor(max / STEP) + 1 }, (_, i) => ({ text: `${i * STEP}%`, at: place(i * STEP), cut: i * STEP === cutAt })),
    side: fallPct == null ? null : fallPct >= cutAt ? 'over' : 'under',
  };
}
