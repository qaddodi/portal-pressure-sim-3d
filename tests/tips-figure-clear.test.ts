// The TIPS figure's chart (Tests > IR > TIPS, the vessel card's figure): no word stands on a line of the chart, and nothing is drawn past the box's right edge (owner's screenshot, 1 Dec 2026: "PPG 8.5"
// ran through the 6 mmHg rule and its dashed guide; the veins' last slice reached past the box). One check for every look, width and lens, over a spread of stents.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tipsFigureFrame, newKeep } from '../src/ui/tests/ir/tips-figure.ts';
import { stentState } from '../src/ui/charts/stent/model.ts';
import { ctxOf, eachLook } from './charts-helpers.ts';
import { measure } from '../src/ui/charts/measure.ts';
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

test('the PSG word and its target stand clear of every rule, guide and the trace; nothing is drawn past the right edge', () => {
  let seen = 0;
  eachLook((look) => {
    for (const w of [300, 330, 460, 544, 640]) {
      for (const [i, fp] of CASES.entries()) {
        const st = stentState(fp, 'TIPS', null), keep = newKeep();
        const f = tipsFigureFrame(st, ctxOf(look, w), { lens: 'pressure', labels: true, chart: true, keep });
        const ppg = f.shapes.find((s): s is TextShape => s.k === 'text' && s.s === 'PSG ' && (s.alpha ?? 1) > 0.5);
        assert.ok(ppg, `${look} ${w} #${i}: the PSG word`);
        // ("PSG ", its number and its target: UI review I-03, the bracket says the PSG as the pressure chart does)
        const tail = f.shapes[f.shapes.indexOf(ppg) + 1] as TextShape;
        assert.match(tail.s, /^\d+\.\d$/, 'the bracket reads the gradient only');
        const bx0 = ppg.x - 1, bx1 = tail.x + measure(tail.s, tail.size, tail.weight), by0 = ppg.y - 6, by1 = ppg.y + 6;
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

test('at every panel width from a phone to a wide Mac the figure stays inside its box, and a vein fades out at its outer end instead of stopping at the edge', () => {
  const fp = CASES[0]!;
  for (const look of ['black', 'light'] as const) {
    for (let w = 200; w <= 760; w += 8) {
      for (const card of [false, true]) {
        const st = stentState(fp, 'TIPS', null);
        const f = tipsFigureFrame(st, ctxOf(look, w), card ? { lens: 'velocity', labels: true, card: true } : { lens: 'pressure', labels: true, chart: true });
        const at = `${look} ${w}${card ? ' card' : ''}`;
        for (const s of f.shapes) {
          if (s.k === 'rect') { assert.ok(s.x >= -1e-6 && s.x + s.w <= f.w + 1e-6, `${at}: a rect leaves the box`); }
          else if (s.k === 'path') { for (let q = 0; q < s.pts.length; q += 2) assert.ok(s.pts[q]! >= -1e-6 && s.pts[q]! <= f.w + 1e-6, `${at}: a path leaves the box at x=${s.pts[q]}`); }
          else if (s.k === 'text' && (s.alpha ?? 1) > 0.05) {
            const wd = s.rot ? s.size : measure(s.s, s.size, s.weight), x0 = s.anchor === 'end' ? s.x - wd : s.anchor === 'middle' ? s.x - wd / 2 : s.x;
            assert.ok(x0 >= -1.5 && x0 + wd <= f.w + 1.5, `${at}: "${s.s}" leaves the box (${x0.toFixed(0)}..${(x0 + wd).toFixed(0)} of ${f.w})`);
          }
        }
        // the outermost slice of each vein is (nearly) nothing: the end fades, it is never cut
        const veins = f.shapes.filter((s): s is RectShape => s.k === 'rect' && !!s.fill && (s.x === 0 || Math.abs(s.x + s.w - f.w) < 1e-6) && s.h > 20 && s.y < 60);
        assert.ok(veins.length >= 2, `${at}: both veins' outer slices are there`);
        for (const v of veins) assert.ok(v.fill![3] < 0.1, `${at}: a vein ends at the box's edge at strength ${v.fill![3]}`);
      }
    }
  }
});

test('the velocity lens fills the chart box: the plot 18 px under the chart top (as it always was) down to 4 px above the foot, 168 px tall (174 wide), the title at 6', async () => {
  const { figLayout } = await import('../src/ui/tests/ir/copied/figure-parts.copied.js');
  for (const [w, h] of [[240, 168], [330, 168], [460, 168], [461, 174], [544, 174], [760, 174]] as const) {
    const L = figLayout(w, { labels: true, chart: true }) as Record<string, number>;
    assert.ok(Math.abs(L.plotTop! - L.cTop! - 18) < 1e-9, `${w}: plot top`);
    assert.ok(Math.abs(L.plotBot! - L.plotTop! - h) < 1e-9, `${w}: plot height`);
    assert.ok(Math.abs(L.titleY! - L.cTop! - 6) < 1e-9, `${w}: title`);
  }
});

// The velocity lens is the pressure ladder's twin (owner's V1, 1 Dec 2026): the same zones, bare gridlines, a unit up the left edge, the line in the stent's own velocity colours, a "Usual" and
// a "Peak" bracket. Across every case, look and width: its words stay inside the box and clear of each other, and the line wears more than one colour once the stent has a waist.
test('the velocity ladder: its brackets stand inside the card and apart, and the line wears the stent\'s velocity colours', () => {
  const CHART = (st: ReturnType<typeof stentState>, look: string, w: number) => tipsFigureFrame(st, ctxOf(look as never, w), { lens: 'velocity', labels: true, chart: true, keep: newKeep() });
  eachLook((look) => {
    for (const cs of CASES) for (const w of [240, 300, 330, 460, 600]) {
      const f = CHART(stentState(cs as never, 'TIPS', null), look, w);
      const words = (f.shapes.filter((s) => s.k === 'text') as TextShape[]).filter((t) => (t.alpha ?? 1) > 0.5 && (t.s === 'Usual ' || t.s === 'Peak '));
      assert.equal(words.length, 2, `${look} ${w}: both brackets`);
      for (const t of words) assert.ok(t.x >= 0 && t.x < f.w, `${look} ${w}: ${t.s} inside`);
      assert.ok(Math.abs(words[0]!.y - words[1]!.y) >= 12, `${look} ${w}: the two brackets stand on their own rows`);
    }
  });
  const f = CHART(stentState({ ...base, tipsRed: 0.4, tipsWaistLen: 3 } as never, 'TIPS', null), 'light', 330);
  const cols = new Set((f.shapes.filter((s) => s.k === 'path') as PathShape[]).filter((s) => s.pen && s.pen.w >= 3 && s.pen.color[3] > 0.5).map((s) => s.pen!.color.slice(0, 3).map((x) => Math.round(x * 50)).join()));
  assert.ok(cols.size > 1, 'a narrowed stent shows a change of colour along its line');
});
