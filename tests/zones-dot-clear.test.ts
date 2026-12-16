// The zones chart's patient dot never covers a word, and no two words of it touch (design lead, 16 Dec 2026, "fix every step and zone chart in notes": the dot of a 5 kPa patient with
// platelets past the axis stood on the "PLT" name, Stiffness 1). The dot of a reading past the axes stands on the plot's edge, where the axis names are, so the rule is swept over
// the whole plane, every width a card or a printed page draws it at, every context line.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ZONES, zonesFrame, clearOfDot, wordBox, plotHeight, DOT_R } from '../src/ui/charts/criteria/zones.ts';
import { ctxOf } from './charts-helpers.ts';
import type { TextShape } from '../src/ui/charts/scene.ts';

const fig = ZONES['first-visit']!;
const near = (b: { x0: number; x1: number; y0: number; y1: number }, d: { cx: number; cy: number }, r: number): boolean => {
  const nx = Math.max(b.x0, Math.min(d.cx, b.x1)), ny = Math.max(b.y0, Math.min(d.cy, b.y1));
  return (nx - d.cx) ** 2 + (ny - d.cy) ** 2 < r * r;
};

test('a word the dot would cover steps aside, beside the dot, inside the plot; a clear word stays', () => {
  const t = (x: number, anchor: 'start' | 'end' | 'middle'): TextShape => ({ k: 'text', x, y: 20, s: 'PLT', size: 12, color: [0, 0, 0, 1], anchor });
  const dot = { x: 8, y: 10 };
  const [moved, kept] = clearOfDot([t(8, 'start'), t(100, 'start')], dot, 400, 150);
  assert.ok(wordBox(moved!).x0 >= dot.x + DOT_R, 'right of the dot');
  assert.equal(kept!.x, 100);
  const [atRight] = clearOfDot([t(392, 'end')], { x: 392, y: 12 }, 400, 150);
  assert.ok(wordBox(atRight!).x1 <= 392 - DOT_R, 'a word at the right edge goes left of the dot');
});

for (const W of [300, 330, 375, 420, 440, 480]) {
  test(`zones chart ${W} px: over the whole plane no dot covers a word and no two words overlap`, () => {
    const ph = plotHeight(W), bad: string[] = [];
    for (const ctx of [null, 'congested', 'vascular'])
      for (const lsm of [0, 5, 5.6, 10, 15, 18, 20, 25, 30, 35, 36, 60]) for (const plt of [0, 20, 66, 100, 150, 155, 200, 250, 300, 400]) {
        const f = zonesFrame(fig, ctxOf('light', W), 'z', { lsm, plt }, ctx);
        const dot = f.shapes.find((s) => s.k === 'circle');
        const words = f.shapes.filter((s): s is TextShape => s.k === 'text');
        const boxes = words.map(wordBox);
        boxes.forEach((b, i) => {
          if (dot && dot.k === 'circle' && near(b, dot, dot.r)) bad.push(`${ctx} ${lsm}/${plt}: dot on "${words[i]!.s}"`);
          if (b.x0 < 0 || b.x1 > W) bad.push(`${ctx} ${lsm}/${plt}: "${words[i]!.s}" leaves the plot`);
          for (let j = i + 1; j < boxes.length; j++) { const o = boxes[j]!; if (b.x0 < o.x1 && o.x0 < b.x1 && b.y0 < o.y1 && o.y0 < b.y1) bad.push(`${ctx} ${lsm}/${plt}: "${words[i]!.s}" on "${words[j]!.s}"`); }
        });
        assert.ok(f.h === ph);
      }
    assert.deepEqual([...new Set(bad)].slice(0, 8), []);
  });
}
