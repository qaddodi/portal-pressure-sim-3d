// Names for a scatter's dots, written on the chart beside their clusters (owner's pick B, "names on the chart", treatment card mock, 2 Dec 2026).
// Two rules any scatter that names its dots can share:
//  - groupMarks: marks closer than their own radii are one place on the chart (Embolization and DSRS at 57.4%, 16.8 and 16.7 mmHg; TIPS 10 mm and Mesocaval):
//    they are named once, together, never as two words fighting for one spot (the "8" that floated away from its dot).
//  - columnLabels: each name goes into the empty side of the plot next to its cluster (a mark left of the middle names to its right, one right of it to its left),
//    in a column whose edge is the cluster's own edge plus one gap, spread up and down only as far as it must to clear every other name and mark, with a
//    straight leader from the name to its dot's rim. Every width is measured (measure.ts), every line centred by one rule (baseline = centre + 0.35 size).
// tests/dot-labels.test.ts holds both rules on the treatment card's real numbers at every card width.
import { measure } from './measure.ts';

export interface Mark { x: number; y: number; r: number }
export interface MarkGroup<M extends Mark> { ms: M[]; x: number; y: number; r: number }

/** Marks within `k` of their summed radii of any member of a group join it (single link), so a pair that overlaps by any amount is one place. */
export function groupMarks<M extends Mark>(marks: readonly M[], k = 0.9): MarkGroup<M>[] {
  const gs: MarkGroup<M>[] = [];
  for (const m of marks) {
    const near = gs.filter((g) => g.ms.some((o) => Math.hypot(o.x - m.x, o.y - m.y) < (o.r + m.r) * k));
    const g: MarkGroup<M> = near[0] ?? { ms: [], x: m.x, y: m.y, r: m.r };
    if (!near.length) gs.push(g);
    for (const o of near.slice(1)) { g.ms.push(...o.ms); gs.splice(gs.indexOf(o), 1); }
    g.ms.push(m);
    // (the group sits at its first mark, the one drawn first; its reach covers every member)
    const a = g.ms[0]!;
    g.x = a.x; g.y = a.y; g.r = Math.max(...g.ms.map((o) => Math.hypot(o.x - a.x, o.y - a.y) + o.r));
  }
  return gs;
}

export interface LabelLine { s: string; weight: number }
export interface LabelIn { x: number; y: number; r: number; lines: (room: number) => LabelLine[] }
export type Box = [number, number, number, number];
export interface Placed { i: number; side: 'left' | 'right'; x: number; anchor: 'start' | 'end'; top: number; lh: number; lines: LabelLine[]; box: Box; lead: [number, number, number, number] | null }
export interface PlotBox { L: number; R: number; T: number; B: number }

/** Baseline that centres a line of type `size` on `cy` (one rule for every word and glyph on a line). */
export const midline = (cy: number, size: number) => cy + 0.35 * size;

/** Places one name per item. `ok` is false when any name overlaps another name or a mark, leaves the plot, or has a word wider than its column. */
export function columnLabels(items: readonly LabelIn[], plot: PlotBox, f: number, size = f): { placed: Placed[]; ok: boolean } {
  const lh = 1.25 * size, gap = 1.4 * f, midX = (plot.L + plot.R) / 2, top = plot.T - 0.6 * f, bottom = plot.B - 0.2 * f;
  type L = Placed & { c: number; want: number; h: number; x0: number; x1: number; room: number };
  const ls: L[] = [];
  let ok = true;
  for (const side of ['left', 'right'] as const) {
    const idx = items.map((_, i) => i).filter((i) => (items[i]!.x >= midX) === (side === 'left'));
    if (!idx.length) continue;
    const x = side === 'left' ? Math.min(...idx.map((i) => items[i]!.x - items[i]!.r)) - gap : Math.max(...idx.map((i) => items[i]!.x + items[i]!.r)) + gap;
    const room = side === 'left' ? x - plot.L - 4 : plot.R - x - 4;
    for (const i of idx) {
      const it = items[i]!, lines = it.lines(room), lw = Math.max(0, ...lines.map((l) => measure(l.s, size, l.weight)));
      if (lw > room + 0.5) ok = false;
      const h = lines.length * lh;
      ls.push({ i, side, x, anchor: side === 'left' ? 'end' : 'start', top: 0, lh, lines, box: [0, 0, 0, 0], lead: null, c: it.y, want: it.y, h, room,
        x0: side === 'left' ? x - lw : x, x1: side === 'left' ? x : x + lw });
    }
  }
  // the marks are fixed: a name that would cover one moves off it, up or down, whichever is nearer
  const fixed = items.map((it) => ({ x0: it.x - it.r - 2, x1: it.x + it.r + 2, c: it.y, h: 2 * it.r + 4 }));
  const across = (a: { x0: number; x1: number }, b: { x0: number; x1: number }) => !(a.x1 < b.x0 - 3 || b.x1 < a.x0 - 3);
  ls.sort((a, b) => a.want - b.want || a.i - b.i);   // (on screen the names keep their dots' order)
  for (let pass = 0; pass < 600; pass++) {
    let moved = false;
    for (let a = 0; a < ls.length; a++) for (let b = a + 1; b < ls.length; b++) {
      const p = ls[a]!, q = ls[b]!;
      if (!across(p, q)) continue;
      const need = (p.h + q.h) / 2 + 0.1 * f, gap2 = q.c - p.c;
      if (gap2 < need - 0.01) { const d = (need - gap2) / 2; p.c -= d; q.c += d; moved = true; }
    }
    for (const l of ls) for (const m of fixed) {
      if (!across(l, m)) continue;
      const need = (l.h + m.h) / 2 + 0.15 * f, d = l.c - m.c;
      if (Math.abs(d) < need - 0.01) { l.c = m.c + (d >= 0 ? need : -need); moved = true; }
    }
    for (const l of ls) {
      const lo = top + l.h / 2, hi = bottom - l.h / 2;
      if (l.c < lo - 0.01) { l.c = lo; moved = true; } else if (l.c > hi + 0.01) { l.c = hi; moved = true; }
    }
    if (!moved) break;
  }
  // (then one sweep down and one up, so the names that share columns end exactly clear of each other even where the spread above stopped short of settling)
  const need = (a: L, b: L) => (a.h + b.h) / 2 + 0.1 * f;
  for (let b = 1; b < ls.length; b++) for (let a = 0; a < b; a++) if (across(ls[a]!, ls[b]!) && ls[b]!.c < ls[a]!.c + need(ls[a]!, ls[b]!)) ls[b]!.c = ls[a]!.c + need(ls[a]!, ls[b]!);
  for (let b = ls.length - 1; b >= 0; b--) {
    const l = ls[b]!, hi = bottom - l.h / 2;
    if (l.c > hi) l.c = hi;
    for (let a = 0; a < b; a++) if (across(ls[a]!, l) && ls[a]!.c > l.c - need(ls[a]!, l)) ls[a]!.c = l.c - need(ls[a]!, l);
  }
  for (const l of ls) {
    l.top = l.c - l.h / 2;
    l.box = [l.x0, l.top, l.x1, l.top + l.h];
    const it = items[l.i]!, lx = l.x + (l.side === 'left' ? 4 : -4), dx = it.x - lx, dy = it.y - l.c, dd = Math.hypot(dx, dy);
    l.lead = dd > it.r + 3 ? [lx, l.c, it.x - (dx / dd) * (it.r + 2), it.y - (dy / dd) * (it.r + 2)] : null;
    if (l.top < top - 0.5 || l.top + l.h > bottom + 0.5) ok = false;
  }
  for (let a = 0; a < ls.length; a++) {
    for (let b = a + 1; b < ls.length; b++) if (across(ls[a]!, ls[b]!) && Math.abs(ls[a]!.c - ls[b]!.c) < (ls[a]!.h + ls[b]!.h) / 2) ok = false;
    for (const m of fixed) if (across(ls[a]!, m) && Math.abs(ls[a]!.c - m.c) < (ls[a]!.h + m.h) / 2 - 2) ok = false;
  }
  return { placed: ls.sort((a, b) => a.i - b.i).map(({ i, side, x, anchor, top: t, lh: h, lines, box, lead }) => ({ i, side, x, anchor, top: t, lh: h, lines, box, lead })), ok };
}

/** A name's lines in a column `room` px wide: the names on one line joined by " · " when that fits, else each name on its own lines, wrapped at its words. */
export function nameLines(names: readonly LabelLine[], room: number, size: number): LabelLine[] {
  if (names.length > 1) {
    const s = names.map((n) => n.s).join(' · '), weight = Math.max(...names.map((n) => n.weight));
    if (measure(s, size, weight) <= room) return [{ s, weight }];
  }
  return names.flatMap((n) => wrapWords(n.s, size, n.weight, room).map((s) => ({ s, weight: n.weight })));
}
export function wrapWords(s: string, size: number, weight: number, room: number): string[] {
  if (measure(s, size, weight) <= room) return [s];
  const out: string[] = [];
  let cur = '';
  for (const w of s.split(' ')) {
    const t = cur ? `${cur} ${w}` : w;
    if (cur && measure(t, size, weight) > room) { out.push(cur); cur = w; } else cur = t;
  }
  if (cur) out.push(cur);
  return out;
}
