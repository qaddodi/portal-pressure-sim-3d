// Cell size (Mohammad 30 Nov, "A 0.8x"): the healthy cells are smaller than the first build, the cirrhotic ones smaller still, and both layouts fit the id map.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildLobule } from '../src/scene/lobule/geometry.ts';
import { cellDataSteps, MAX_SEEDS, CELL_SCALE } from '../src/scene/lobule/hepatocytes.ts';
import type { CellData } from '../src/scene/lobule/hepatocytes.ts';

test('smaller cells: both layouts within the id map, cirrhotic cells smaller than healthy', () => {
  const box: { data?: CellData } = {}, it = cellDataSteps(buildLobule(), box);
  while (!it.next().done);
  const d = box.data!, med = (a: number[]) => a.sort((x, y) => x - y)[a.length >> 1]!;
  const h = d.healthy.seeds.filter((s) => s.area > 0), c = d.cirrhosis.seeds.filter((s) => s.area > 0);
  assert.ok(CELL_SCALE.healthy < 1 && CELL_SCALE.cirrhosis <= 1);
  assert.ok(d.healthy.seeds.length <= MAX_SEEDS && d.cirrhosis.seeds.length <= MAX_SEEDS, `${d.healthy.seeds.length} ${d.cirrhosis.seeds.length}`);
  assert.ok(h.length > 380, `healthy cells ${h.length}`);
  assert.ok(d.cirrhosis.seeds.length < MAX_SEEDS, 'cirrhosis seeding must not hit the cap (it would leave holes)');
  assert.ok(med(c.map((s) => s.area)) < med(h.map((s) => s.area)), 'cirrhotic cells smaller than healthy');
  console.log('healthy', h.length, 'cirrhosis', c.length, 'median areas', med(h.map((s) => s.area)), med(c.map((s) => s.area)));
});
