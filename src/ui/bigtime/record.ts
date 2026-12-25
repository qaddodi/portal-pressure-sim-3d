// A measure's readings along the days, and how they are read at one day. Pure.
import { calmedDays } from '../../engine/model/trail-calm.ts';
import { hvpgNotMeasurable } from '../../engine/hv-flag.ts';

/** A `y` of NaN is a gap: no reading could be taken then. */
export interface Series { x: readonly number[]; y: readonly number[] }

/** The day record's readings taken through a hepatic vein (the measures hidden with the true HVPG). */
export const HV_DAY_KEYS: ReadonlySet<string> = new Set(['hvpg', 'whvp', 'RHV']);
/** One trace along the days, calmed. A day whose HVPG cannot be measured (hv-flag.ts) is a gap in the hepatic readings, and no day left is no trace. */
export function calmedReadings(days: readonly { day: number; v: Record<string, number>; start?: boolean }[], key: string): { x: number[]; mid: number[] } {
  const had = HV_DAY_KEYS.has(key) ? days.filter((d) => d.v[key] != null) : [], gap = had.map((d) => hvpgNotMeasurable(d.v));
  if (!gap.includes(true)) return calmedDays(days, key) as { x: number[]; mid: number[] };
  // (the calming starts afresh where a gap ends, so no reading is averaged with one that could not be taken)
  const c = calmedDays(had.map((d, i) => (i && gap[i] !== gap[i - 1] ? { ...d, start: true } : d)), key) as { x: number[]; mid: number[] };
  const mid = c.mid.map((y, i) => (gap[i] ? NaN : y));
  return mid.some(Number.isFinite) ? { x: c.x, mid } : { x: [], mid: [] };
}

const read = (v: number): number | null => (Number.isFinite(v) ? v : null);

/** A series' stretches between its gaps: a line runs through each and never across one. A series with no gap is itself. */
export function runsOf(s: Series): readonly Series[] {
  if (s.y.every(Number.isFinite)) return [s];
  const out: { x: number[]; y: number[] }[] = [];
  let open = false;
  s.y.forEach((y, i) => {
    if (!Number.isFinite(y)) { open = false; return; }
    if (!open) out.push({ x: [], y: [] });
    open = true;
    out[out.length - 1]!.x.push(s.x[i]!); out[out.length - 1]!.y.push(y);
  });
  return out;
}

/** The reading at `day`: the last point at or before it (a step has two points on one day and the later wins), the first point's when the day is earlier, null for no points or in a gap. */
export function valueAt(s: Series | null | undefined, day: number): number | null {
  const n = s ? s.x.length : 0;
  if (!s || !n) return null;
  if (day <= s.x[0]!) return read(s.y[0]!);
  let lo = 0, hi = n - 1;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (s.x[mid]! <= day) lo = mid; else hi = mid - 1; }
  const a = lo, b = Math.min(n - 1, a + 1), xa = s.x[a]!, xb = s.x[b]!;
  if (b === a || day >= xb) return read(s.y[b]!);
  if (day === xa) return read(s.y[a]!);
  return read(s.y[a]! + (s.y[b]! - s.y[a]!) * (day - xa) / (xb - xa));
}

/** The points of a series from `a` to `b` as [x, y, x, y, …] through `X` and `Y`: what a lane draws. The two ends are the readings at `a` and `b` themselves (the line runs to the edge of the plot, never past it). */
export function pointsIn(s: Series, a: number, b: number, X: (d: number) => number, Y: (v: number) => number): number[] {
  const n = s.x.length, out: number[] = [];
  if (!n || b < s.x[0]! || a > s.x[n - 1]!) return out;
  const lo = Math.max(a, s.x[0]!), hi = Math.min(b, s.x[n - 1]!);
  out.push(X(lo), Y(valueAt(s, lo)!));
  for (let i = 0; i < n; i++) { const x = s.x[i]!; if (x > lo && x < hi) out.push(X(x), Y(s.y[i]!)); }
  if (hi > lo) out.push(X(hi), Y(valueAt(s, hi)!));
  return out;
}

/** A line needs two points: one reading is a point, and a round-capped pen draws a point as a dot (the stray dots beside the What to graph rows, owner 2 Dec). `pts` is pointsIn's [x, y, x, y, …]. */
export const drawsLine = (pts: readonly number[]): boolean => pts.length >= 4;

/** the series' largest reading over the whole run (a lane's scale does not move while the window does) */
export const maxOf = (s: Series | null | undefined): number => { let m = 0; if (s) for (const v of s.y) if (v > m) m = v; return m; };

/** the nearest of a few round steps that keeps `per` px or more between ticks */
export function tickStep(span: number, px: number, per = 44): number {
  for (const s of [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000]) if (px * s / Math.max(1e-9, span) >= per) return s;
  return 1000;
}

/** A path's points with every pixel column one point, the mean of the points in it. A 118 px line over a 120-day run holds several points in one column (two at the bleed's
 *  day, today's own at its end), and drawn one by one they were a vertical spike or a hook (3 Dec audit #15). Flat [x0, y0, x1, y1, ...] in and out. */
export function columnMeans(pts: readonly number[]): number[] {
  const out: number[] = [];
  let col = NaN, sx = 0, sy = 0, n = 0;
  const flush = () => { if (n) out.push(sx / n, sy / n); };
  for (let i = 0; i + 1 < pts.length; i += 2) {
    const c = Math.round(pts[i]!);
    if (c !== col) { flush(); col = c; sx = 0; sy = 0; n = 0; }
    sx += pts[i]!; sy += pts[i + 1]!; n++;
  }
  flush();
  return out;
}
