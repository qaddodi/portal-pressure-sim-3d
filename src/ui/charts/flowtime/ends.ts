// Lines over time on screen, look A (docs/decisions.md, 22 Dec 2026): no panel, gridlines, y numbers or key; each line's reading stands large at its own end, its name under it.
import { wrapWords } from '../dot-labels.ts';
import type { Shape } from '../scene.ts';
import type { Rgba } from '../colour.ts';
import { cw, lineValue, type FlowSeries, type LineRow } from './model.ts';
import { clamp } from '../../../shared/num.ts';

/** The column at the right of the plot: the reading's size, the column's width and each line's name and unit, wrapped. Read from the whole series, so it never moves while the values roll. */
export interface EndCol { big: number; w: number; names: string[][] }
export function endColumn(ser: FlowSeries, LINES: readonly LineRow[], w: number, h: number, f: number, foot: number): EndCol {
  const at = (big: number, room: number): EndCol => {
    const nums = LINES.map(([slot, , key, , , , d]) => Math.max(...ser[slot].map((v) => cw(numberOf(key, v, d), big, true))));
    const names = LINES.map(([, , , , name, unit], j) => wrapWords(`${name}, ${unit}`, f, 700, Math.max(room * w, nums[j]!)));
    return { big, names, w: Math.ceil(Math.max(...nums, ...names.flat().map((s) => cw(s, f, true)))) };
  };
  const big = Math.round(clamp(0.17 * h, 1.6 * f, 2.4 * f));
  const fits = (c: EndCol) => blockHeights(c, f).reduce((a, b) => a + b, 0.7 * f) <= foot - 1;
  // (long names on a short plot: a wider column first, so they take fewer lines, then the smaller reading; the two blocks always fit the card)
  return [at(big, 0.36), at(big, 0.48), at(Math.round(1.6 * f), 0.48)].find(fits) ?? at(Math.round(1.6 * f), 0.55);
}
const blockHeights = (c: EndCol, f: number): number[] => c.names.map((n) => 0.78 * c.big + 0.35 * f + n.length * 1.25 * f);
/** A reading without its unit (the unit stands in the name under it); a varix under the model's floor stays the word "None". */
export const numberOf = (key: string, v: number, d: number): string => lineValue(key, v, d, '').trim();

/** Where the two blocks stand: each beside its own line's head, pushed apart where they would meet, inside [top, foot]. `upper` is the line that ends higher, fixed for the whole glide. */
export function endPlaces(ys: readonly number[], heights: readonly number[], upper: 0 | 1, top: number, foot: number, gap: number): [number, number] {
  const lower = (1 - upper) as 0 | 1, at: [number, number] = [ys[0]! - heights[0]! / 2, ys[1]! - heights[1]! / 2];
  const over = at[upper] + heights[upper]! + gap - at[lower];
  if (over > 0) { at[upper] -= over / 2; at[lower] += over / 2; }
  at[upper] = clamp(at[upper], top, foot - heights[lower]! - gap - heights[upper]!);
  at[lower] = clamp(at[lower], at[upper] + heights[upper]! + gap, foot - heights[lower]!);
  return at;
}

export interface EndHead { y: number; v: number; color: Rgba }
/** The two readings and their names, in their lines' colours. */
export function endShapes(col: EndCol, LINES: readonly LineRow[], heads: readonly EndHead[], upper: 0 | 1, x: number, top: number, foot: number, f: number): Shape[] {
  const lh = 1.25 * f, tall = blockHeights(col, f);
  const at = endPlaces(heads.map((h) => h.y), tall, upper, top, foot, 0.7 * f);
  return LINES.flatMap(([, , key, , , , d], i): Shape[] => {
    const base = at[i]! + 0.78 * col.big, color = heads[i]!.color;
    return [
      { k: 'text', x, y: base, s: numberOf(key, heads[i]!.v, d), size: col.big, weight: 600, color, anchor: 'start' },
      ...col.names[i]!.map((s, j): Shape => ({ k: 'text', x, y: base + 0.2 * f + (j + 1) * lh, s, size: f, weight: 600, color, anchor: 'start' })),
    ];
  });
}
