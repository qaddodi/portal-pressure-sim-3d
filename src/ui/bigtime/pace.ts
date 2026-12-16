// The event-paced day axis (docs/approved/timeline-chart.md, picked 24 Nov 2026 from mock o2): the days are cut into pieces, each with one constant scale
// set by how many events it holds, so a busy stretch gets room and a quiet one is folded. Inside a piece the scale never changes, so slopes stay true.
// Pure: the pieces come from the whole run's event days, so zooming only looks through a window onto the same axis.
import type { Visit } from './reader-types.ts';
import { fraction } from '../text/fraction.ts';
/** one stretch of the axis with one constant scale; a bedside visit (`visit`) is a piece of its own, opened so it is never under `PaceOpts.minPx` wide on the whole stay */
export interface Piece { a: number; b: number; w: number; visit?: Visit }
export interface PaceOpts {
  /** the bedside visits (stay days), carved out of the day pieces as pieces of their own */
  visits?: readonly Visit[];
  /** the plot's width, px: a visit piece is never narrower than `minPx` of it on the whole stay (default 800) */
  plotW?: number;
  minPx?: number;
}
/** the narrowest a bedside visit is drawn on the whole stay, px (mock 1: "a tinted piece, never a sub-pixel sliver") */
export const VISIT_MIN_PX = 36;
export interface Pace {
  pieces: readonly Piece[];
  /** true when every piece has the same scale (an axis with nothing to fold) */
  flat: boolean;
  /** the axis position of a day, in scaled days (monotonic, piecewise linear) */
  at(day: number): number;
  /** the day at an axis position */
  day(pos: number): number;
}

/** the scale of a cluster of `n` events over `len` days: busier per day opens wider (×1 for a loose few, up to ×10 for a crowd); a run of days with none folds to a third */
export const scaleFor = (n: number, len: number): number => {
  if (n === 0 || len <= 0) return 1 / 3;
  const dens = n / len;
  return n >= 4 && dens >= 2 ? 10 : n >= 4 && dens >= 1 ? 6 : n >= 3 && dens >= 0.5 ? 3 : 1;
};

/** a short word for a scale, as the axis row says it */
export const scaleWord = (w: number): string => (w < 0.5 ? `${fraction(1, 3)} scale` : w < 1.5 ? '1× scale' : `${Math.round(w)}× scale`);

export function paceOf(days: readonly number[], full: readonly [number, number], opts: PaceOpts = {}): Pace {
  const [f0, f1] = full, span = Math.max(1e-6, f1 - f0), gap = span / 16;
  const ds = days.filter((d) => d >= f0 - 1e-9 && d <= f1 + 1e-9).sort((a, b) => a - b);
  // events that follow each other within a sixteenth of the run are one cluster; a piece starts and ends ON its first and last event day (never on a bin edge), the days between clusters fold
  const clusters: { a: number; b: number; n: number }[] = [];
  for (const d of ds) { const c = clusters[clusters.length - 1]; if (c && d - c.b <= gap) { c.b = d; c.n++; } else clusters.push({ a: d, b: d, n: 1 }); }
  const raw: Piece[] = [];
  let at0 = f0;
  for (const c of clusters) {
    if (c.b - c.a <= 1e-9) continue;   // one day (or one event): no piece of its own, it sits in the folded days
    if (c.a > at0 + 1e-9) raw.push({ a: at0, b: c.a, w: scaleFor(0, c.a - at0) });
    raw.push({ a: c.a, b: c.b, w: scaleFor(c.n, c.b - c.a) }); at0 = c.b;
  }
  if (f1 > at0 + 1e-9 || !raw.length) raw.push({ a: at0, b: f1, w: raw.length ? scaleFor(0, f1 - at0) : 1 });
  const merged: Piece[] = [];
  for (const q of raw) { const l = merged[merged.length - 1]; if (l && l.w === q.w) l.b = q.b; else merged.push({ ...q }); }
  const pieces = carve(merged, opts, f0, f1);
  const flat = pieces.every((p) => p.w === pieces[0]!.w) && !pieces.some((p) => p.visit);
  // beyond the run's ends the axis goes on at the nearest day piece's scale (a visit's own scale is huge: it must not stretch what lies outside the run)
  const w0 = pieces.find((p) => !p.visit)?.w ?? 1, w1 = [...pieces].reverse().find((p) => !p.visit)?.w ?? 1;
  const cum: number[] = [0];
  for (const p of pieces) cum.push(cum[cum.length - 1]! + (p.b - p.a) * p.w);
  const at = (d: number): number => {
    if (d <= f0) return d - f0 < 0 ? (d - f0) * w0 : 0;
    if (d >= f1) return cum[cum.length - 1]! + (d - f1) * w1;
    let lo = 0, hi = pieces.length - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (pieces[m]!.a <= d) lo = m; else hi = m - 1; }
    return cum[lo]! + (d - pieces[lo]!.a) * pieces[lo]!.w;
  };
  const day = (pos: number): number => {
    if (pos <= 0) return f0 + pos / w0;
    const tot = cum[cum.length - 1]!;
    if (pos >= tot) return f1 + (pos - tot) / w1;
    let lo = 0, hi = pieces.length - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (cum[m]! <= pos) lo = m; else hi = m - 1; }
    return pieces[lo]!.a + (pos - cum[lo]!) / pieces[lo]!.w;
  };
  return { pieces, flat, at, day };
}

/**
 * The bedside visits carved out of the day pieces (WS3a, docs/approved/chart-timescale.md). Each visit becomes a piece of its own, opened to at least `minPx` of the plot on the whole stay:
 * with `k` visits and the rest of the axis `R` scaled days wide, each visit takes `v` scaled days where v = f (R + sum of visits), f = minPx / plotW
 * (kept under 0.6 / k so the visits never take the whole plot). The day pieces keep their scales.
 */
function carve(day: Piece[], opts: PaceOpts, f0: number, f1: number): Piece[] {
  const vs: Visit[] = [];
  for (const v of [...(opts.visits ?? [])].sort((x, y) => x.a - y.a)) {
    const a = Math.max(f0, v.a), b = Math.min(f1, v.b), last = vs[vs.length - 1];
    // (a visit shorter than a tenth of a millisecond, or one lying across the last, is not a piece of its own)
    if (b - a < 1e-9 || (last && a < last.b)) continue;
    vs.push({ a, b, day: v.day });
  }
  if (!vs.length) return day;
  // each visit is ONE piece, however many day pieces it crosses (one scale across it: a visit split in two pieces repeated its label and broke its slopes);
  // the day pieces keep what no visit covers
  const segs: Piece[] = vs.map((v) => ({ a: v.a, b: v.b, w: 1, visit: v }));
  for (const p of day) {
    let at = p.a;
    for (const v of vs) {
      if (v.b <= at || v.a >= p.b) continue;
      if (v.a > at + 1e-12) segs.push({ a: at, b: v.a, w: p.w });
      at = Math.max(at, v.b);
    }
    if (p.b > at + 1e-12) segs.push({ a: at, b: p.b, w: p.w });
  }
  segs.sort((p, q) => p.a - q.a);
  const plotW = Math.max(60, opts.plotW ?? 800), k = segs.filter((s) => s.visit).length;
  const f = Math.min((opts.minPx ?? VISIT_MIN_PX) / plotW, 0.6 / Math.max(1, k));
  const rest = segs.reduce((n, s) => (s.visit ? n : n + (s.b - s.a) * s.w), 0);
  let v = 0;
  for (let i = 0; i < 12; i++) { let tot = rest; for (const s of segs) if (s.visit) tot += Math.max(s.b - s.a, v); v = f * tot; }
  for (const s of segs) if (s.visit) s.w = Math.max(s.b - s.a, v) / (s.b - s.a);
  return segs;
}

/** the bedside pieces of an axis */
export const visitPieces = (pace: Pace): readonly (Piece & { visit: Visit })[] => pace.pieces.filter((p): p is Piece & { visit: Visit } => !!p.visit);

/**
 * The Chart's axis (direction A, owner 2 Dec 2026: "one clock per view"): one scale everywhere, so a step of x means the same time across the whole window.
 * Inside a bedside visit the window is that visit's minutes; across the stay it is days, and a visit is where it truly is (a bead when it is thinner than a few pixels).
 * The pieces are kept only to say where each visit is (the record is read per visit); every piece has the scale 1.
 */
export function linearOf(full: readonly [number, number], visits: readonly Visit[] = []): Pace {
  const [f0, f1] = full;
  const pieces: Piece[] = [];
  let at = f0;
  for (const v of [...visits].sort((x, y) => x.a - y.a)) {
    const a = Math.max(f0, v.a), b = Math.min(f1, v.b), last = pieces[pieces.length - 1];
    if (b - a < 1e-9 || (last && a < last.b)) continue;
    if (a > at + 1e-12) pieces.push({ a: at, b: a, w: 1 });
    pieces.push({ a, b, w: 1, visit: { a, b, day: v.day } }); at = b;
  }
  if (f1 > at + 1e-12 || !pieces.length) pieces.push({ a: at, b: Math.max(f1, at + 1e-9), w: 1 });
  return { pieces, flat: true, at: (d) => d - f0, day: (p) => f0 + p };
}
