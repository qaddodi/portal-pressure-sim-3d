import { test } from 'node:test';
import assert from 'node:assert/strict';
import { courseFrame } from '../src/ui/charts/curve/course-frame.ts';
import { COURSE_TOOL, courseSeriesSpecimen } from '../src/ui/charts/curve/specimens.ts';
import { cutsOf } from '../src/ui/charts/curve/curve-pure.generated.js';
import { TILE } from '../src/ui/deck/from2d/table-marks.js';
import { ctxOf } from './charts-helpers.ts';
import type { RectShape } from '../src/ui/charts/scene.ts';

// 3 Dec 2026: the ascites-after-LVP chart was one red wash. The course frame passed `deep: null` for every band, and the look table's
// `{ deep: true }` row counts null as present, so every band took the last band's strong red. Each band keeps its own rating's colour.
test('every course reading: only the deep band is painted the strong red, each rating keeps its own colour', () => {
  for (const reading of Object.keys(TILE)) {
    if (!(cutsOf(reading) as unknown[]).length) continue;
    for (const w of [440, 900]) {
      const tool = { ...COURSE_TOOL, reading };
      const { frame, G } = courseFrame({ tool, ser: courseSeriesSpecimen() }, ctxOf('dark', w));
      const rects = frame.shapes.filter((s) => s.k === 'rect').slice(1) as RectShape[];
      assert.equal(rects.length, G.zones.length, reading);
      const fills = rects.map((r) => (r.fill as readonly number[]).join());
      const rates = new Set(G.zones.map((z: { rate: string }) => z.rate));
      if (rates.size > 1) assert.ok(new Set(fills).size > 1, `${reading} @${w}: every band painted the same`);
      G.zones.forEach((z: { deep: boolean; rate: string }, i: number) => {
        if (!z.deep) assert.ok((rects[i]!.fill as readonly number[])[3]! < 0.24, `${reading} band ${i} painted deep`);
      });
    }
  }
});
