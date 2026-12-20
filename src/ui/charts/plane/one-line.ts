// A name on the printed page is one line, never wrapped (design lead, 15 Dec 2026: "every chart name sits next to its own mark, with its leader ending on that mark. A name never wraps").
// The original layout (layout.generated.js, a copy never edited here) breaks a name into two or three lines when it has no room beside its point on one; the paper takes that name and finds it one
// line of its own: beside its point where a one-line place is clear, else the nearest clear place in the plot with a leader to the point. Pure on the layout's numbers; tests/plane-one-line.test.ts.
import { measure } from '../measure.ts';
import type { Box, Fr, PlacedName } from './model.ts';

interface Pt { x: number; y: number }

const meets = (b: Box, o: Box, pad = 0) => b[0] < o[2] + pad && b[2] > o[0] - pad && b[1] < o[3] + pad && b[3] > o[1] - pad;
const nearestOn = (b: Box, p: Pt): [number, number] => [Math.min(Math.max(p.x, b[0]), b[2]), Math.min(Math.max(p.y, b[1]), b[3])];
/** How much nearer its own point a name stands than any other's, in px, below which it needs a leader to say whose it is. */
const MORE = 8;
const gapTo = (b: Box, p: Pt) => { const [x, y] = nearestOn(b, p); return Math.hypot(x - p.x, y - p.y); };
/** Whether the segment a to b runs through the box. */
function crossesBox(a: Pt, b: Pt, o: Box): boolean {
  let t0 = 0, t1 = 1;
  const dx = b.x - a.x, dy = b.y - a.y;
  for (const [p, q] of [[-dx, a.x - o[0]], [dx, o[2] - a.x], [-dy, a.y - o[1]], [dy, o[3] - a.y]] as const) {
    if (p === 0) { if (q < 0) return false; continue; }
    const r = q / p;
    if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; }
  }
  return true;
}
/** A name's lines as one: a line that broke after a dash joins to the next without a space ("Budd–" and "Chiari"). */
export const oneLineText = (lines: readonly string[]): string => lines.reduce((s, l) => (s ? (/[–-]$/.test(s) ? s + l : `${s} ${l}`) : l), '');

/**
 * The names with every name on one line. A name of one line stays as it is. A name of two or more is set on one line at the nearest clear place to its own point (right, left, over, under, then
 * anywhere in the plot, nearest first), clear of every other name, point, zone word and line name (`avoid`), and a name that stands off its point has a leader that ends at the point's ring.
 * A name with no clear place keeps the lines it had.
 * `walls`: the cut-off lines, which a name keeps clear of,
 * and crosses (the line breaking round it) only where no place is clear of them. Returns new names; the input is not changed.
 */
export function oneLineNames(
  at: readonly Pt[], names: readonly (PlacedName | null)[], pr: number, fr: Fr, fs: number, avoid: readonly Box[], walls: readonly Box[] = [], weight = 600,
): (PlacedName | null)[] {
  const out = names.map((n) => (n ? { ...n, box: [...n.box] as Box } : null));
  const lh = fs * 1.2, gap = pr + 4, room: Box = [fr.L + 2, fr.T, fr.R - 2, fr.B - 2];
  // (d runs from the point's centre: a name over, under or beside the ring is by its dot and needs no leader)
  const awayFrom = (d: number, size: number) => d > gap + 0.5 * size;
  const fits = (b: Box) => b[0] >= room[0] && b[2] <= room[2] && b[1] >= room[1] && b[3] <= room[3];
  const discs: Box[] = at.map((q) => [q.x - pr - 2, q.y - pr - 2, q.x + pr + 2, q.y + pr + 2]);
  for (let i = 0; i < out.length; i++) {
    const n = out[i];
    if (!n) continue;
    const p = at[i]!;
    // (a name of one line that stands as near another point as its own, with no leader, is judged again: the eye gives a word to the nearest mark)
    const as = (b: Box) => Math.min(Infinity, ...at.filter((q, j) => j !== i && Math.hypot(q.x - p.x, q.y - p.y) >= 3).map((q) => gapTo(b, q) - gapTo(b, p)));
    if (n.lines.length < 2 && (n.lead || as(n.box) >= MORE)) continue;
    const size = n.fs ?? fs, text = oneLineText(n.lines), w = measure(text, size, weight), h = size * 1.2;
    const others = out.flatMap((o, j) => (o && j !== i ? [o.box] : []));
    // (the places: beside the point first, a little high or low, over and under it, then every spot of the plot on a coarse grid; the nearest to the point wins, a place beside it before one away)
    const spots: { b: Box; anchor: PlacedName['anchor']; x: number; y: number }[] = [];
    const add = (anchor: PlacedName['anchor'], x: number, top: number) => {
      const x0 = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
      spots.push({ b: [x0, top, x0 + w, top + h], anchor, x, y: top + size * 0.85 });
    };
    for (const k of [0, -0.5, 0.5, -1, 1]) { add('start', p.x + gap, p.y - h / 2 + k * size); add('end', p.x - gap, p.y - h / 2 + k * size); }
    const slid = (k: number) => Math.min(Math.max(p.x + k * w, room[0] + w / 2), room[2] - w / 2);
    for (const k of [0, -0.3, 0.3, -0.6, 0.6]) { add('middle', slid(k), p.y - gap - h); add('middle', slid(k), p.y + gap); }
    for (let top = room[1]; top + h <= room[3]; top += 3) for (let x0 = room[0]; x0 + w <= room[2]; x0 += 5) add('start', x0, top);
    let best: (typeof spots)[number] | null = null, bestCost = Infinity, across = false;
    // (clear of the cut-off lines first; where no place is, across one, as the original layout lets a name sit: the line breaks round the name)
    for (const crossing of [false, true]) {
      if (best) break;
      const stand = [...avoid, ...others, ...discs, ...(crossing ? [] : walls)];
      for (const s of spots) {
        if (!fits(s.b) || stand.some((o) => meets(s.b, o, 1))) continue;
        const d = gapTo(s.b, p);
        // (a place far from its point, or as near another point as its own, needs the leader that says whose it is: a leader the eye can find, 10 px past the ring, and crossing no name)
        const lead = awayFrom(d, size) || as(s.b) < MORE;
        if (lead && d < pr + 10) continue;
        const [lx, ly] = nearestOn(s.b, p);
        const cut = (o: Box) => crossesBox(p, { x: lx, y: ly }, o);
        if (lead && (others.some(cut) || discs.some((o, k) => k !== i && cut(o)))) continue;
        const cost = d + (lead ? 0.6 * size : 0);
        if (cost < bestCost) { best = s; bestCost = cost; across = crossing && walls.length > 0; }
      }
    }
    if (!best) continue;
    const [lx, ly] = nearestOn(best.b, p), far = awayFrom(Math.hypot(lx - p.x, ly - p.y), size) || as(best.b) < MORE;
    out[i] = { ...n, x: best.x, y: best.y, anchor: best.anchor, lines: [text], box: best.b, lead: far ? [lx, ly] : null, fs: size, across };
  }
  return out;
}
