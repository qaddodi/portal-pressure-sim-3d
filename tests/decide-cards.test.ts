// The two Decide cards of the Fable cards review (recs 31 and 36, owner 1 Dec 2026): the slide decks' treatment menu and curve card fed the live patient (widgets/decide.tsx). Their numbers are the
// engine's, worked out from a snapshot of the patient as they stand, by the same steps a slide's card asks (one source); the What if sweeps are the decks' own curve tools.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../src/engine/hales/host/worker-core.js';
import * as P from '../src/ui/charts/curve/curve-pure.generated.js';
import { menuOptions, menuPoints, menuSteps } from '../src/ui/charts/menu/menu-pure.generated.js';
import { INSTRUMENT_CARDS } from '../src/decks/overlay/instruments.ts';
import { SWEEPS, sweepTool } from '../src/ui/widgets/decide-tools.ts';
import { DEFAULT_TUNE } from '../src/ui/widgets/store.ts';
import { HAS_BACK, SLIDE_KIND, groupOf } from '../src/ui/widgets/catalogue-list.ts';
import { cut } from '../src/ui/widgets/decide-run.ts';

type Msg = { type: string; reqId?: number; snap?: unknown; params?: unknown; fp?: Record<string, number> };

test('a sweep is cut in at most three runs of neighbours, as even as they come, none empty', () => {
  assert.deepEqual(cut(7, 3), [[0, 2], [2, 4], [4, 7]]);
  assert.deepEqual(cut(11, 3), [[0, 3], [3, 7], [7, 11]]);
  assert.deepEqual(cut(2, 3), [[0, 1], [1, 2]]);
  for (let n = 1; n < 30; n++) { const c = cut(n, 3); assert.equal(c[0]![0], 0); assert.equal(c.at(-1)![1], n); c.forEach(([a, b], j) => { assert.ok(b > a); if (j) assert.equal(a, c[j - 1]![1]); }); }
});

test('the two cards are Decide cards with the slide kinds that draw them; only What if has a back, and its default sweep is one of its choices', () => {
  assert.equal(groupOf('treat'), 'Decide');
  assert.equal(groupOf('whatif'), 'Decide');
  assert.equal(SLIDE_KIND.treat, 'menu');
  assert.equal(SLIDE_KIND.whatif, 'curve');
  assert.ok(HAS_BACK.includes('whatif') && !HAS_BACK.includes('treat'));
  assert.ok(SWEEPS.some(([id]) => id === DEFAULT_TUNE.whatif.sweep));
});

test('the stent sweep is the slide decks\' own stent-width curve; with no stent in place it marks no case', () => {
  const deck = INSTRUMENT_CARDS['tips-complete/liver']!;
  assert.deepEqual(sweepTool('stent', { tips: { on: true, d: 8 } }), deck);
  assert.deepEqual(sweepTool('stent', { tips: { on: false, d: 8 } }), { ...deck, ring: false });
  assert.equal(P.ringAt(sweepTool('stent', { tips: { on: false, d: 8 } }), { tips: { on: false, d: 8 } }, { ppg: 13 }).x, null);
  const c = sweepTool('cirrhosis', {});
  assert.deepEqual(P.curveLines(c), ['hvpg']);
  assert.equal(P.curveSteps(c).length, 11);
  // (the cirrhosis sweep is the patient with the slider moved and settled, never a year from a fresh patient: the case then sits on its own curve)
  assert.equal(P.patientOf(c), null);
  assert.ok(!(Number(c.days) > 0));
});

test('on a patient with CSPH, from a snapshot: every treatment is a finite dot and a wider stent lowers the PPG and the liver flow', async () => {
  const got: Msg[] = [];
  const core = createCore((m: never) => got.push(m));
  await core.handle({ type: 'init' });
  await core.handle({ type: 'run', running: false });
  await core.handle({ type: 'preset', id: 'csph', reqId: 1 });
  await core.handle({ type: 'snapshot', reqId: 2 });
  const snap = got.find((m) => m.type === 'snapshot')!.snap, params = got.find((m) => m.type === 'presetLoaded')!.params;
  const run = async (steps: unknown[], reqId: number) => {
    await core.handle({ type: 'sequence', steps, base: snap, reqId });
    return got.filter((m) => m.type === 'seqStep' && m.reqId === reqId);
  };
  const opts = menuOptions(params, null) as { id: string }[];
  assert.ok(opts.length >= 3, 'the menu offers this patient treatments');
  const dots = menuPoints(opts, await run(menuSteps(opts), 10)) as { id: string; ppg: number; liver: number }[];
  assert.equal(dots.length, opts.length);
  for (const d of dots) assert.ok(Number.isFinite(d.ppg) && Number.isFinite(d.liver), d.id);
  const tool = sweepTool('stent', params);
  const ser = P.curveSeries(tool, await run(P.curveSteps(tool), 11)) as { ys: number[][] };
  const [ppg, liver] = ser.ys as [number[], number[]];
  assert.equal(ppg.length, 7);
  assert.ok(ppg[0]! > ppg.at(-1)! && liver[0]! > liver.at(-1)!, `6 mm ${ppg[0]}/${liver[0]}, 12 mm ${ppg.at(-1)}/${liver.at(-1)}`);
  // the cards cut a sweep in three runs, one per engine (decide-run.ts): each run starts from the snapshot, and the numbers are one chain's
  let r = 20;
  const parts = await Promise.all(cut(P.curveSteps(tool).length, 3).map(([a, b]) => run(P.curveSteps(tool).slice(a, b), r++)));
  const split = P.curveSeries(tool, parts.flat()) as { ys: number[][] };
  const r6 = (ys: number[][]) => ys.map((l) => l.map((v) => Math.round(v * 1e6) / 1e6));
  assert.deepEqual(r6(split.ys), r6(ser.ys), 'three runs give the one chain\'s numbers (to a millionth: the last float bits of a settle differ)');
  core.dispose();
});
