// The Chart says the moment's HVPG once (Mohammad, 4 Dec 2026: "no redundant headers and wasted space", "ALL CARDS get this"; bug hunt W6; docs/approved/chart-home.md): with no crosshair
// the lanes read the header's own moment and the hero prints the HVPG, so the HVPG lane's title row names it without a number; with the crosshair on a moment, the lane reads that moment's.
// Every baked course, node only, the frame the card draws, at a phone, an iPad and a Mac width.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { patients, chartIn } from './chart-core-walk.ts';
import { bigFrame, type BigIn } from '../src/ui/bigtime/frame.ts';
import { PRESETS } from '../src/ui/bigtime/presets.ts';
import type { TextShape } from '../src/ui/charts/scene.ts';
import { ctxOf } from './charts-helpers.ts';

const ALL = PRESETS.find((p) => p.id === 'all')!;
const hvNumbers = (i: BigIn, w: number, dev: string) =>
  (bigFrame(i, ctxOf('light', w, dev as never)).frame.shapes.filter((s) => s.k === 'text') as TextShape[]).filter((t) => /^HVPG [\d−-]/.test(t.s));

test('no crosshair: no HVPG number in the lanes; the crosshair on a moment reads it', async () => {
  let n = 0, read = 0;
  for (const p of await patients()) {
    const i = chartIn(p, ALL, null);
    if (i.stentDay != null || i.stentAt != null) continue;
    for (const [w, dev] of [[402, 'phone-portrait'], [820, 'tablet-portrait'], [1100, 'desktop']] as const) {
      assert.deepEqual(hvNumbers(i, w, dev).map((t) => t.s), [], `${p.id} at ${w}: the lane repeats the hero's HVPG`);
      n++;
      const mid = (i.win[0] + i.win[1]) / 2;
      if (hvNumbers({ ...i, cursor: mid }, w, dev).length) read++;
    }
  }
  assert.ok(n >= 6, `${n} frames`);
  assert.ok(read >= 1, 'the crosshair still reads the HVPG in its lane');
});
