// Where the first values of the over-time charts stand (original: flow-time-labels.js). Each first value is a box that may stand over its start ring, under it, or beside it; it must
// be wholly inside the area, clear of every ring, every line, the axis numbers and the other first value; of the places that are clear the nearest to its own ring wins. Pure.
export type Box = readonly [number, number, number, number];
const BAD = 1e4, OUT = 1e6;
const hits = (a: Box, b: Box, m: number) => a[0] < b[1] + m && b[0] < a[1] + m && a[2] < b[3] + m && b[2] < a[3] + m;
const nearCircle = (b: Box, [cx, cy, r]: readonly [number, number, number], m: number) => { const dx = Math.max(b[0] - cx, 0, cx - b[1]), dy = Math.max(b[2] - cy, 0, cy - b[3]); return dx * dx + dy * dy < (r + m) * (r + m); };
/** The points of a polyline taken every 3 px or less. */
export function dense(pts: readonly (readonly [number, number])[]): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < pts.length; i++) {
    out.push([pts[i]![0], pts[i]![1]]);
    if (i + 1 < pts.length) { const [x0, y0] = pts[i]!, [x1, y1] = pts[i + 1]!, n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 3); for (let k = 1; k < n; k++) out.push([x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n]); }
  }
  return out;
}
type Ring = readonly [number, number, number];
export interface PlaceArgs {
  f: number; area: Box; texts: readonly string[]; own: readonly Ring[]; circles: readonly Ring[]; lines: readonly (readonly (readonly [number, number])[])[];
  rects?: readonly Box[]; soft?: readonly Box[]; width: (t: string) => number;
}
export interface Placed { x: number; y: number; box: Box }
/**
 * The leader a first value draws to its ring when it stands away from it (flowtime/frame.ts): from the ring's edge to the nearest point of the box;
 * null when the value is near enough to need none.
 */
function leaderOf(cx: number, cy: number, r: number, box: Box, f: number): readonly [number, number, number, number] | null {
  const qx = Math.min(Math.max(cx, box[0]), box[1]), qy = Math.min(Math.max(cy, box[2]), box[3]), dx = qx - cx, dy = qy - cy, dist = Math.hypot(dx, dy);
  return dist < r + 0.9 * f ? null : [cx + (dx / dist) * (r + 1), cy + (dy / dist) * (r + 1), qx - (dx / dist) * 2, qy - (dy / dist) * 2];
}
/** Whether the straight leader (x0,y0)-(x1,y1) passes over the ring (cx,cy,r) of another value's start or end. */
function runsOverRing(l: readonly [number, number, number, number], [cx, cy, r]: readonly [number, number, number]): boolean {
  const n = Math.max(1, Math.ceil(Math.hypot(l[2] - l[0], l[3] - l[1]) / 1.5));
  for (let k = 0; k <= n; k++) if (Math.hypot(l[0] + ((l[2] - l[0]) * k) / n - cx, l[1] + ((l[3] - l[1]) * k) / n - cy) < r + 1) return true;
  return false;
}
/** Whether the straight leader (x0,y0)-(x1,y1) passes through the box (sampled every 1.5 px, box grown by m): a leader that runs through another value reads as that value's. */
function runsThrough(l: readonly [number, number, number, number], b: Box, m: number): boolean {
  const n = Math.max(1, Math.ceil(Math.hypot(l[2] - l[0], l[3] - l[1]) / 1.5));
  for (let k = 0; k <= n; k++) { const x = l[0] + ((l[2] - l[0]) * k) / n, y = l[1] + ((l[3] - l[1]) * k) / n; if (x > b[0] - m && x < b[1] + m && y > b[2] - m && y < b[3] + m) return true; }
  return false;
}
export function placeStarts({ f, area, texts, own, circles, lines, rects = [], soft = [], width }: PlaceArgs): Placed[] {
  const up = 0.78 * f, down = 0.25 * f, gap = 2, line = 2.6;
  // (the lines' points sorted by x: a place counts only the points in its own columns, found by a binary search, not by reading every point for each of its 300-odd places)
  const pts = lines.flatMap((l) => dense(l)).sort((a, b) => a[0] - b[0]), xs = Float64Array.from(pts, (p) => p[0]);
  const firstAt = (x: number): number => { let lo = 0, hi = xs.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (xs[mid]! > x) hi = mid; else lo = mid + 1; } return lo; };
  const boxOf = (x: number, y: number, w: number): Box => [x, x + w, y - up, y + down];
  type Cand = Placed & { cost: number };
  const cands: Cand[][] = texts.map((t, i) => {
    const [cx, cy, r] = own[i]!, w = width(t), out: Cand[] = [];
    const add = (x: number, y: number) => {
      const box = boxOf(x, y, w);
      let cost = 0;
      if (box[0] < area[0] || box[1] > area[1] || box[2] < area[2] || box[3] > area[3]) cost += OUT;
      for (const c of circles) if (nearCircle(box, c, gap)) cost += BAD;
      for (const q of rects) if (hits(box, q, gap)) cost += BAD;
      for (const q of soft) if (hits(box, q, 0)) cost += 30;
      let n = 0;
      for (let k = firstAt(box[0] - line); k < pts.length && xs[k]! < box[1] + line; k++) { const y = pts[k]![1]; if (y > box[2] - line && y < box[3] + line) n++; }
      if (n) cost += BAD + n;
      const mx = (box[0] + box[1]) / 2, my = (box[2] + box[3]) / 2;
      cost += 0.4 * Math.abs(x - cx) + Math.abs(my - cy);
      for (let j = 0; j < own.length; j++) if (j !== i && Math.hypot(mx - own[j]![0], my - own[j]![1]) < Math.hypot(mx - cx, my - cy)) cost += 60;
      out.push({ x, y, box, cost });
    };
    // (the places left of and centred on the ring too, and taller columns: with only the right-hand ones a start in a crowded corner had no clear place and its value stood on its own ring, 21 Nov)
    for (const dx of [-3, r + 3, 2 * f, 4 * f, 6 * f, 9 * f, -w - r - 3, -w / 2]) {
      for (let k = 0; k < 16; k++) { add(cx + dx, cy - r - gap - 0.5 - down - k * 0.35 * f); add(cx + dx, cy + r + gap + 0.5 + up + k * 0.35 * f); }
      for (let k = -3; k <= 3; k++) add(cx + dx, cy + 0.35 * f + k * 0.35 * f);
    }
    return out.sort((a, b) => a.cost - b.cost).slice(0, 48);
  });
  let best: { cost: number; chosen: Cand[] } | null = null;
  const walk = (i: number, chosen: Cand[], cost: number) => {
    if (best && cost >= best.cost) return;
    if (i === cands.length) { best = { cost, chosen: chosen.slice() }; return; }
    for (const c of cands[i]!) {
      let extra = c.cost;
      // (a value's leader to its ring never runs through another first value: tipping/antibiotic, the HVPG's "9 mmHg" led through the ascites' "0.0 L" on the same row)
      const lc = leaderOf(own[i]![0], own[i]![1], own[i]![2] - 2, c.box, f);
      if (lc) for (const q of circles) if (Math.hypot(q[0] - own[i]![0], q[1] - own[i]![1]) > 1 && runsOverRing(lc, q)) extra += BAD;
      chosen.forEach((o, j) => {
        if (hits(c.box, o.box, gap)) extra += BAD;
        const lo = leaderOf(own[j]![0], own[j]![1], own[j]![2] - 2, o.box, f);
        if ((lc && runsThrough(lc, o.box, 1)) || (lo && runsThrough(lo, c.box, 1))) extra += BAD;
      });
      chosen.push(c); walk(i + 1, chosen, cost + extra); chosen.pop();
    }
  };
  walk(0, [], 0);
  return (best as { chosen: Cand[] } | null)!.chosen.map(({ x, y, box }) => ({ x, y, box }));
}
