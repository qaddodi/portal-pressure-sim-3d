// The pressure monitor respects its left y axis (Mohammad, 4 Dec 2026, the NCPH EUS-PPG slide on an iPhone: "those monitor data card text and graphs should respect its left y axis";
// the pink trace and its dashed line ran through the "20", and "EUS-PPG" was drawn over "NEEDLE PRESSURE · mmHg"). One monitor draws every measurement (the HVPG catheter in
// Measure › HVPG and on its talk card, and a procedure slide's EUS-PPG, PPG by IR and PPG through a TIPS), so the rule is held where it is drawn, for every script, at the widths
// the monitor gets on an iPhone 18 Pro and Pro Max (upright and sideways), an iPad and a Mac, through the whole of each procedure's clock:
//  - every gridline begins at one x, the axis, right of every axis number;
//  - nothing of the graph (the trace, its head, the drops, the level dashes, the joins, the target line) stands left of the axis;
//  - no two words in the header stand on each other, the word that was and the word that is included, at any moment of the result's fade;
//  - the header's words start on the axis (his pick on the card, 4 Dec 2026: "At the axis line"), and the axis is the one `monitorAxis(w)` gives, the x a slide card's own header
//    (its title and readings, Monitor.tsx) is set to start at.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scriptById, SCRIPT_IDS } from '../src/ui/tests/ir/copied/reading-scripts.copied.js';
import { monitorFrame, monitorAxis, headPad } from '../src/ui/tests/ir/monitor.ts';
import { hvpgFrame } from '../src/ui/tests/ir/hvpg.ts';
import { T, newWave } from '../src/ui/tests/copied/hvpg-clock.copied.js';
import { measure } from '../src/ui/charts/measure.ts';
import type { Frame, Shape, TextShape } from '../src/ui/charts/scene.ts';

const AXIS = /^(0|5|10|15|20|25|30|35|40|45|50)$/;
// (w x h of the monitor's box: iPhone 18 Pro and Pro Max upright, a phone's side card, an upright iPad's sheet, an iPad on its side and a Mac's card)
const SIZES = [[362, 170], [400, 180], [346, 150], [520, 230], [600, 260], [420, 190], [640, 280]] as const;
const VALS: Record<string, Record<string, number>> = { hvpg: { a: 5.2, b: 16.3, g: 11.1 }, eus: { a: 20.4, b: 5.4, g: 15 }, ppg: { a: 8, b: 24, g: 16 }, tips: { a: 14, b: 8, g: 6 } };

function box(s: TextShape) {
  const w = measure(s.s, s.size, s.weight), x0 = s.anchor === 'start' ? s.x : s.anchor === 'end' ? s.x - w : s.x - w / 2;
  const y0 = s.baseline === 'middle' ? s.y - s.size * 0.5 : s.y - s.size * 0.75;
  return { x0, x1: x0 + w, y0, y1: y0 + s.size * 0.85 };
}
let onAxis = 0;
function judge(f: Frame, what: string): number {
  const shapes = f.shapes as Shape[];
  const grid = shapes.filter((s) => s.k === 'rect' && s.h === 1 && s.w > 40) as { x: number; y: number }[];
  if (grid.length === 0) return 0;
  const ax = grid[0]!.x;
  assert.equal(ax, monitorAxis(f.w), `${what}: the axis is monitorAxis(${f.w})`);
  for (const g of grid) assert.equal(g.x, ax, `${what}: a gridline begins at ${g.x}, the axis at ${ax}`);
  const nums = shapes.filter((s): s is TextShape => s.k === 'text' && AXIS.test(s.s) && s.anchor === 'start' && s.x < ax);
  assert.ok(nums.length >= 2, `${what}: ${nums.length} axis numbers`);
  for (const n of nums) assert.ok(box(n).x1 <= ax, `${what}: "${n.s}" ends at ${box(n).x1.toFixed(1)}, past the axis ${ax}`);
  for (const s of shapes) {
    let left = Infinity;
    if (s.k === 'path') for (let i = 0; i < s.pts.length; i += 2) left = Math.min(left, s.pts[i]! - (s.pen?.w ?? 0) / 2);
    else if (s.k === 'circle') left = s.cx - s.r;
    else if (s.k === 'rect' && s.h <= 1.6 && s.w <= 8) left = s.x;
    assert.ok(left >= ax - 1e-6, `${what}: the graph's ${s.k} reaches x ${left.toFixed(2)}, left of the axis ${ax}`);
  }
  const head = shapes.filter((s): s is TextShape => s.k === 'text' && s.color[3] > 0.02 && !AXIS.test(s.s) && s.y < grid.reduce((m, g) => Math.min(m, g.y), Infinity) - 4).map((s) => ({ s: s.s, ...box(s) }));
  const starts = shapes.filter((s): s is TextShape => s.k === 'text' && s.anchor === 'start' && s.color[3] > 0.02 && !AXIS.test(s.s) && s.y < grid.reduce((m, g) => Math.min(m, g.y), Infinity) - 4);
  assert.ok(starts.length >= 1, `${what}: the header has words`);
  for (const s of starts) assert.ok(s.x >= ax - 1e-6, `${what}: "${s.s}" starts at ${s.x}, left of the axis ${ax}`);
  if (starts.some((s) => s.x === ax)) onAxis++;   // (all but the moment, mid-fade, when neither reading word shows)
  for (let i = 0; i < head.length; i++) for (let j = i + 1; j < head.length; j++) {
    const a = head[i]!, b = head[j]!, ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), oy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
    assert.ok(!(ox > 0.5 && oy > 0.5), `${what}: "${a.s}" and "${b.s}" stand on each other (${ox.toFixed(1)} px)`);
  }
  return 1;
}

test('every procedure slide monitor (EUS-PPG, PPG by IR, PPG through a TIPS, HVPG) keeps its graph and words to its y axis, every size, every moment', () => {
  let n = 0;
  onAxis = 0;
  for (const id of SCRIPT_IDS as string[]) {
    const S = (scriptById as (k: string) => { win: [number, number] })(id);
    for (const [w, h] of SIZES) {
      const key = {};
      for (let t = 0; t <= S.win[1] + 200; t += 20) {
        const f = monitorFrame(key, S, { ph: 'run', t, v: { ...VALS[id]! }, running: true, wave: null, probing: false }, w, h, 'x');
        n += judge(f, `${id} ${w}x${h} t=${t}`);
      }
    }
  }
  assert.ok(n > 10000, `${n} frames judged`);
  assert.ok(onAxis / n > 0.97, `the header's first word starts on the axis in ${onAxis} of ${n} frames`);
});

test('the HVPG catheter monitor (Measure › HVPG and the HVPG talk card) keeps its graph and words to its y axis', () => {
  let n = 0;
  onAxis = 0;
  for (const v of [{ fhvp: 5.2, whvp: 16.3, hvpg: 11.1 }, { fhvp: 6.6, whvp: 29, hvpg: 22.4 }]) {
    for (const [w, h] of SIZES) {
      const key = {};
      for (let t = 0; t <= T.sum + 4000; t += 25) n += judge(hvpgFrame(key, { ph: 'run', t, v, blocked: false, running: true, wave: newWave() }, w, h, 'x'), `hvpg-cath ${w}x${h} t=${t}`);
    }
  }
  assert.ok(n > 1000, `${n} frames judged`);
  assert.ok(onAxis / n > 0.97, `the header's first word starts on the axis in ${onAxis} of ${n} frames`);
});

test("a slide card's header starts on the monitor's axis (left-aligned on a phone, zoomed on a wide card), and a header already right of it is left alone", () => {
  for (const w of [362, 400, 520, 640]) {
    const ax = monitorAxis(w);
    // a phone: the header's words at the box's own left edge, no zoom, no padding: they move to the axis
    assert.equal(headPad(16, w, w, 16, 1, 0), ax);
    // drawn at w but shown 1.25 times larger (the card's zoom), the header zoomed the same, with 4 px of its own padding
    assert.ok(Math.abs(headPad(100, w * 1.25, w, 100, 1.25, 4)! - (4 + ax)) < 1e-9);
    // a centred title well right of the axis: nothing to do
    assert.equal(headPad(16, w, w, 16 + ax + 40, 1, 0), null);
  }
});
