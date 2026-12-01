// The TIPS figure's chart (Tests > IR > TIPS, the vessel card's figure): no word stands on a line of the chart, and nothing is drawn past the box's right edge (owner's screenshot, 1 Dec 2026: "PPG 8.5"
// ran through the 6 mmHg rule and its dashed guide; the veins' last slice reached past the box). One check for every look, width and lens, over a spread of stents.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tipsFigureFrame, newKeep } from '../src/ui/tests/ir/tips-figure.ts';
import { stentState } from '../src/ui/charts/stent/model.ts';
import { ctxOf, eachLook } from './charts-helpers.ts';
import type { PathShape, RectShape, TextShape } from '../src/ui/charts/scene.ts';

const base = { ppg: 8.5, ivc: 3.7, tipsFlow: 1.4, tipsDp: 7.4, tipsG0: 126, tipsG1: 188, tipsG2: 150, tipsTract: 1.1, tipsWall: 0.9, tipsEnds: 1, tipsJet: 2.6, tipsLumen: 8, tipsVel: 301, tipsD: 8, tipsLen: 8, tipsWaistLen: 3, tipsTrans: 1, tipsRed: 0, tipsStn: 0, tipsStnSite: 'distal' };
const CASES = [base, { ...base, ppg: 11.8, tipsDp: 5.6 }, { ...base, ppg: 4, tipsDp: 3, ivc: 6 }, { ...base, ppg: 14, tipsDp: 9, ivc: 2 }, { ...base, ppg: 8.5, tipsRed: 0.3, tipsWaistLen: 3 }, { ...base, tipsD: 10, ppg: 6 }];

/** Does the segment (a, b) pass through the box? (Liang–Barsky) */
function hits(ax: number, ay: number, bx: number, by: number, x0: number, y0: number, x1: number, y1: number): boolean {
  let t0 = 0, t1 = 1;
  const dx = bx - ax, dy = by - ay;
  for (const [p, q] of [[-dx, ax - x0], [dx, x1 - ax], [-dy, ay - y0], [dy, y1 - ay]] as const) {
    if (p === 0) { if (q < 0) return false; continue; }
    const r = q / p;
    if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; }
  }
  return true;
}

test('the PPG word stands clear of every rule, guide and the trace; nothing is drawn past the right edge', () => {
  let seen = 0;
  eachLook((look) => {
    for (const w of [300, 330, 460, 544, 640]) {
      for (const [i, fp] of CASES.entries()) {
        const st = stentState(fp, 'TIPS', null), keep = newKeep();
        const f = tipsFigureFrame(st, ctxOf(look, w), { lens: 'pressure', labels: true, chart: true, keep });
        const ppg = f.shapes.find((s): s is TextShape => s.k === 'text' && /^PPG /.test(s.s) && (s.alpha ?? 1) > 0.5);
        assert.ok(ppg, `${look} ${w} #${i}: the PPG word`);
        const bx0 = ppg.x - 1, bx1 = ppg.x + ppg.s.length * 6.6, by0 = ppg.y - 6, by1 = ppg.y + 6;
        for (const s of f.shapes) {
          if (s.k !== 'path' || !s.pen || (s.pen.color[3] ?? 1) < 0.05) continue;
          const pts = (s as PathShape).pts;
          for (let q = 0; q + 3 < pts.length; q += 2) {
            if (Math.min(pts[q + 1]!, pts[q + 3]!) < f.h * 0.45) continue;
            assert.ok(!hits(pts[q]!, pts[q + 1]!, pts[q + 2]!, pts[q + 3]!, bx0, by0, bx1, by1), `${look} ${w} #${i}: "${ppg.s}" at ${ppg.x.toFixed(0)},${ppg.y.toFixed(0)} is crossed by a line`);
          }
        }
        for (const s of f.shapes) if (s.k === 'rect') assert.ok((s as RectShape).x + (s as RectShape).w <= f.w + 1e-6, `${look} ${w} #${i}: a rect reaches past the right edge`);
        seen++;
      }
    }
  });
  assert.ok(seen > 100);
});
