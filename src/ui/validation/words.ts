// How the study comparison is said: numbers, the published side, the verdict. Pure, so node tests read it; every number is ledger.json's.

export type Status = 'ok' | 'near' | 'low' | 'high' | 'wrong-dir' | 'unjudged' | 'pending';
export interface Published {
  mean: number | null; kind: string; spread: number | number[] | null; lo: number | null; hi: number | null; n: number | null;
  openLow?: boolean; openHigh?: boolean;
}
export interface StudyRef { name: string; url: string | null }
export interface Row {
  id: string; area: string; reading: string; unit: string; change: boolean; patient: string; how: string; against: string | null; note: string;
  model: number | null; status: Status; fit: string; pub: Published; study: StudyRef; accepted: boolean;
}
export interface Way {
  id: string; reading: string; patient: string; how: string; expect: string; delta: number | null; unit: string; status: string; studies: StudyRef[];
}

/** A reading as a physician writes it: a true minus, a plus on a change, two places under 1, one under 100. */
export function num(v: number | null, signed = false): string {
  if (v == null) return '';
  const a = Math.abs(v), t = a !== 0 && a < 1 ? String(+a.toFixed(2)) : a < 100 ? String(+a.toFixed(1)) : a.toFixed(0);
  return (v < 0 && t !== '0' ? '−' : signed && v > 0 ? '+' : '') + t;
}
export const withUnit = (text: string, unit: string): string => (unit === '%' ? `${text}%` : unit ? `${text} ${unit}` : text);

export function publishedWords(r: Pick<Row, 'pub' | 'change' | 'unit'>): string {
  const p = r.pub, n = (v: number | null) => num(v, r.change);
  if (p.kind === 'target') return `no published volume; model target ${n(p.lo)} to ${n(p.hi)}`;
  if (p.kind === 'iqr') return `median ${n(p.mean)} (IQR ${n(p.lo)} to ${n(p.hi)})`;
  if (p.kind === 'band') {
    if (p.lo == null) return `${p.openHigh ? 'under' : 'at most'} ${n(p.hi)}`;
    if (p.hi == null) return `${p.openLow ? 'over' : 'at least'} ${n(p.lo)}`;
    return `${n(p.lo)} to ${n(p.hi)}`;
  }
  if (p.kind === 'ci95') return `${n(p.mean)} (95% CI ${n(p.lo)} to ${n(p.hi)})`;
  if ((p.kind === 'sd' || p.kind === 'sem') && typeof p.spread === 'number') return `${n(p.mean)} ± ${num(p.spread)} ${p.kind.toUpperCase()}`;
  return n(p.mean);
}

const PLAIN: Record<Status, string> = {
  ok: 'inside', near: 'near', low: 'below', high: 'above', 'wrong-dir': 'opposite way', unjudged: 'not judged', pending: 'not run yet',
};
/** The verdict in words. A missed change is said as a smaller or larger fall or rise: "above" reads backwards on a fall. */
export function verdict(r: Pick<Row, 'status' | 'change' | 'pub' | 'model'>): string {
  if (!r.change || (r.status !== 'low' && r.status !== 'high') || r.model == null) return PLAIN[r.status];
  const ref = r.pub.mean || ((r.pub.lo ?? 0) + (r.pub.hi ?? 0)) / 2;
  return `${Math.abs(r.model) < Math.abs(ref) ? 'smaller' : 'larger'} ${ref < 0 ? 'fall' : 'rise'}`;
}

export type Group = 'outside' | 'near' | 'inside' | 'all';
export type Tone = 'out' | 'near' | 'ok' | 'none';
export const toneOf = (s: Status): Tone => (s === 'ok' ? 'ok' : s === 'near' ? 'near' : s === 'low' || s === 'high' || s === 'wrong-dir' ? 'out' : 'none');
export const inGroup = (r: Row, g: Group): boolean => g === 'all' || toneOf(r.status) === (g === 'outside' ? 'out' : g === 'inside' ? 'ok' : 'near');

export function tally(rows: readonly Row[]): Record<Tone, number> {
  const t = { out: 0, near: 0, ok: 0, none: 0 };
  for (const r of rows) t[toneOf(r.status)]++;
  return t;
}

export const EXPECT: Record<string, string> = { up: 'should rise', down: 'should fall', zero: 'should not change', up0: 'should not fall', dn0: 'should not rise' };

/** Where the model mark, the published band and the average stand on one row's line, in per cent of its width. */
export function scale(r: Pick<Row, 'pub' | 'change' | 'model'>): { model: number; lo: number; hi: number; mean: number | null; zero: number | null } | null {
  const p = r.pub, m = r.model;
  const lo = p.lo ?? p.hi ?? p.mean, hi = p.hi ?? p.lo ?? p.mean;
  if (m == null || lo == null || hi == null) return null;
  const ends = [lo, hi, m, ...(p.mean == null ? [] : [p.mean]), ...(r.change ? [0] : [])];
  const min = Math.min(...ends), max = Math.max(...ends), pad = (max - min) * 0.12 || 1;
  const x = (v: number) => +(((v - min + pad) / (max - min + 2 * pad)) * 100).toFixed(2);
  return { model: x(m), lo: p.lo == null && p.hi != null ? 0 : x(lo), hi: p.hi == null && p.lo != null ? 100 : x(hi),
    mean: p.mean == null || p.kind === 'target' ? null : x(p.mean), zero: r.change ? x(0) : null };
}
