// One clock per view (direction A, owner 2 Dec 2026; the Chart rethink page): what a window of the Chart is. Pure, so the frame, the header and the tests read one rule.
// A window that lies inside one bedside visit is that visit's own minutes, counted from its start. Any other window is days (or the hours of a day), and each visit in it
// stands where it truly is. A window never mixes the two clocks.
import { DAY_S } from './lod.ts';
import type { RecordReader, Visit } from './reader-types.ts';
import { MEASURE_OF, TRACE_KEY_OF } from './measures.ts';
import { FOLLOW_S } from './marks.ts';
import type { Bedside } from '../timeline/story.ts';

/** how far past a visit's edge (a share of the window) a window may reach and still be that visit's: an ease or a pinch that ends a hair outside it stays in minutes */
export const VIEW_TOL = 0.02;

/** the visit a window is inside, or null when the window is days */
export function viewVisit<V extends Visit>(win: readonly [number, number], visits: readonly V[]): V | null {
  const [a, b] = win, tol = Math.max(0, b - a) * VIEW_TOL;
  for (const v of visits) if (a >= v.a - tol && b <= v.b + tol) return v;
  return null;
}

/** what the window is, in the header's words: "Day 0 · at the bedside" inside a visit, "Day 3" for one day or less, else "Days 0 to 12" */
export function viewWord(win: readonly [number, number], visits: readonly Visit[]): string {
  const v = viewVisit(win, visits);
  if (v) return `Day ${v.day} · at the bedside`;
  const a = Math.floor(win[0] + 1e-9), b = Math.floor(win[1] - 1e-9);
  return b <= a ? `Day ${a}` : `Days ${a} to ${b}`;
}

/** a moment outside a visit as the crosshair says it: the day, and its hour when the window is under two days */
export function dayWord(day: number, span: number): string {
  const d = Math.floor(day + 1e-9);
  if (span >= 2) return `Day ${Math.round(day)}`;
  const s = Math.round((day - d) * DAY_S), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  return `Day ${d} · ${h}:${String(m).padStart(2, '0')}`;
}

/** a bedside visit's hit room on the axis, px: a visit thinner than this (a 5 min visit on a 10 day window is under a pixel) is tapped by its bead */
export const BEAD_HIT_PX = 24;
/** the x room a visit answers a tap in: its true width, widened about its middle to `BEAD_HIT_PX` */
export function beadRoom(x0: number, x1: number): [number, number] {
  if (x1 - x0 >= BEAD_HIT_PX) return [x0, x1];
  const m = (x0 + x1) / 2;
  return [m - BEAD_HIT_PX / 2, m + BEAD_HIT_PX / 2];
}

/** the time a reading at a moment is the mean of, seconds: one breath (the readout's own window, engine display-mean.js) */
export const READ_S = 4;
/** a measure's mean on the bedside record from a to b (stay days): a pressure's bins' means, or a slow measure's last point; null where the record holds none */
export function meanOver(rec: Pick<RecordReader, 'band' | 'slow'>, id: string, a: number, b: number, last = true): number | null {
  const m = MEASURE_OF[id];
  if (!m || !(b > a)) return null;
  const tk = TRACE_KEY_OF[id], w = b - a;
  if (tk) {
    const bd = rec.band(tk, a, b, w);
    if (!bd.n) return null;
    let sum = 0;
    for (let i = 0; i < bd.n; i++) sum += bd.mean[i]!;
    return sum / bd.n;
  }
  const sl = rec.slow(m.key, a, b, w);
  return sl && sl.y.length ? sl.y[last ? sl.y.length - 1 : 0]! : null;
}

/** The bedside record as the Story reads it (story.ts Bedside): a reading over the breath ending at a moment inside a visit, and when a change made there has settled */
export function bedsideOf(rec: Pick<RecordReader, 'band' | 'slow' | 'visits'>): Bedside {
  const visitOf = (at: number): Visit | null => { for (const v of rec.visits()) if (at >= v.a - 1e-9 && at <= v.b + 1e-9) return v; return null; };
  return {
    read(id, at) { const v = visitOf(at); return v ? meanOver(rec, id, Math.max(v.a, at - READ_S / DAY_S), Math.max(at, Math.min(v.b, v.a + READ_S / DAY_S))) : null; },
    settled(at) { const v = visitOf(at); return v ? Math.min(v.b, at + FOLLOW_S / DAY_S) : null; },
  };
}
