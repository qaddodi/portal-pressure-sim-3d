// Where "This graft, 137" is printed beside its point on the How much liver chart: the first place clear of both curves, the line at 250, the dots on it and
// "Too much flow"; null where none is (the chart's spoken label says it then). In shares of the plot, sized on the narrowest phone.
export type Spot = 'right-over' | 'over' | 'over-2' | 'over-3' | 'over-4' | 'under' | 'left-under' | 'right-under' | 'left-over' | 'end-over' | 'end-over-2' | 'end-over-3' | 'right-level'
  | 'below' | 'below-2' | 'below-start' | 'below-start-2' | 'below-start-3' | 'below-start-4' | 'below-start-5';
interface Box { x0: number; x1: number; y0: number; y1: number }
export interface Plot {
  /** the curves as points, (0, 0) the plot's top left */
  curves: readonly (readonly { x: number; y: number }[])[];
  cut: number;
  /** where each curve crosses the cut: a dot stands there */
  marks: readonly number[];
}
const W = 0.34, H = 0.08, GX = 0.04, GY = 0.055, AIR = 0.008;
const SPOTS: readonly [Spot, number, number][] = [
  ['right-over', GX, -0.03 - H], ['over', -W / 2, -GY - H],
  ['over-2', -W / 2, -0.095 - H],
  ['over-3', -W / 2, -0.14 - H], ['over-4', -W / 2, -0.18 - H], ['under', -W / 2, GY], ['left-under', -GX - W, 0.03], ['right-under', GX, 0.03], ['left-over', -GX - W, -0.03 - H],
  // (at the right edge: the name ends over its point, as high as the curve behind it asks)
  ['end-over', -W - 0.005, -GY - H], ['end-over-2', -W - 0.005, -0.14 - H], ['end-over-3', -W - 0.005, -0.22 - H],
  // (a point at the top of the chart, a very small graft: nothing fits over it)
  ['right-level', 0.05, 0],
  // (a small graft on the lower curve sits between the two: the name goes under it, as far as the curve's own fall asks)
  ['below', -W / 2, 0.1], ['below-2', -W / 2, 0.18], ['below-start', 0, 0.14], ['below-start-2', 0, 0.22], ['below-start-3', 0, 0.3], ['below-start-4', 0, 0.38], ['below-start-5', 0, 0.46],
];
export const SPOT_IDS = SPOTS.map((s) => s[0]);
const meets = (a: Box, b: Box): boolean => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
const words = (p: Plot): Box[] => [{ x0: 0.62, x1: 1, y0: 0, y1: 0.12 }, ...p.marks.map((x) => ({ x0: x - 0.02, x1: x + 0.02, y0: p.cut - 0.025, y1: p.cut + 0.025 }))];
function firstClear(p: Plot, x: number, y: number, lines: boolean): Spot | null {
  const taken = words(p);
  for (const [spot, dx, dy] of SPOTS) {
    const b = { x0: x + dx, x1: x + dx + W, y0: y + dy, y1: y + dy + H }, a = { x0: b.x0 - AIR, x1: b.x1 + AIR, y0: b.y0 - AIR, y1: b.y1 + AIR };
    if (b.x0 < 0 || b.x1 > 1 || b.y0 < 0 || b.y1 > 1 || (lines && a.y0 < p.cut && a.y1 > p.cut)) continue;
    if (taken.some((t) => meets(a, t)) || p.curves.some((c) => c.some((q) => q.x > a.x0 && q.x < a.x1 && q.y > a.y0 && q.y < a.y1))) continue;
    return spot;
  }
  return null;
}
/** (the second look lets the name stand over the thin line at 250, which its halo breaks; never over a curve or a word) */
export const nameSpot = (p: Plot, x: number, y: number): Spot | null => firstClear(p, x, y, true) ?? firstClear(p, x, y, false);
