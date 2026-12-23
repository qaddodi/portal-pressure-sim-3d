// A patient change eases the lobule without rebuilding it per step (HVPG talk, slide 6 to 7, iPhone: "significant lag"). Root cause: the 3D lobule keyed its 388 hepatocytes and its 2048 px marks plate on the
// EASED state, so each 1/32 step of congestion, septa or fibrosis rebuilt both on the main thread. They are now built once for the state the model asks for (in small steps across frames), and the tiles are
// eased between the two builds on the CPU; the plate is painted once for the goal (it dips while painted).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createShared } from '../src/scene/materials/cel.ts';
import { LobuleView } from '../src/scene/lobule/view.ts';
import { Lobule3D } from '../src/scene/micro3d/lobule3d.ts';
import type { LobuleModel } from '../src/scene/lobule/model.ts';
import { timeOf, stopwatch } from './timing.ts';

const model = (o: Partial<LobuleModel> = {}): LobuleModel => ({
  zone: { pre: 1, sin: 1, post: 1 }, Qs: { pre: 18, sin: 9, post: 18 }, Q0: { pre: 18, sin: 9, post: 18 }, oxy: [0.85, 0.85, 0.75], P1: 11, P2: 8, P3: 5, P4: 4, flow: 1, portal: 1, art: 1, rev: { pre: false, sin: false, post: false },
  lymph: 0.9, lymph0: 0.9, lyProt: 0.87, sigma: 0.15, iap: 5, alb: 4, s: 0, cong: 0, fibSin: 0, fibPre: 0, fibPost: 0, congU: 0, shuntU: 0, septU: 0, act: 0, ...o,
});

test('an eased patient change builds the tiles once, and no frame of it takes more than a few ms of building', () => {
  const flat = new LobuleView(createShared()), l3 = new Lobule3D(flat, createShared());
  flat.snapModel(model()); flat.setVisible(true);
  l3.buildForTest('light');
  while (!l3.primeCells()) { /* (the idle priming builds the cell plate once, before the first shown frame: the ease below is measured after it, as in the app) */ }
  flat.update(1000); l3.update(true, 0, 1000, 1, true);
  const gens = { n: 0 };
  const priv = l3 as unknown as { cellSteps: (...a: unknown[]) => Generator<void> };
  const orig = priv.cellSteps.bind(l3);
  priv.cellSteps = (...a) => { gens.n++; return orig(...a); };
  const before = l3.paints;
  flat.setModel(model({ congU: 0.6, septU: 0.7, fibSin: 0.5, fibPre: 0.8 }));
  const times: number[] = []; let t = 1000;
  for (let i = 0; i < 400; i++) {
    t += 16; flat.update(t);
    times.push(timeOf(() => l3.update(true, 0, t, 1, true)));
  }
  // (at most one: under a whole hepatocyte plate the tiles are buried and built not at all, 10 Dec, tests/lobule-cell-ease.test.ts)
  assert.ok(gens.n <= 1, `one build for the whole ease at most, not one per step (${gens.n})`);
  assert.ok(l3.paints - before <= 1, `the plate is painted once (${l3.paints - before})`);
  // (wall time on a shared CPU spikes on a frame the machine starved; a per-step rebuild would make most frames slow, so the 90th percentile is held to the same 40 ms)
  const p90 = [...times].sort((a, b) => a - b)[Math.floor(times.length * 0.9)]!;
  stopwatch(p90 < 40, `frames build no more than a slice (90th percentile ${p90.toFixed(1)} ms)`);
});

test('with a worker the plate is painted off the page: one ask for the whole ease, no paint here, and the new plate crossfades in and becomes the front one', () => {
  const flat = new LobuleView(createShared()), l3 = new Lobule3D(flat, createShared());
  flat.snapModel(model()); flat.setVisible(true);
  l3.buildForTest('light');
  flat.update(1000); l3.update(true, 0, 1000, 1, true);
  const asks: { cb: (b: unknown) => void }[] = [];
  const a = l3 as unknown as { plates: unknown; marksKey: string; marksMat: { uniforms: { opacity: { value: number }; mixB: { value: number } } } };
  a.plates = { available: true, ask: (_x: unknown, cb: (b: unknown) => void) => { asks.push({ cb }); }, dispose() {} };
  const before = l3.paints;
  flat.setModel(model({ fibSin: 0.6, fibPre: 0.8, congU: 0.5 }));
  let t = 1000;
  for (let i = 0; i < 100; i++) { t += 16; flat.update(t); l3.update(true, 0, t, 1, true); }
  assert.equal(asks.length, 1, 'one ask for the whole ease');
  assert.equal(l3.paints, before, 'nothing painted on the page');
  asks[0]!.cb({ close() {} });
  const realNow = performance.now.bind(performance); let fake = realNow();
  // (the plate's ease runs on the clock: a test frame is 16 ms of it. The clock stands still within a frame: the hepatocytes' morph maps, built a few ms a frame since 013d1188, read it
  //  several times a frame for their budget, and a clock that moved on each read ran the fade 5 times too fast)
  performance.now = () => fake;
  const mid: number[] = [];
  for (let i = 0; i < 120; i++) { fake += 16; t += 16; flat.update(t); l3.update(true, 0, t, 1, false); if (i === 20) mid.push(a.marksMat.uniforms.opacity.value, a.marksMat.uniforms.mixB.value); }
  assert.ok(mid[1]! > 0 && mid[1]! < 1, `the new plate eases in (mix ${mid[1]})`);
  assert.equal(mid[0], 1, 'the front plate keeps its whole opacity while the new one mixes in (two see-through layers at 1-e and e left a quarter of the page showing at the middle: a flash)');
  performance.now = realNow;
  assert.equal(a.marksMat.uniforms.opacity.value, 1);
  performance.now = realNow;
  assert.equal(a.marksMat.uniforms.mixB.value, 0);
});
