// A line of HVPG numbers under the course always has the name HVPG beside it: where the HVPG alternates over both lines of the readings rows, the second line named nothing and its numbers
// stood loose under the chart (notes review 17 Dec 2026, Preventing the next variceal bleed Fig. 11).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { traceFrame } from '../src/ui/charts/trace/frame.ts';
import { ctxOf } from './charts-helpers.ts';
import type { TextShape } from '../src/ui/charts/scene.ts';
import type { TalkPoint } from '../src/ui/charts/trace/model.ts';

const mk = (hv: number[]): TalkPoint[] => hv.map((h, i) => ({
  tick: `Step ${i + 1}`, when: `Day ${i}`, day: `Day ${i}`, n: i + 1, title: `Step ${i + 1}`, params: {}, fp: { pv: h + 6, whvp: h + 4.6, fhvp: 5, hvpg: h },
}) as unknown as TalkPoint);

test('every line of HVPG numbers under the course is named HVPG, at every width', () => {
  let alternating = 0;
  for (const hv of [[20, 19, 18, 17, 16, 15], [17, 18, 16, 13, 13, 14, 12, 11], [14, 13, 12, 11, 10, 9, 8, 7]]) for (let w = 240; w <= 600; w += 20) {
    const f = traceFrame({ pts: mk(hv), bands: [], gap: 'clot' }, ctxOf('light', w, 'desktop'));
    const texts = f.shapes.filter((s): s is TextShape => s.k === 'text');
    const vals = new Set(hv.flatMap((h) => [String(h), h.toFixed(1)]));
    // (the readings rows are under the time row, "Day 0"…)
    const under = Math.max(...texts.filter((t) => /^Day \d/.test(t.s)).map((t) => t.y));
    const lines = new Set(texts.filter((t) => vals.has(t.s) && t.y > under).map((t) => Math.round(t.y)));
    const names = texts.filter((t) => t.s === 'HVPG' && t.x > w * 0.6).map((t) => Math.round(t.y));
    if (lines.size > 1) alternating++;
    for (const y of lines) assert.ok(names.some((n) => Math.abs(n - y) < 2), `width ${w}, ${hv.length} states: the HVPG numbers on the line at ${y} have a name beside them`);
  }
  assert.ok(alternating > 0, 'the sweep reaches a chart whose HVPG alternates over two lines');
});
