import { test } from 'node:test';
import assert from 'node:assert/strict';
import { courseFrame } from '../src/ui/charts/curve/course-frame.ts';
import { COURSE_TOOL, courseSeriesSpecimen } from '../src/ui/charts/curve/specimens.ts';
import { cutsOf } from '../src/ui/charts/curve/curve-pure.generated.js';
import { TILE } from '../src/ui/deck/from2d/table-marks.js';
import { ctxOf } from './charts-helpers.ts';
import { ASCITES } from '../src/decks/ag/ascites.copied.ts';
import { DECK } from '../src/decks/hp/data/landmark-trials.copied.ts';
import type { RectShape, TextShape } from '../src/ui/charts/scene.ts';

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

// Mock B (owner, 3 Dec 2026): the ascites grades are one neutral grey that deepens with the grade, named in the left margin, and the frame is still the card's width.
test('ascites course chart: neutral deepening bands, grades named in the margin, frame as wide as asked', () => {
  for (const w of [392, 440, 720]) {
    const { frame, G } = courseFrame({ tool: COURSE_TOOL, ser: courseSeriesSpecimen() }, ctxOf('dark', w, w > 600 ? 'desktop' : 'phone-portrait'));
    assert.equal(frame.w, w);
    const rects = frame.shapes.filter((s) => s.k === 'rect').slice(1) as RectShape[];
    const named = G.zones.map((z: { name: string }, i: number) => (z.name ? i : -1)).filter((i: number) => i >= 0);
    const alphas = named.map((i: number) => (rects[i]!.fill as readonly number[])[3]!);
    assert.deepEqual(alphas, [0, 0.045, 0.09]);
    for (const r of rects) { const f = r.fill as readonly number[]; assert.ok(Math.abs(f[0]! - f[1]!) < 0.1 && Math.abs(f[1]! - f[2]!) < 0.1, 'a band is not neutral'); }
    for (const n of ['Small', 'Moderate', 'Large']) {
      const t = frame.shapes.find((s) => s.k === 'text' && s.s === n) as TextShape;
      assert.ok(t && t.anchor !== 'end' && t.x >= 8 && t.x < (G.L + 0), `${n} not in the margin at ${w}`);
    }
  }
});

// 9 Dec 2026: Ascites after LVP (a course told `zones: false`) had its whole plot washed green. With no cut-offs the layout still hands over one band from 0 to the top of the
// scale, rated "ok", and the frame painted it. No cut-offs means no bands, for every reading, every width and every course in every deck: the plot is the panel and nothing else.
type CourseTool = Record<string, unknown>;
function courseTools(node: unknown, out: CourseTool[] = []): CourseTool[] {
  if (Array.isArray(node)) for (const v of node) courseTools(v, out);
  else if (node && typeof node === 'object') {
    const o = node as Record<string, unknown>;
    if (o.kind === 'course') out.push(o);
    for (const v of Object.values(o)) courseTools(v, out);
  }
  return out;
}
const bandsOf = (tool: CourseTool, w: number, device: 'desktop' | 'phone-portrait') => {
  const { frame, G } = courseFrame({ tool, ser: courseSeriesSpecimen(tool) }, ctxOf('dark', w, device));
  return { rects: frame.shapes.filter((s) => s.k === 'rect') as RectShape[], zones: G.zones.length as number };
};

test('a course with zones: false paints no band, whatever the reading or the width', () => {
  for (const reading of Object.keys(TILE)) {
    for (const [w, device] of [[392, 'phone-portrait'], [440, 'phone-portrait'], [515, 'desktop'], [900, 'desktop']] as const) {
      const { rects } = bandsOf({ ...COURSE_TOOL, reading, zones: false }, w, device);
      assert.equal(rects.length, 1, `${reading} @${w}: ${rects.length - 1} band(s) painted on a course with no zones`);
    }
  }
});

test('every course in every deck: a band is painted for each zone the course has, and none when it has zones: false', () => {
  const tools = [...courseTools(ASCITES), ...courseTools(DECK)];
  assert.ok(tools.length >= 2, 'no course found in the decks');
  assert.ok(tools.some((t) => t.zones === false), 'the Ascites after LVP course is gone from the ascites deck');
  for (const tool of tools) {
    for (const [w, device] of [[440, 'phone-portrait'], [515, 'desktop']] as const) {
      const { rects, zones } = bandsOf(tool, w, device);
      assert.equal(rects.length - 1, tool.zones === false ? 0 : zones, `${String(tool.reading)} @${w}`);
    }
  }
});
