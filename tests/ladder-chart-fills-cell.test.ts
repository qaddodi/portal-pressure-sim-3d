// Sites 11 (capture, Mac): each of the six cards had a band of blank under its chart. The cell holds the chart a box `--lad-h` tall (the instrument's formula: min(max(62 % of the width, 28 pzh), 40 pzh) less 1.6 em),
// but the chart was drawn at its own height (at most 270 px less 1.6 em, whatever the box), about a fifth shorter at a Mac width. The cell now tells the chart its box, and the chart is drawn that tall.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { heightFor } from '../src/ui/charts/profile/model.ts';
import { layoutHeight } from '../src/ui/charts/profile/model.ts';

test('a chart in a ladder cell is drawn as tall as the box the cell holds for it, not at its own shorter height', () => {
  for (const [w, f, pzh] of [[431, 13, 9], [505, 14, 10.55], [545, 15, 11.39], [562, 16, 13.3]] as const) {
    const box = layoutHeight(w, f, 'wide', false, pzh)!;
    assert.equal(heightFor(w, f, [], box), box, `${w} px wide: asked ${box}`);
  }
  // (the cause: with no box asked, the chart stood at its own height, under the cell's box at the wide windows)
  assert.ok(heightFor(562, 16, []) < layoutHeight(562, 16, 'wide', false, 13.3)!, 'the natural height is shorter than the box');
});
