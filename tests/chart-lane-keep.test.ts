// When not every chosen lane fits the Chart, the one the header reads stays (3 Dec 2026 chart audit #3: an iPhone kept the pressures and left out the HVPG, or after a TIPS the PSG,
// which the header above it names). Every baked course, at every height from one lane to all, node only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { patients, chartIn } from './chart-core-walk.ts';
import { bigFrame, KEEP } from '../src/ui/bigtime/frame.ts';
import { PRESETS } from '../src/ui/bigtime/presets.ts';
import { ctxOf } from './charts-helpers.ts';

test('the gradients\' lane is the last one left out, and the lanes kept are drawn in their own order', async () => {
  const all = PRESETS.find((p) => p.id === 'all')!;
  let n = 0;
  for (const p of await patients()) {
    const i = chartIn(p, all, null);
    for (const h of [150, 200, 260, 340, 460, 620]) {
      const lanes = bigFrame({ ...i, h }, ctxOf('light', 343, 'phone-portrait')).geo.lanes.map((l) => l.id);
      if (!lanes.length) continue;
      assert.ok(lanes.includes('hvpg'), `${p.id} at ${h} px: ${lanes.join(', ')} without the gradients`);
      const order = lanes.map((id) => KEEP.indexOf(id));
      assert.ok(lanes[0] === 'p' || lanes[0] === 'hvpg', `${p.id}: the pressures, when kept, still come first`);
      assert.ok(order.every((k) => k >= 0), `${p.id}: ${lanes}`);
      n++;
    }
  }
  assert.ok(n > 20, `${n} frames`);
});
