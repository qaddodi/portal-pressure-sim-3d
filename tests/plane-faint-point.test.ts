// A faint comparison point on the plane (Treatment 16, his "do all 5" on 9 Dec): the slide's own point stays in full ink with its ring and way; the comparison is a quiet dot and name with no ring, no way and no lead.
import test from 'node:test';
import assert from 'node:assert/strict';
import { planeRows, pointsOfRows, fillRows } from '../src/ui/charts/plane/data.ts';
import { planeFrame } from '../src/ui/charts/plane/frame.ts';
import { PLANES } from '../src/ui/charts/plane/model.ts';
import { ctxOf, eachLook, judge } from './charts-helpers.ts';

test('a row marked faint reaches the point list; an ordinary row does not carry the flag', () => {
  const rows = planeRows([{ id: 'carv', from: 'target', name: 'Carvedilol' }, { id: 'prop', from: 'target', name: 'Propranolol', faint: true }]);
  const f = (v: number) => ({ pvFlow: v, ppg: v * 20 });
  const pts = pointsOfRows(fillRows(rows, (id) => (id === 'target' ? f(0.9) : id === 'carv' ? f(0.6) : f(0.7))));
  assert.equal(pts.length, 2);
  assert.equal(pts[0]!.faint, undefined);
  assert.equal(pts[1]!.faint, true);
});

test('the frame draws a faint point without its ring, its way or a lead, and fainter than the slide\'s own, in every look and width', () => {
  eachLook((look) => {
    for (const w of [300, 330, 430]) {
      const c = ctxOf(look, w, 'desktop');
      const own = { f: { pvFlow: 0.55, ppg: 8 }, from: { pvFlow: 0.85, ppg: 13.5 }, name: 'Carvedilol' };
      const alone = planeFrame({ plane: PLANES['flow-ppg']!, points: [own] }, c).frame.shapes;
      const both = planeFrame({ plane: PLANES['flow-ppg']!, points: [own, { f: { pvFlow: 0.7, ppg: 10 }, from: { pvFlow: 0.85, ppg: 13.5 }, name: 'Propranolol', faint: true }] }, c);
      judge(both.frame, look, { onCard: false });
      const sh = both.frame.shapes, circles = (a: typeof sh) => a.filter((x) => x.k === 'circle');
      assert.equal(circles(sh).length - circles(alone).length, 1, `${look} ${w}: the faint point adds one dot and no ring`);
      assert.ok(sh.some((x) => x.k === 'text' && x.s.startsWith('Propr')), `${look} ${w}: the faint point keeps its name`);
      const quiet = (a: typeof sh) => circles(a).filter((x) => { const f = (x as { fill?: readonly number[] }).fill; return !!f && f[3]! > 0 && f[3]! < 0.5; }).length;
      assert.equal(quiet(sh) - quiet(alone), 1, `${look} ${w}: the comparison dot is drawn quieter than ink`);
    }
  });
});
