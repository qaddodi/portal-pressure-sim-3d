// After a meal (owner's yes to rec 88, 1 Dec 2026): the slide decks' flow-time card on the live patient (widgets/meal.tsx). The meal is the slide's own (A day in the portal vein, "After eating"),
// run from this patient fasting on the sweep engines, never the live one; a healthy adult's same meal is drawn dotted, and the slides' flow-time charts, which have no dotted line, are unchanged.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createCore } from '../src/engine/hales/host/worker-core.js';
import { DAY } from '../src/decks/ag/day.copied.ts';
import { MEAL, healthyMealStep, mealLine, mealLines, mealStep } from '../src/ui/widgets/meal-steps.ts';
import { flowTimeSeries, type Trail } from '../src/ui/charts/flowtime/model.ts';
import { SLIDE_KIND, groupOf, nameOf } from '../src/ui/widgets/catalogue-list.ts';
import { HV_BLOCKED_KEY } from '../src/engine/hv-flag.ts';

const ROOT = new URL('..', import.meta.url).pathname;
type Msg = { type: string; reqId?: number; snap?: unknown; trail?: Trail };

test('a Course card the slides draw with their flow-time card, named After a meal', () => {
  assert.equal(groupOf('meal'), 'Course');
  assert.equal(nameOf('meal'), 'After a meal');
  assert.equal(SLIDE_KIND.meal, 'flowtime');
});

test('the meal is the slide\'s own: its days, its ramp and its seconds, from fasting', () => {
  const s = (DAY.slides as unknown as { id: string; days: number; ramp: unknown; lapse: { seconds: number } }[]).find((x) => x.id === 'meal')!;
  assert.equal(MEAL.days, s.days);
  assert.deepEqual(MEAL.ramp, s.ramp);
  assert.equal(MEAL.ms, s.lapse.seconds * 1000);
  const st = mealStep(['hvpg', 'pvFlow']);
  assert.deepEqual(st, { params: { meal: 0 }, days: s.days, ramp: s.ramp, fine: true, trail: ['hvpg', 'pvFlow'] });
  assert.deepEqual(healthyMealStep(['hvpg', 'pvFlow']), { preset: 'healthy', ...st });
});

test('a blocked hepatic vein plots the portal pressure, never an HVPG it cannot take, and the words follow', () => {
  assert.deepEqual(mealLines({}), ['hvpg', 'pvFlow']);
  assert.deepEqual(mealLines({ [HV_BLOCKED_KEY]: 1 }), ['pv', 'pvFlow']);
  assert.match(mealLine(['hvpg', 'pvFlow']), /HVPG rise/);
  assert.match(mealLine(['pv', 'pvFlow']), /portal pressure rise/);
});

test('the card never asks the live engine: the meal runs on the sweep engines, from a snapshot', () => {
  const src = readFileSync(`${ROOT}src/ui/widgets/meal.tsx`, 'utf8');
  assert.match(src, /sideRun\(\[mealStep\(lines\)\], live\.slide\.snap\)/);
  assert.doesNotMatch(src, /engine\(\)/, 'no message to the live engine (the one snapshot ask is decide.tsx useLiveSlide\'s)');
  assert.match(src, /useLiveSlide\(\)/);
});

test('on the engine: a man with CSPH and a healthy adult eat; flow and HVPG rise, the cirrhotic flow less (the engine\'s MEAL_BLUNT)', async () => {
  const got: Msg[] = [];
  const core = createCore((m: never) => got.push(m));
  await core.handle({ type: 'init' });
  await core.handle({ type: 'run', running: false });
  await core.handle({ type: 'preset', id: 'csph', reqId: 1 });
  await core.handle({ type: 'snapshot', reqId: 2 });
  const snap = got.find((m) => m.type === 'snapshot')!.snap;
  const lines = mealLines({});
  await core.handle({ type: 'sequence', steps: [mealStep(lines)], base: snap, reqId: 3 });
  await core.handle({ type: 'sequence', steps: [healthyMealStep(lines)], reqId: 4 });
  const trail = (r: number) => got.find((m) => m.type === 'seqStep' && m.reqId === r)!.trail!;
  const pt = trail(3), ht = trail(4);
  assert.equal(pt.length, MEAL.days + 1);
  const rise = (t: Trail, j: number) => t.at(-1)![j]! / t[0]![j]! - 1;
  assert.ok(rise(pt, 1) > 0 && rise(pt, 2) > 0, `CSPH: HVPG ${pt[0]![1]} to ${pt.at(-1)![1]}, flow ${pt[0]![2]} to ${pt.at(-1)![2]}`);
  assert.ok(rise(ht, 2) > rise(pt, 2), `the healthy flow rises more: ${rise(ht, 2).toFixed(2)} against ${rise(pt, 2).toFixed(2)}`);
  assert.ok(pt[0]![1]! >= 10, 'the CSPH patient starts with CSPH');
  core.dispose();

  // the series: the slide's chart is the same with no dotted line; with one, both axes hold both lines
  const plain = flowTimeSeries(pt, 'meal', lines)!, withGhost = flowTimeSeries(pt, 'meal', lines, null, null, ht)!;
  assert.equal(plain.ghost, undefined);
  assert.deepEqual(withGhost.pv, plain.pv);
  assert.deepEqual(withGhost.flow, plain.flow);
  const inside = (vs: number[], ticks: number[]) => vs.every((v) => v >= ticks[0]! - 1e-9 && v <= ticks.at(-1)! + 1e-9);
  assert.ok(withGhost.ghost && inside(withGhost.ghost.pv, withGhost.pScale.ticks) && inside(withGhost.pv, withGhost.pScale.ticks), 'HVPG axis holds both');
  assert.ok(inside(withGhost.ghost.flow, withGhost.fScale.ticks) && inside(withGhost.flow, withGhost.fScale.ticks), 'flow axis holds both');
  assert.equal(withGhost.ghost.pv.length, withGhost.min.length);
});
