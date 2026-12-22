// A one-line curve on screen, look A (docs/decisions.md, 22 Dec 2026): the case's reading stands large beside its point,
// its name and where it is read under it, in place of the key row and the header.
import { measure } from '../measure.ts';
import { clamp } from '../../../shared/num.ts';
import * as P from './curve-pure.generated.js';

type Box = [number, number, number, number];
export interface SoloBlock { big: number; x: number; value: number; subs: { s: string; y: number }[]; box: Box }
/** Where the block stands for a point (px, py) in the plot [L, T, R, B]: below and right of the point where that is clear, else the clear spot nearest it.
 *  `name` and `where` share a line when one side of the point holds them, else they take two. */
export function soloBlock(value: string, name: string, where: string, at: readonly [number, number],
  plot: readonly [number, number, number, number], f: number, ob: Record<string, unknown>): SoloBlock {
  const [px, py] = at, [L, T, R, B] = plot, big = Math.round(clamp(0.2 * (B - T), 1.6 * f, 2.6 * f)), gap = 0.9 * f;
  const wide = (s: string) => measure(s, f, 700), one = `${name} ${where}`, lines = wide(one) <= Math.max(px - L, R - px) - gap - 4 ? [one] : [name, where];
  const w = Math.max(measure(value, big, 700), ...lines.map(wide)), up = 0.78 * big, lh = 1.25 * f, down = 0.3 * f + lines.length * lh;
  const spot = (x0: number, top: number, away: number) => {
    const x = clamp(x0, L + 2, Math.max(L + 2, R - w - 2)), box: Box = [x - 2, top - 2, x + w + 2, top + up + down + 2];
    const out = box[1] < T - f || box[3] > B - 2;
    const hits = P.boxScore(box, ob) as number;
    // (on another word or a dot is never worth being near: a line may run under it, its halo keeps it read)
    const onWord = (ob.boxes as number[][]).some((q) => box[0] < q[2]! && q[0]! < box[2] && box[1] < q[3]! && q[1]! < box[3]);
    return { x, top, box, cost: (out ? 1000 : 0) + (onWord ? 500 : 0) + hits * 10 + away };
  };
  const beside = [spot(px + gap, py + gap, 0), spot(px - gap - w, py - gap - up - down, 1), spot(px + gap, py - gap - up - down, 2), spot(px - gap - w, py + gap, 3)];
  const roam = [];
  for (let y = T; y <= B - up - down - 2; y += 0.6 * f) for (let x = L + 4; x + w <= R - 2; x += f) roam.push(spot(x, y, 4 + Math.hypot(x + w / 2 - px, y + up - py) / f));
  const best = [...beside, ...roam].reduce((a, q) => (q.cost < a.cost ? q : a));
  return { big, x: best.x, value: best.top + up, subs: lines.map((s, i) => ({ s, y: best.top + up + 0.2 * f + (i + 1) * lh })), box: best.box };
}
