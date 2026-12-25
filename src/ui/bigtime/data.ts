// What the timeline chart draws, gathered from the record (feed.ts: one calmed point a day, a step where a treatment came in) and History's entries. Pure: the page's two singletons
// are handed in by the hook (use-data.ts), so a test drives it with a made-up run.
import { MEASURES, type Measure } from './measures.ts';
import { marksOf, type EntryIn, type MarkLine, type MedBar, type Tone } from './marks.ts';
import type { Series } from './record.ts';
import type { NowPoint } from './view.ts';
import { stentedBy, HV_STENTED } from '../../engine/hv-flag.ts';

export interface Happened { id: number; day: number; at: number; label: string; kind: 'event' | 'change'; tone: Tone; detail?: string; params?: unknown; keys?: readonly string[] }
export interface Data {
  /** the model's own readings at the record's head (view.ts NowPoint), laid in by use-data; absent in a Data made from saved days */
  now?: NowPoint | null;
  series: Record<string, Series>;
  hvpg: Series | null;
  /** the moment the first stent opened (a TIPS or a DIPS), in stay days, or null: from that second no HVPG is drawn or read, the gradient across the stent is (hv-flag.ts PSG, F-17).
   *  A series that has the second (the record's seconds) is cut at it with `cutFrom` and `startFrom`; the day points are cut at the stent's day (`stentDay`). */
  stentAt: number | null;
  /** the stent's day, `Math.floor(stentAt)`: where the day points hand over (a day's point has no second). Kept for what still reads it by this name. */
  stentDay: number | null;
  /** the gradient across the stent, from the stent on (the PPG's own numbers: a stent's patient reads the PSG, never an HVPG, F-17); null with no stent */
  psg: Series | null;
  lines: MarkLine[];
  meds: MedBar[];
  happened: Happened[];
  /** the whole run, in days: the day points' own span, nothing invented (one day point is a run of no width: use-data.ts fullOf widens it to what the record keeps) */
  full: [number, number];
  /** nothing recorded at all */
  empty: boolean;
  /** only one day recorded (a patient the clock has not run on): the lanes show where the readings stand, and the card says the lines draw as time passes */
  short: boolean;
}
export interface DataIn {
  calm(key: string): { x: number[]; mid: number[] } | null;
  entries: readonly EntryIn[];
  labelsOf(params: unknown): Map<string, string>;
  /** the readouts hidden now (hidden.ts); the learner has not measured them */
  hidden: ReadonlySet<string> | null;
}

const seriesOf = (c: { x: number[]; mid: number[] } | null): Series | null => (c && c.x.length ? { x: c.x, y: c.mid } : null);
/** the measures the record can draw, those not hidden */
export const drawable = (hidden: ReadonlySet<string> | null): Measure[] => MEASURES.filter((m) => !(m.hide && hidden?.has(m.hide) && !(m.hide === 'trueHVPG' && hidden.has(HV_STENTED))));
/** the moment the first stent is in (stay days), from History's entries (each carries the parameters it left the patient with); an entry without `at` is at its day */
export const stentAtOf = (entries: readonly { day: number; at?: number; params?: unknown }[]): number | null => {
  let at: number | null = null;
  for (const e of entries) { const a = e.at ?? e.day; if (e.params != null && stentedBy(e.params) && (at == null || a < at)) at = a; }
  return at;
};
/** the first day a stent is in: the day the stent's moment falls on */
export const stentDayOf = (entries: readonly { day: number; at?: number; params?: unknown }[]): number | null => { const a = stentAtOf(entries); return a == null ? null : Math.floor(a); };
// a series with everything from the stent on cut away: every point before `at` stays, none at or after it
// (for day points `at` is the stent's day: its earlier point is the day before the change, read as the day before)
export const cutFrom = (s: Series | null, at: number | null): Series | null => {
  if (!s || at == null) return s;
  const keep = s.x.map((x, i) => (x < at ? i : -1)).filter((i) => i >= 0);
  return keep.some((i) => Number.isFinite(s.y[i]!)) ? { x: keep.map((i) => s.x[i]!), y: keep.map((i) => s.y[i]!) } : null;
};
/** a series from the stent on: every point at or after `at`, none before it (the other half of the hand-over: the HVPG ends where this begins) */
export const startFrom = (s: Series | null, at: number | null): Series | null => {
  if (!s || at == null) return null;
  const keep = s.x.map((x, i) => (x >= at ? i : -1)).filter((i) => i >= 0);
  return keep.length ? { x: keep.map((i) => s.x[i]!), y: keep.map((i) => s.y[i]!) } : null;
};

export function buildData(i: DataIn): Data {
  const series: Record<string, Series> = {};
  const stentAt = stentAtOf(i.entries), stentDay = stentAt == null ? null : Math.floor(stentAt);
  for (const m of drawable(i.hidden)) { const s = seriesOf(i.calm(m.key)); const t = m.hide === 'trueHVPG' ? cutFrom(s, stentDay) : s; if (t) series[m.id] = t; }
  const hvpg = series.hvpg ?? null;   // (the HVPG is a measure like the others; the field stays for what reads it by name)
  const { lines, meds } = marksOf(i.entries, i.labelsOf);
  const psg = startFrom(series.ppg ?? null, stentDay);
  const all = Object.values(series);
  let a = Infinity, b = -Infinity;
  for (const s of all) { a = Math.min(a, s.x[0]!); b = Math.max(b, s.x[s.x.length - 1]!); }
  const empty = !Number.isFinite(a), short = !empty && !(b > a);
  const happened: Happened[] = i.entries.filter((e) => e.kind === 'event' || e.kind === 'change').map((e) => ({
    id: e.id, day: e.day, at: e.at ?? e.day, label: e.label, kind: e.kind as 'event' | 'change', tone: e.kind === 'change' ? 'change' : (lines.find((l) => l.id === e.id)?.tone ?? 'info'),
    ...(e.detail ? { detail: e.detail } : {}), ...(e.params != null ? { params: e.params } : {}), ...(e.keys ? { keys: e.keys } : {}),
  }));
  return { series, hvpg, stentAt, stentDay, psg, lines, meds, happened, full: empty ? [0, 1] : [a, b], empty, short };
}

/** a procedure's name for the chooser and its toggle: the label without its size ("TIPS 8 mm" and "TIPS 10 mm" are one, "TIPS") */
export const baseName = (label: string): string => label.replace(/\s*[\d×].*$/, '') || label;
