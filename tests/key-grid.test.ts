// A numbered key is a grid of measured columns (key-grid.ts), never words flowed to a guessed width: every number right-aligned in one column, every name starting at one edge,
// columns that never overlap and fit the chart's width whenever one column per name list can (the treatment card's ragged three rows, 2 Dec).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { keyGrid } from '../src/ui/charts/key-grid.ts';
import { measure } from '../src/ui/charts/measure.ts';

const NAMES = ['No treatment', 'TIPS, 10 mm', 'Mesocaval', 'TIPS, 8 mm', 'Portocaval', 'Carvedilol', 'Propranolol', 'Embolization', 'Distal splenorenal shunt (DSRS)', 'Meso-Rex', 'Recanalize'];
test('every column lines its numbers up at one right edge and its names at one left edge, and the columns fit and never overlap', () => {
  for (const w of [280, 350, 420, 532, 790]) for (const f of [12, 13.6, 17.9]) for (const n of [2, 5, 9, 11]) {
    const items = NAMES.slice(0, n).map((name, i) => ({ n: String(i + 1), name }));
    const g = keyGrid(items, w, f);
    const cols = [...new Set(g.items.map((a) => a.x))].sort((a, b) => a - b);
    assert.equal(cols.length, g.cols, `${w}/${f}/${n}`);
    for (let c = 0; c < cols.length; c++) {
      const mine = g.items.filter((a) => a.x === cols[c]);
      const right = Math.max(...mine.map((a) => a.x + a.nameX + measure(a.it.name, f, 500)));
      if (c + 1 < cols.length) assert.ok(right <= cols[c + 1]! - 1.6 * f + 0.01, `${w}/${f}/${n}: column ${c} runs into the next`);
      mine.forEach((a, r) => assert.equal(a.row, r, 'filled down, then across'));
    }
    const widest = Math.max(...g.items.map((a) => a.x + a.nameX + measure(a.it.name, f, 500)));
    if (g.cols > 1) assert.ok(widest <= w + 0.01, `${w}/${f}/${n}: ${widest} past ${w}`);
    assert.ok(g.items.every((a) => a.numW >= measure(a.it.n, f, 700) - 0.01));
  }
});
