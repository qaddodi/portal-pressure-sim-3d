import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CathShow } from '../src/scene/labels/cath-show.ts';

// Numbered result stack: the rows, the brace and the HVPG card (what is drawn) stand clear of both
// points the numbers mark, in a short room too (35 Ten years 7, untucked: "HVPG 10.1 mmHg" sat on the
// catheter balloon and the 1/2 markers). The 150 px box round the content may still cover a point.
const measure = (t: string, size: number, weight: number, track = 0): number => t.length * size * 0.56 * (weight >= 700 ? 1.05 : 1) + track * t.length;
const text = { f: '9.3', w: '19.4', h: '10.1', hv: 10.1 };
const PT = 8;
type P = readonly [number, number];
const CASES: ReadonlyArray<readonly [number, number, P, P]> = [
  [215, 400, [219, 260], [200, 290]],
  [260, 420, [300, 330], [250, 340]],
  [215, 385, [230, 270], [205, 300]],
  [230, 400, [150, 300], [180, 320]],
  [250, 420, [320, 330], [290, 350]],
];

test('a numbered stack draws nothing on the points it numbers', () => {
  let numbered = 0;
  for (const [y0, y1, tip, ahead] of CASES) {
    const band = { x0: 0, y0, x1: 440, y1 };
    const s = new CathShow();
    s.solve({ vp: { w: 440, h: 736 }, cath: 'result', measure, band, blockers: [{ x0: 0, y0: 8, x1: 440, y1: y0 }, { x0: 0, y0: y1, x1: 440, y1: 736 }], tip: [...tip], ahead: [...ahead], got: 2, text } as never);
    for (let t = 0; t < 2500; t += 16) s.step(16, false);
    const f = s.frame.sum!;
    if (!f.numbered) continue;
    numbered++;
    const drawn = [...f.geom.rows, f.geom.calc].map((r) => ({ x0: f.x + r.x, y0: f.y + r.y, x1: f.x + r.x + r.w, y1: f.y + r.y + r.h }));
    for (const p of [tip, ahead]) for (const r of drawn) {
      const on = p[0] > r.x0 - PT && p[0] < r.x1 + PT && p[1] > r.y0 - PT && p[1] < r.y1 + PT;
      assert.ok(!on, `band ${y0}-${y1}: a drawn row/card ${JSON.stringify(r)} stands on the point ${p}`);
    }
  }
  assert.ok(numbered >= 3, `the cases must exercise the numbered stack (${numbered})`);
});
