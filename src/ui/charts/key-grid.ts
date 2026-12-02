// The numbered key under a chart whose dots carry numbers ("1 TIPS, 8 mm"), laid on a grid of measured columns, filled down then across: the most columns whose
// measured widths fit the chart's width. Every number is right-aligned in one number column and every name starts at one edge, so the key reads as a table and
// never as words flowed to a guessed width (the treatment card's ragged three rows, 2 Dec; tests/key-grid.test.ts).
import { measure } from './measure.ts';

export interface KeyIn { n: string; name: string }
export interface KeyAt<T extends KeyIn> { it: T; x: number; row: number; numW: number; nameX: number }
export interface KeyGrid<T extends KeyIn> { items: KeyAt<T>[]; rows: number; cols: number }

/** The grid for `items` in a chart `w` px wide, type `f` px (numbers at 700, names at 500). */
export function keyGrid<T extends KeyIn>(items: readonly T[], w: number, f: number, most = 4): KeyGrid<T> {
  if (!items.length) return { items: [], rows: 0, cols: 0 };
  const numW = Math.max(...items.map((i) => measure(i.n, f, 700))), nameX = numW + 0.45 * f, gap = 1.6 * f;
  let cols = Math.min(most, items.length), widths: number[] = [];
  for (; cols >= 1; cols--) {
    const per = Math.ceil(items.length / cols);
    widths = Array.from({ length: cols }, (_, c) => nameX + Math.max(0, ...items.slice(c * per, (c + 1) * per).map((i) => measure(i.name, f, 500))));
    if (cols === 1 || widths.reduce((a, b) => a + b, 0) + gap * (cols - 1) <= w) break;
  }
  // (the columns the rows really fill: five names in four columns are three columns of two)
  const per = Math.ceil(items.length / cols);
  cols = Math.ceil(items.length / per); widths = widths.slice(0, cols);
  const left = widths.map((_, c) => widths.slice(0, c).reduce((a, b) => a + b + gap, 0));
  return { items: items.map((it, i) => ({ it, x: left[Math.floor(i / per)]!, row: i % per, numW, nameX })), rows: per, cols };
}
