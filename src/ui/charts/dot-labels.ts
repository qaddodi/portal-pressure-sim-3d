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
export interface Placed {
  i: number;
  side: 'left' | 'right' | 'above' | 'below';
  x: number;
  anchor: 'start' | 'end' | 'middle';
  top: number;
  lh: number;
  lines: LabelLine[];
  box: Box;
  lead: [number, number, number, number] | null;
}
export interface PlotBox { L: number; R: number; T: number; B: number }

/** Baseline that centres a line of type `size` on `cy` (one rule for every word and glyph on a line). */
export const midline = (cy: number, size: number) => cy + 0.35 * size;

/** Places one name per item. `ok` is false when any name overlaps another name or a mark, leaves the plot, or has a word wider than its column. */
export function columnLabels(items: readonly LabelIn[], plot: PlotBox, f: number, size = f, rules: readonly (readonly number[])[] = []): { placed: Placed[]; ok: boolean } {
  // (on paper a name keeps off the plot's level rules, the cut-off's dashed line and the gridlines: `rules` are tiers of rows, the most to keep clear first; the first tier every name fits is used)
  let last = columnLabelsAt(items, plot, f, size, []);
  for (const tier of rules) { const o = columnLabelsAt(items, plot, f, size, tier); last = o; if (o.ok) return o; }
  return rules.length ? last : columnLabelsAt(items, plot, f, size, []);
}
function columnLabelsAt(items: readonly LabelIn[], plot: PlotBox, f: number, size: number, rules: readonly number[]): { placed: Placed[]; ok: boolean } {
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
  const okWide = ok;
  // (the layout below runs from each name's wanted height; a leader through another place's mark is undone by swapping the two names' turns and laying out again)
  const settle = (): boolean => {
    ok = okWide;
    for (const l of ls) l.c = l.want;
    // the marks are fixed: a name that would cover one moves off it, up or down, whichever is nearer
    const fixed = [...items.map((it) => ({ x0: it.x - it.r - 2, x1: it.x + it.r + 2, c: it.y, h: 2 * it.r + 4 })), ...rules.map((y) => ({ x0: plot.L, x1: plot.R, c: y, h: 2.5 }))];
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
      const it = items[l.i]!, lx = l.x + (l.side === 'left' ? 4 : -4);
      const leadFrom = (y: number): [number, number, number, number] | null => {
        const dx = it.x - lx, dy = it.y - y, dd = Math.hypot(dx, dy);
        return dd > it.r + 3 ? [lx, y, it.x - (dx / dd) * (it.r + 2), it.y - (dy / dd) * (it.r + 2)] : null;
      };
      // (from the name's middle; where that runs through another place's mark, from higher or lower on the name's own edge: UI review 4 Dec, B-20)
      const clears = (g: readonly number[] | null) => !g || items.every((o, k) => k === l.i || segDisc(g, o.x, o.y) >= o.r + 2);
      l.lead = [0, 0.25, -0.25, 0.4, -0.4].map((k) => leadFrom(l.c + k * l.h)).find(clears) ?? leadFrom(l.c);
      if (l.top < top - 0.5 || l.top + l.h > bottom + 0.5) ok = false;
    }
    for (let a = 0; a < ls.length; a++) {
      for (let b = a + 1; b < ls.length; b++) if (across(ls[a]!, ls[b]!) && Math.abs(ls[a]!.c - ls[b]!.c) < (ls[a]!.h + ls[b]!.h) / 2) ok = false;
      for (const m of fixed) if (across(ls[a]!, m) && Math.abs(ls[a]!.c - m.c) < (ls[a]!.h + m.h) / 2 - 2) ok = false;
    }
    return ok;
  };
  settle();
  // A leader through another place's mark reads as naming that mark (UI review 4 Dec, B-20; Choose a treatment at 532 px: Propranolol's leader ran through Carvedilol's dot, and the check
  // never looked). The name whose leader runs through a mark and that mark's own name swap turns in their column, the layout runs again, and the swap is kept when fewer leaders do.
  // (a leader that crosses another name's leader reads as naming the wrong dot as well: the pair is looked at the same way, tips-complete Fig 10, "TIPS, 8 mm" over "TIPS, 10 mm")
  const through = (): [L, L] | null => {
    for (const l of ls) {
      const g = l.lead;
      if (!g) continue;
      for (const q of ls) if (q !== l && q.side === l.side && (segDisc(g, items[q.i]!.x, items[q.i]!.y) < items[q.i]!.r + 1 || (q.lead && segsCross(g, q.lead)))) return [l, q];
    }
    return null;
  };
  const count = () => ls.filter((l) => l.lead && ls.some((q) => q !== l && (segDisc(l.lead!, items[q.i]!.x, items[q.i]!.y) < items[q.i]!.r + 1 || (q.lead && segsCross(l.lead!, q.lead))))).length;
  // (failing a swap, the name steps along its column, half a line at a time, up to two lines either way, where the leader then clears)
  const tries = (a: L, b: L): (() => void)[] => [() => { const w = a.want; a.want = b.want; b.want = w; },
    ...[1, -1, 2, -2, 3, -3, 4, -4].map((k) => () => { a.want += k * 0.5 * lh; })];
  for (let k = 0, bad = count(); bad > 0 && k < ls.length * 2; k++) {
    const pair = through();
    if (!pair) break;
    const [a, b] = pair, wa = a.want, wb = b.want;
    let better = false;
    for (const t of tries(a, b)) {
      t(); settle();
      const now = count();
      if (now < bad) { bad = now; better = true; break; }
      a.want = wa; b.want = wb;
    }
    if (!better) { settle(); break; }
  }
  // (and a leader still through another place's mark, or across another name or another leader, is not clear)
  for (const l of ls) {
    const g = l.lead;
    if (!g) continue;
    for (const q of ls) {
      if (q === l) continue;
      if (segDisc(g, items[q.i]!.x, items[q.i]!.y) < items[q.i]!.r + 1 || leadHitsBox(g, q.box) || (q.lead && segsCross(g, q.lead))) ok = false;
    }
  }
  return { placed: ls.sort((a, b) => a.i - b.i).map(({ i, side, x, anchor, top: t, lh: h, lines, box, lead }) => ({ i, side, x, anchor, top: t, lh: h, lines, box, lead })), ok };
}

/** A name's lines in a column `room` px wide: the names on one line joined by " · " when that fits, else each name on its own lines, wrapped at its words (`wrap` false: a name is one line, whatever
 *  the room, and the column that cannot hold it is no place for it: the printed page, where a name never wraps). */
export function nameLines(names: readonly LabelLine[], room: number, size: number, wrap = true): LabelLine[] {
  if (names.length > 1) {
    const s = names.map((n) => n.s).join(' · '), weight = Math.max(...names.map((n) => n.weight));
    if (measure(s, size, weight) <= room) return [{ s, weight }];
  }
  return names.flatMap((n) => (wrap ? wrapWords(n.s, size, n.weight, room) : [n.s]).map((s) => ({ s, weight: n.weight })));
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

/** Whether the segments a–b and c–d cross (each runs across the other, not just touching). */
export function segsCross([ax, ay, bx, by]: readonly number[], [cx, cy, dx, dy]: readonly number[]): boolean {
  const o = (px: number, py: number, qx: number, qy: number, rx: number, ry: number) => Math.sign((qx - px) * (ry - py) - (qy - py) * (rx - px));
  return o(ax!, ay!, bx!, by!, cx!, cy!) * o(ax!, ay!, bx!, by!, dx!, dy!) < 0 && o(cx!, cy!, dx!, dy!, ax!, ay!) * o(cx!, cy!, dx!, dy!, bx!, by!) < 0;
}
/** Whether two segments cross or touch (an end of one on the other counts): the strict test of a crowded chart's last tries (curve/frame.ts LAST_TRIES). */
export function segsMeet([ax, ay, bx, by]: readonly number[], [cx, cy, dx, dy]: readonly number[]): boolean {
  const o = (px: number, py: number, qx: number, qy: number, rx: number, ry: number) => Math.sign((qx - px) * (ry - py) - (qy - py) * (rx - px));
  return o(ax!, ay!, bx!, by!, cx!, cy!) * o(ax!, ay!, bx!, by!, dx!, dy!) <= 0 && o(cx!, cy!, dx!, dy!, ax!, ay!) * o(cx!, cy!, dx!, dy!, bx!, by!) <= 0
    && Math.max(ax!, bx!) >= Math.min(cx!, dx!) && Math.max(cx!, dx!) >= Math.min(ax!, bx!) && Math.max(ay!, by!) >= Math.min(cy!, dy!) && Math.max(cy!, dy!) >= Math.min(ay!, by!);
}
const boxesMeet = (a: Box, b: Box) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
export function leadHitsBox([x1, y1, x2, y2]: readonly number[], b: Box): boolean {
  const inside = (x: number, y: number) => x > b[0] && x < b[2] && y > b[1] && y < b[3];
  if (inside(x1!, y1!) || inside(x2!, y2!)) return true;
  const edges: number[][] = [[b[0], b[1], b[2], b[1]], [b[2], b[1], b[2], b[3]], [b[2], b[3], b[0], b[3]], [b[0], b[3], b[0], b[1]]];
  return edges.some((e) => segsCross([x1!, y1!, x2!, y2!], e));
}

/** The same column rule on a chart whose marks sit on drawn lines (the curve cards, owner's pick B carried over, 2 Dec 2026): each name stands in a column
 *  one gap off its own mark's edge, on the side away from the plot's middle (a mark right of the middle names to its left), its edge aligned to that column,
 *  and slides up or down only as far as it must to clear the lines, the other words and marks (`score`, the chart's own obstacles: 0 is clear) and the
 *  names already placed; a straight leader runs from the name to its mark's rim and may not run through another name. A name that finds no clear place on its
 *  own side tries the other. `ok` is false when any name found none. Placed nearest first: the name that can stand closest to its mark takes its place, then the next. */
type Score = (box: Box, lead: [number, number, number, number] | null, i: number) => number;
export function sideLabels(items: readonly LabelIn[], plot: PlotBox, f: number, size: number, score: Score, near1 = 1, free = false): { placed: Placed[]; ok: boolean } {
  // (leaders of up to six lines of type first; only a chart with no such way through takes leaders of up to ten)
  const near = sideLabelsOnce(items, plot, f, size, score, 6, near1, free);
  return near.ok ? near : sideLabelsOnce(items, plot, f, size, score, 10, near1, free);
}
function sideLabelsOnce(items: readonly LabelIn[], plot: PlotBox, f: number, size: number, score: Score, most: number, near1: number, free: boolean): { placed: Placed[]; ok: boolean } {
  const lh = 1.25 * size, gap = 1.4 * f, midX = (plot.L + plot.R) / 2, step = 0.25 * f, span = plot.B - plot.T;
  // (two names stand at least a third of a line apart, so two one-line names never read as one name of two lines)
  const apart = (a: Box, b: Box) => boxesMeet([a[0] - 0.2 * f, a[1] - 0.25 * f, a[2] + 0.2 * f, a[3] + 0.25 * f], b);
  const marks: Box[] = items.map((it) => [it.x - it.r - 1, it.y - it.r - 1, it.x + it.r + 1, it.y + it.r + 1]);
  type Try = Placed & { cost: number };
  // (how far past the first gap a column may stand, in lines of type, when the lines leave no room nearer)
  const OUT = [0, 1, 2, 3, 4.5, 6];
  // (a name stands nearer its own mark than any other, give or take a line: the eye gives a word to the nearest dot, whatever its leader says)
  const gapTo = (b: Box, x: number, y: number) => Math.hypot(Math.max(0, b[0] - x, x - b[2]), Math.max(0, b[1] - y, y - b[3]));
  const nearestTo = (b: Box, i: number) => { const d = gapTo(b, items[i]!.x, items[i]!.y); return items.every((o, j) => j === i || gapTo(b, o.x, o.y) + near1 * f > d); };
  // (a leader never runs through another place's mark: it reads as naming that mark; UI review 4 Dec, B-20)
  const throughMark = (lead: readonly number[] | null, i: number) => !!lead && items.some((o, j) => j !== i && segDisc(lead, o.x, o.y) < o.r + 1);
  const MOST = most * f, reach = (l: number[] | null) => (l ? Math.hypot(l[2]! - l[0]!, l[3]! - l[1]!) : 0);
  // (and the columns of the marks just past it on that side, so the names of a close cluster share one column, aligned, their leaders fanning out without crossing)
  const outs = (i: number, side: 'left' | 'right') => {
    const it = items[i]!, sg = side === 'left' ? -1 : 1, own = it.x + sg * (it.r + gap);
    const shared = items.filter((o, j) => j !== i && sg * (o.x - it.x) > 0 && Math.abs(o.x - it.x) < 8 * f).map((o) => sg * (o.x + sg * (o.r + gap) - own) / f);
    return [...new Set([...OUT, ...shared.map((v) => Math.round(v * 100) / 100)])].sort((a, b) => a - b);
  };
  // every clear place for mark i on either side, nearest its mark first
  const tries = (i: number): Try[] => {
    const it = items[i]!, pref: 'left' | 'right' = it.x >= midX ? 'left' : 'right', out: Try[] = [];
    for (const side of [pref, pref === 'left' ? 'right' : 'left'] as const) for (const out1 of outs(i, side)) {
      const x = side === 'left' ? it.x - it.r - gap - out1 * f : it.x + it.r + gap + out1 * f, room = side === 'left' ? x - plot.L - 2 : plot.R - x - 2;
      if (room < 2 * f) continue;
      const lines = it.lines(room), lw = Math.max(0, ...lines.map((l) => measure(l.s, size, l.weight))), h = lines.length * lh;
      if (lw > room + 0.5) continue;
      const x0 = side === 'left' ? x - lw : x, x1 = side === 'left' ? x : x + lw;
      for (let k = 0; k * step <= span; k++) for (const sgn of k ? [1, -1] : [1]) {
        const c = it.y + sgn * k * step, top = c - h / 2;
        if (top < plot.T || top + h > plot.B) continue;
        const box: Box = [x0 - 2, top, x1 + 2, top + h];
        if (marks.some((m, j) => j !== i && boxesMeet(m, box))) continue;
        const lx = x + (side === 'left' ? 4 : -4), dx = it.x - lx, dy = it.y - c, dd = Math.hypot(dx, dy);
        const lead: [number, number, number, number] | null = dd > it.r + 3 ? [lx, c, it.x - (dx / dd) * (it.r + 2), it.y - (dy / dd) * (it.r + 2)] : null;
        if (reach(lead) > MOST || !nearestTo(box, i) || score(box, lead, i) > 0 || throughMark(lead, i)) continue;
        out.push({ i, side, x, anchor: side === 'left' ? 'end' : 'start', top, lh, lines, box, lead, cost: reach(lead) + (side === pref ? 0 : f) + 2 * f * (lines.length - 1) });
      }
    }
    // (then over or under the mark, centred on it, for a mark the lines hem in at both sides: a crossing, or a dot under a falling line)
    for (const side of ['above', 'below'] as const) {
      const room = plot.R - plot.L - 4, lines = it.lines(room), lw = Math.max(0, ...lines.map((l) => measure(l.s, size, l.weight))), h = lines.length * lh;
      const x = Math.max(plot.L + 2 + lw / 2, Math.min(plot.R - 2 - lw / 2, it.x));
      for (let k = 0; k * step <= span; k++) {
        const c = it.y + (side === 'above' ? -1 : 1) * (it.r + 0.5 * f + h / 2 + k * step), top = c - h / 2;
        if (top < plot.T || top + h > plot.B) break;
        const box: Box = [x - lw / 2 - 2, top, x + lw / 2 + 2, top + h];
        if (marks.some((m, j) => j !== i && boxesMeet(m, box))) continue;
        const ly = side === 'above' ? top + h - 0.1 * size : top + 0.1 * size, lx = Math.max(box[0] + 4, Math.min(box[2] - 4, it.x)), dx = it.x - lx, dy = it.y - ly, dd = Math.hypot(dx, dy);
        const lead: [number, number, number, number] | null = dd > it.r + 0.6 * f ? [lx, ly, it.x - (dx / dd) * (it.r + 2), it.y - (dy / dd) * (it.r + 2)] : null;
        if (reach(lead) > MOST || !nearestTo(box, i) || score(box, lead, i) > 0 || throughMark(lead, i)) continue;
        out.push({ i, side, x, anchor: 'middle', top, lh, lines, box, lead, cost: reach(lead) + f });
        break;
      }
    }
    // (free, a crowded chart's last try only: any open spot within reach, the name on one line, its leader from the box's nearest edge to the dot)
    if (free) {
      const lines = it.lines(plot.R - plot.L - 4), lw = Math.max(0, ...lines.map((l) => measure(l.s, size, l.weight))), h = lines.length * lh;
      for (let top = plot.T; top + h <= plot.B; top += 0.5 * f) for (let x0 = plot.L + 2; x0 + lw <= plot.R - 2; x0 += 0.5 * f) {
        const box: Box = [x0 - 2, top, x0 + lw + 2, top + h];
        if (boxesMeet(box, marks[i]!) || marks.some((m, j) => j !== i && boxesMeet(m, box))) continue;
        // (a name to one side stands one dot's width or more off it, as a column name does; one over or under it spans the dot)
        const right = x0 >= it.x + it.r + 2, left = x0 + lw <= it.x - it.r - 2, spans = x0 <= it.x && it.x <= x0 + lw;
        if (!right && !left && !spans) continue;
        const c = top + h / 2, side: Placed['side'] = right ? 'right' : left ? 'left' : it.y < top ? 'below' : 'above';
        const x = right ? x0 : left ? x0 + lw : x0 + lw / 2, lx = right ? x - 4 : left ? x + 4 : it.x, ly = right || left ? c : side === 'below' ? top + 0.1 * size : top + h - 0.1 * size;
        const dx = it.x - lx, dy = it.y - ly, dd = Math.hypot(dx, dy);
        if (dd <= it.r + 3) continue;
        const lead: [number, number, number, number] = [lx, ly, it.x - (dx / dd) * (it.r + 2), it.y - (dy / dd) * (it.r + 2)];
        if (reach(lead) > MOST || !nearestTo(box, i) || score(box, lead, i) > 0 || throughMark(lead, i)) continue;
        out.push({ i, side, x, anchor: right ? 'start' : left ? 'end' : 'middle', top, lh, lines, box, lead, cost: reach(lead) + 3 * f });
      }
    }
    return out.sort((a, b) => a.cost - b.cost);
  };
  // (two places can stand together when neither name, nor its leader, lands on the other's, and the leaders do not cross)
  const fit = (p: Try, q: Try) => !apart(p.box, q.box) && !(p.lead && leadHitsBox(p.lead, q.box)) && !(q.lead && leadHitsBox(q.lead, p.box)) && !(p.lead && q.lead && segsCross(p.lead, q.lead));
  // (each mark's places, nearest first, thinned so two kept places of one column stand at least half a line apart: forty real choices, not forty nudges)
  const thin = (ts: Try[]) => ts.filter((t, k) => !ts.slice(0, k).some((u) => u.side === t.side && u.x === t.x && Math.abs(u.top - t.top) < 0.3 * f)).slice(0, 60);
  const opts = items.map((_, i) => thin(tries(i)));
  // the most hemmed-in mark chooses first; each takes its nearest place that leaves the rest a way through, trying the next when it does not (a bounded search)
  const order = items.map((_, i) => i).sort((a, b) => opts[a]!.length - opts[b]!.length || items[a]!.y - items[b]!.y);
  const pick: (Try | null)[] = items.map(() => null);
  let budget = 20000;
  const go = (n: number): boolean => {
    if (n === order.length) return true;
    const i = order[n]!;
    for (const p of opts[i]!) {
      if (--budget < 0) return false;
      if (order.slice(0, n).some((j) => !fit(pick[j]!, p))) continue;
      pick[i] = p;
      if (go(n + 1)) return true;
    }
    pick[i] = null;
    return false;
  };
  const ok = order.length > 0 && opts.every((o) => o.length) && go(0);
  const placed: Placed[] = ok ? pick.map((p) => { const { cost: _c, ...q } = p!; return q; }) : [];
  return { placed, ok: ok || !items.length };
}

/** The distance from a point to segment `g`. */
export function segDisc(g: readonly number[], x: number, y: number): number {
  const [ax, ay, bx, by] = g as [number, number, number, number], dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
  const t = L ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L)) : 0;
  return Math.hypot(ax + t * dx - x, ay + t * dy - y);
}
