// The curve and menu cards' steps run on the sweep engines, never the live one (ui/charts/curve/side-run.ts), slide and gallery alike; a chain is cut over the engines only where a step starts again
// from the start state, so every slide's numbers are the one chain's the page ran before and the bake runs, to the last bit.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createCore } from '../src/engine/hales/host/worker-core.js';
import * as P from '../src/ui/charts/curve/curve-pure.generated.js';
import * as C from '../src/ui/charts/curve/course-pure.generated.js';
import { menuOptions, menuSteps } from '../src/ui/charts/menu/menu-pure.generated.js';
import { cutsOf, pieces } from '../src/ui/charts/curve/side-run.ts';
import { DECK as LANDMARK } from '../src/decks/hp/data/landmark-trials.copied.ts';

const ROOT = new URL('..', import.meta.url).pathname;
type Msg = { type: string; reqId?: number; snap?: unknown; params?: unknown; fp?: Record<string, number> };

test('the slide charts ask the sweep engines, not the live one', () => {
  const run = readFileSync(`${ROOT}src/ui/charts/curve/run.ts`, 'utf8');
  assert.match(run, /sideRun\(/);
  assert.doesNotMatch(run, /engine\(\)/);
  for (const f of ['src/ui/charts/curve/CurveCard.tsx', 'src/ui/charts/menu/MenuCard.tsx']) assert.doesNotMatch(readFileSync(`${ROOT}${f}`, 'utf8'), /engine\(\)\.sequence/, f);
});

test('a chain is cut only where a step starts again from the start state', () => {
  // (the menu: every treatment from the slide's state)
  const menu = menuSteps(menuOptions({}, null));
  assert.equal(cutsOf(menu, {}).length, menu.length - 1);
  assert.equal(pieces(menu, {}, 3).length, 3);
  // (a sweep whose points follow on, and a course's days: one run)
  const stent = P.curveSteps({ kind: 'curve', param: 'tips.d', from: 6, to: 12, step: 1, lines: ['ppg'] });
  assert.deepEqual(pieces(stent, {}, 3), [[0, stent.length]]);
  // (the ascites course of the landmark trials deck: its head's days run whole; each treatment's days start again from the head's last state, so the tail is one run a treatment)
  const course = LANDMARK.slides.map((x) => (x as { tool?: { kind?: string } }).tool).find((t) => t?.kind === 'course')!;
  const head = C.headSteps(course), tail = C.tailSteps(course), then = (course as { then: unknown[] }).then.length;
  assert.ok(head.length > 2 && then >= 2);
  assert.deepEqual(pieces(head, null, 3), [[0, head.length]]);
  assert.equal(pieces(tail, {}, 3).length, Math.min(3, then));
  // (a preset step starts from a fresh engine in a chain: with a start state it is no cut, from a fresh model it is)
  const pre = [{ preset: 'csph', restart: true }, { preset: 'healthy', restart: true }];
  assert.equal(pieces(pre, {}, 3).length, 1);
  assert.equal(pieces(pre, null, 3).length, 2);
  assert.equal(pieces([{ restart: true }, { restart: true, restoreStep: 0 }], {}, 3).length, 1);
  // (always whole, in order, none empty)
  for (let n = 1; n < 25; n++) {
    const all = Array.from({ length: n }, () => ({ restart: true })), ps = pieces(all, {}, 3);
    assert.equal(ps[0]![0], 0); assert.equal(ps.at(-1)![1], n);
    ps.forEach(([a, b], j) => { assert.ok(b > a); if (j) assert.equal(a, ps[j - 1]![1]); });
  }
});

test('cut over the engines, a slide\'s menu and a patient-of-its-own sweep give the one chain\'s numbers to the last bit', async () => {
  const got: Msg[] = [];
  const core = createCore((m: never) => got.push(m));
  await core.handle({ type: 'init' });
  await core.handle({ type: 'run', running: false });
  await core.handle({ type: 'preset', id: 'csph', reqId: 1 });
  await core.handle({ type: 'snapshot', reqId: 2 });
  const snap = got.find((m) => m.type === 'snapshot')!.snap, params = got.find((m) => m.type === 'presetLoaded')!.params;
  let r = 10;
  const run = async (steps: unknown[], base: unknown) => {
    const reqId = r++;
    await core.handle({ type: 'sequence', steps, ...(base ? { base } : {}), reqId });
    return got.filter((m) => m.type === 'seqStep' && m.reqId === reqId).map((m) => m.fp);
  };
  const split = async (steps: unknown[], base: unknown) => (await Promise.all(pieces(steps, base, 3).map(([a, b]) => run(steps.slice(a, b), base)))).flat();
  const menu = menuSteps(menuOptions(params, null));
  assert.deepEqual(await split(menu, snap), await run(menu, snap), 'the menu');
  // (the outflow and NCPH decks' HVPG over cirrhosis on a fresh healthy patient over a year, at quarters to keep the test short)
  const curve = P.curveSteps({ kind: 'curve', patient: { preset: 'healthy' }, param: 'cirrhosis', from: 0, to: 1, step: 0.25, days: 365, lines: ['hvpg'] });
  assert.equal(pieces(curve, null, 3).length, 3);
  assert.deepEqual(await split(curve, null), await run(curve, null), 'a sweep on a patient of its own');
  core.dispose();
});
