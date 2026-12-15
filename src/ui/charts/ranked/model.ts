// The ranked before-and-after chart (visual: 'ranked', 7 Dec 2026, Mohammad's pick of the treatments slide's four options): one row for each patient the slide's `of` lists, a ring
// where the patient started (the row's `from`) and a dot where it is now, on a scale that starts at zero, the lowest dot at the top. It reads the same points the plane reads
// (plane/data.ts), so a row is a slide's state or a patient of its own, with the numbers the engine worked out. This file is the pure part; the frame is ./frame.ts.
import { shown } from '../fmt.ts';
import type { PlanePoint } from '../plane/model.ts';

/** The reading the rows rank by (the PPG: portal vein minus IVC). */
export const RANK_KEY = 'ppg';
export interface RankedRow {
  name: string;
  from: number;
  to: number;
  /** the change, as the two printed readings differ */
  d: number;
  /** the change as a share of where it started, whole percent */
  pct: number;
  /** the model's own two numbers, unrounded: paper rounds each once from these (paperRow) */
  fromRaw?: number;
  toRaw?: number;
}

/** The rows: those with both readings, the lowest dot first. A row's numbers are as the tiles print them, so the change is the difference of what is on the screen. */
export function rankedRows(points: readonly PlanePoint[], key: string = RANK_KEY): RankedRow[] {
  const out: RankedRow[] = [];
  for (const p of points) {
    const a = p.from?.[key], b = p.f?.[key];
    if (typeof a !== 'number' || typeof b !== 'number' || !Number.isFinite(a) || !Number.isFinite(b)) continue;
    const from = shown(key, a), to = shown(key, b), d = +(to - from).toFixed(1);
    out.push({ name: p.name, from, to, d, pct: from ? Math.round((100 * d) / from) : 0, fromRaw: a, toRaw: b });
  }
  return out.sort((x, y) => x.to - y.to);
}

/** The scale's top: the highest reading, up to the next 5. */
export const rankedMax = (rows: readonly RankedRow[]): number => Math.max(5, Math.ceil(Math.max(0, ...rows.flatMap((r) => [r.from, r.to])) / 5) * 5);

const sign = (v: number, d = 1): string => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(d);
/** A row as paper prints it: each pressure whole, rounded once from the model's own number (never the tile's tenth rounded again: 9.46 is 9, not 9.5 and then 10), and the change the
 *  difference of the two whole numbers printed, so the reader's sum on the page gives it (design lead, 15 Dec, NUMBERS). */
export function paperRow(r: RankedRow): RankedRow {
  const from = Math.round(r.fromRaw ?? r.from), to = Math.round(r.toRaw ?? r.to), d = to - from;
  return { ...r, from, to, d, pct: from ? Math.round((100 * d) / from) : 0 };
}
/** A row's change as paper prints it: "−3 mmHg (−20%)". */
export const paperChangeText = (r: RankedRow): string => `${sign(r.d, 0)} mmHg (${r.pct > 0 ? '+' : r.pct < 0 ? '−' : ''}${Math.abs(r.pct)}%)`;
/** A row's change in words: "−3.5 mmHg (−20%)". */
export const changeText = (r: RankedRow): string => `${sign(r.d)} mmHg (${r.pct > 0 ? '+' : r.pct < 0 ? '−' : ''}${Math.abs(r.pct)}%)`;
/** The chart in a sentence. */
export const rankedWords = (rows: readonly RankedRow[]): string => (rows.length
  ? `Portal pressure gradient before and on each treatment, lowest first: ${rows.map((r) => `${r.name} ${r.from.toFixed(1)} to ${r.to.toFixed(1)} mmHg`).join('; ')}.`
  : 'Portal pressure gradient before and on each treatment.');
