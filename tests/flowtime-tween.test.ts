// The flow-time chart's heads glide in the tween phase, a frame each (FlowTimeCard). iPhone ?perf, 3 Dec: a 27 ms tween on a slide change, chart:flowtime: every frame worked out
// again where the first values stand (startPlan: about 300 places a value, each tested against every point of both lines), which reads the whole lines and never the head's minute.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { csphFingerprint as fp0 } from '../scripts/gen-engine-fixture.mjs';
import { flowTimeSeries, flowGeo, linesOf, startPlan } from '../src/ui/charts/flowtime/model.ts';
import { flowTimeFrame } from '../src/ui/charts/flowtime/frame.ts';
import { placeStarts, dense, type PlaceArgs, type Placed } from '../src/ui/charts/plot/labels.ts';
import { LOOK_IDS } from '../src/looks/looks.ts';
import { ctxOf } from './charts-helpers.ts';

const A = await fp0('healthy') as Record<string, number>, B = await fp0('cirr-decomp') as Record<string, number>;
const keys = ['hvpg', 'pv'];
const trail = Array.from({ length: 61 }, (_, i) => { const t = i / 60; return [120 * t, ...keys.map((k) => A[k]! + (B[k]! - A[k]!) * t)]; });
const ser = flowTimeSeries(trail, 'days', keys)!;

test('where the first values stand is worked out once per chart and size, and every frame of the glide draws them in the same places', () => {
  const c = ctxOf(LOOK_IDS[0]!, 400, 'phone-portrait'), f = c.type.sm;
  const G = flowGeo(ser, 'days', keys, 1, 400, 144, f), L = linesOf(keys);
  assert.equal(startPlan(G, ser, L, 1), startPlan(flowGeo(ser, 'days', keys, 1, 400, 144, f), ser, L, 1), 'the same plan for the same chart and size');
  assert.notEqual(startPlan(G, ser, L, 1), startPlan(flowGeo(ser, 'days', keys, 1, 360, 144, f), ser, L, 1), 'another size, another plan');
  const spec = { ser, clock: 'days' as const, keys, rx: ['carvedilol'], room: 0, cap: 144, refs: [] };
  const firsts = (m: number) => flowTimeFrame(spec, m, c).frame.shapes.filter((s) => s.k === 'text' && s.size === 1.2 * f).map((s) => JSON.stringify(s));
  const at0 = firsts(ser.ax.from);
  assert.equal(at0.length, 2);
  for (let k = 1; k <= 10; k++) assert.deepEqual(firsts(ser.ax.from + (ser.ax.end - ser.ax.from) * k / 10), at0);
});

// The place search as it was before 3 Dec (plot/labels.ts at 4a06450a): every point of every line read for every place. The same placements, to the pixel, are the rule.
const BAD = 1e4, OUT = 1e6;
type Box = readonly [number, number, number, number];
const hits = (a: Box, b: Box, m: number) => a[0] < b[1] + m && b[0] < a[1] + m && a[2] < b[3] + m && b[2] < a[3] + m;
const nearCircle = (b: Box, [cx, cy, r]: readonly [number, number, number], m: number) => { const dx = Math.max(b[0] - cx, 0, cx - b[1]), dy = Math.max(b[2] - cy, 0, cy - b[3]); return dx * dx + dy * dy < (r + m) * (r + m); };
function placeStartsOld({ f, area, texts, own, circles, lines, rects = [], soft = [], width }: PlaceArgs) {
  const pts = lines.flatMap((l) => dense(l)), up = 0.78 * f, down = 0.25 * f, gap = 2, line = 2.6;
  const boxOf = (x: number, y: number, w: number): Box => [x, x + w, y - up, y + down];
  type Cand = Placed & { cost: number };
  const cands: Cand[][] = texts.map((t, i) => {
    const [cx, cy, r] = own[i]!, w = width(t), out: Cand[] = [];
    const add = (x: number, y: number) => {
      const box = boxOf(x, y, w);
      let cost = 0;
      if (box[0] < area[0] || box[1] > area[1] || box[2] < area[2] || box[3] > area[3]) cost += OUT;
      for (const c of circles) if (nearCircle(box, c, gap)) cost += BAD;
      for (const q of rects) if (hits(box, q, gap)) cost += BAD;
      for (const q of soft) if (hits(box, q, 0)) cost += 30;
      let n = 0; for (const p of pts) if (p[0] > box[0] - line && p[0] < box[1] + line && p[1] > box[2] - line && p[1] < box[3] + line) n++;
      if (n) cost += BAD + n;
      const mx = (box[0] + box[1]) / 2, my = (box[2] + box[3]) / 2;
      cost += 0.4 * Math.abs(x - cx) + Math.abs(my - cy);
      for (let j = 0; j < own.length; j++) if (j !== i && Math.hypot(mx - own[j]![0], my - own[j]![1]) < Math.hypot(mx - cx, my - cy)) cost += 60;
      out.push({ x, y, box, cost });
    };
    // (the places left of and centred on the ring too, and taller columns: with only the right-hand ones a start in a crowded corner had no clear place and its value stood on its own ring, 21 Nov)
    for (const dx of [-3, r + 3, 2 * f, 4 * f, 6 * f, 9 * f, -w - r - 3, -w / 2]) {
      for (let k = 0; k < 16; k++) { add(cx + dx, cy - r - gap - 0.5 - down - k * 0.35 * f); add(cx + dx, cy + r + gap + 0.5 + up + k * 0.35 * f); }
      for (let k = -3; k <= 3; k++) add(cx + dx, cy + 0.35 * f + k * 0.35 * f);
    }
    return out.sort((a, b) => a.cost - b.cost).slice(0, 48);
  });
  let best: { cost: number; chosen: Cand[] } | null = null;
  const walk = (i: number, chosen: Cand[], cost: number) => {
    if (best && cost >= best.cost) return;
    if (i === cands.length) { best = { cost, chosen: chosen.slice() }; return; }
    for (const c of cands[i]!) {
      let extra = c.cost;
      for (const o of chosen) if (hits(c.box, o.box, gap)) extra += BAD;
      chosen.push(c); walk(i + 1, chosen, cost + extra); chosen.pop();
    }
  };
  walk(0, [], 0);
  return (best as { chosen: Cand[] } | null)!.chosen.map(({ x, y, box }) => ({ x, y, box }));
}

test('the first values land where reading every point puts them (the points sorted by x, each place reading only its own columns)', () => {
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let trial = 0; trial < 60; trial++) {
    const line = (y0: number) => Array.from({ length: 30 }, (_, i) => [10 + i * 12, y0 + 40 * Math.sin(i / 3 + rnd() * 2)] as [number, number]);
    const l1 = line(60 + rnd() * 40), l2 = line(60 + rnd() * 40);
    const a: PlaceArgs = { f: 14, area: [3, 380, 10, 150], texts: ['12.5 mmHg', '8 mmHg'], own: [[l1[0]![0], l1[0]![1], 5], [l2[0]![0], l2[0]![1], 5]], circles: [], lines: [l1, l2], width: (t) => t.length * 7 };
    assert.deepEqual(placeStarts(a), placeStartsOld(a), `trial ${trial}`);
  }
});
