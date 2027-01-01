// Where "This graft" is printed beside its point on the How much liver chart: the first place clear of both curves, the line at 250, the lines down to the axis
// and the other words; null where none is (the row under the chart, in the same colour, names it then). In shares of the plot, sized on the narrowest phone.
export type Spot = 'right-over' | 'over' | 'over-2' | 'over-3' | 'over-4' | 'under' | 'left-under' | 'right-under' | 'left-over';
interface Box { x0: number; x1: number; y0: number; y1: number }
export interface Plot {
  /** the curves as points, (0, 0) the plot's top left */
  curves: readonly (readonly { x: number; y: number }[])[];
  cut: number;
  /** where each curve comes down to the cut: a line from there to the axis, its volume beside it */
  drops: readonly number[];
  none: number; sal: number;
}
const W = 0.2, H = 0.075, GX = 0.04, GY = 0.055, AIR = 0.008;
const SPOTS: readonly [Spot, number, number][] = [
  ['right-over', GX, -0.03 - H], ['over', -W / 2, -GY - H],
  ['over-2', -W / 2, -0.095 - H],
  ['over-3', -W / 2, -0.14 - H], ['over-4', -W / 2, -0.18 - H], ['under', -W / 2, GY], ['left-under', -GX - W, 0.03], ['right-under', GX, 0.03], ['left-over', -GX - W, -0.03 - H],
];
export const SPOT_IDS = SPOTS.map((s) => s[0]);
const meets = (a: Box, b: Box): boolean => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
/** The name of the upper curve, over its right end. */
const noneBox = (p: Plot): Box => ({ x0: 0.72, x1: 1, y0: p.none - 0.1, y1: p.none - 0.01 });
const words = (p: Plot, lines: boolean): Box[] => [
  { x0: 0.66, x1: 1, y0: 0, y1: 0.14 }, { x0: 0.55, x1: 1, y0: p.sal + 0.02, y1: p.sal + 0.12 },
  ...p.drops.flatMap((x) => [...(lines ? [{ x0: x, x1: x, y0: p.cut, y1: 1 }] : []), { x0: x, x1: x + 0.21, y0: 0.905, y1: 1 }]),
];
/** Whether the point stands on the upper curve's name: the name moves to the curve's other end. */
export const coversName = (p: Plot, x: number, y: number): boolean => meets({ x0: x - 0.04, x1: x + 0.04, y0: y - 0.06, y1: y + 0.06 }, noneBox(p));
const LEFT_NAME: Box = { x0: 0.14, x1: 0.44, y0: 0.14, y1: 0.24 };
function firstClear(p: Plot, x: number, y: number, lines: boolean): Spot | null {
  const taken = [...words(p, lines), coversName(p, x, y) ? LEFT_NAME : noneBox(p)];
  for (const [spot, dx, dy] of SPOTS) {
    const b = { x0: x + dx, x1: x + dx + W, y0: y + dy, y1: y + dy + H }, a = { x0: b.x0 - AIR, x1: b.x1 + AIR, y0: b.y0 - AIR, y1: b.y1 + AIR };
    if (b.x0 < 0 || b.x1 > 1 || b.y0 < 0 || b.y1 > 1 || (lines && a.y0 < p.cut && a.y1 > p.cut)) continue;
    if (taken.some((t) => meets(a, t)) || p.curves.some((c) => c.some((q) => q.x > a.x0 && q.x < a.x1 && q.y > a.y0 && q.y < a.y1))) continue;
    return spot;
  }
  return null;
}
/** (the second look lets the name stand over a thin straight line, which its halo breaks; never over a curve or a word) */
export const nameSpot = (p: Plot, x: number, y: number): Spot | null => firstClear(p, x, y, true) ?? firstClear(p, x, y, false);
