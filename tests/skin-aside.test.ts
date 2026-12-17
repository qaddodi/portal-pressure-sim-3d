// A junction skin's rebuild is planned and meshed off the page's thread (12-prong review P10-01, skin-aside.ts): the scene's render phase only asks and swaps. Run on the real network with a
// recorder in place
// of the GL objects and a queue in place of the worker (its answers are made by the worker's own code, SkinSet.answer, in between frames).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Object3D } from 'three';
import { CelScene } from '../src/scene/scene.ts';
import { setSmoothJoins, smoothJoinsOn } from '../src/scene/vessels/join-mode.ts';
import { SkinSet, type SkinAnswer, type SkinAsk, type SkinDraw } from '../src/scene/vessels/skin/skin-set.ts';
import { REST, type ShapeState } from '../src/scene/vessels/shape.ts';
import type { VesselObject } from '../src/scene/vessels/vessel-object.ts';
import { budgets } from './budgets.ts';
import { steady } from './timing.ts';

class Rec implements SkinDraw {
  readonly object = { name: 'rec' } as unknown as Object3D;
  disposed = false;
  setArm(): void {} setArc(): void {} setPres(): void {} setArmCopy(): void {} setTransparent(): void {}
  dispose(): void { this.disposed = true; }
}

/** The frame's budget for the skins' step on the page's thread (ms, node): what is left of a 16 ms frame on the iPhone Pro Max with the rest of the frame's work. */
const STEP_BUDGET_MS = budgets(import.meta.url).STEP_BUDGET_MS;

function rig(withAside: boolean) {
  const was = smoothJoinsOn(); setSmoothJoins(true);
  const scene = new CelScene({ joins: 'old' });
  const draws: Rec[] = [], log: string[] = [], queue: { ask: SkinAsk; done: (a: SkinAnswer | null) => void }[] = [], woke = { n: 0 };
  const states = new Map<string, ShapeState>();
  const set = new SkinSet({
    vessel: (id) => scene.vesselObject(id) as VesselObject | undefined,
    stateOf: (id) => states.get(id),
    make: () => { const r = new Rec(); draws.push(r); log.push('make'); return r; },
    add: () => { log.push('add'); }, remove: () => { log.push('remove'); },
    warn: () => {},
    ...(withAside ? { aside: (ask: SkinAsk, done: (a: SkinAnswer | null) => void) => { queue.push({ ask: structuredClone(ask), done }); }, wake: () => { woke.n++; } } : {}),
  });
  /** the worker: answers every ask waiting, with its own code, on a copy (as structured clone gives it) */
  const work = (): void => { for (const q of queue.splice(0)) q.done(structuredClone(SkinSet.answer(q.ask, () => performance.now()))); };
  return { set, scene, draws, log, queue, woke, states, work, done: () => { set.dispose(); scene.dispose(); setSmoothJoins(was); } };
}
const SMALL = 'SMV_R';   // (a skin of three arms, about 40 ms to rebuild in node: the test's worker stays quick)

test('the step asks the worker and swaps its answer in one later call (make, add, remove); while the rebuild is out no frame is asked, and its answer asks for one', () => {
  const r = rig(true);
  try {
    r.set.buildOnly(2, new Set([SMALL]));
    assert.ok(r.set.nodes.includes(SMALL), r.set.nodes.join(','));
    const arm = r.set.skinOf(SMALL)!.junction.arms[0]!.vesselId, made = r.draws.length;
    r.set.markDirty(arm);
    assert.equal(r.set.pending, true);
    r.log.length = 0;
    assert.equal(r.set.step(), false, 'asked: nothing for the frame to wait on');
    assert.equal(r.set.busy, true);
    assert.equal(r.queue.length, 1);
    assert.deepEqual(r.log, [], 'nothing made, added or removed while it is out');
    for (let f = 0; f < 3; f++) r.set.step();
    assert.equal(r.queue.length, 1, 'one rebuild out at a time');
    r.work();
    assert.equal(r.woke.n, 1, 'the answer asks for a frame');
    assert.equal(r.set.pending, true);
    r.set.step();
    assert.deepEqual(r.log, ['make', 'add', 'remove'], 'swapped in one call');
    assert.equal(r.draws.length, made + 1);
    assert.equal(r.set.pending, false);
    assert.equal(r.set.stats.rebuilds, 1);
  } finally { r.done(); }
});

test('the worker\'s skin is the skin the step would have made: the same mesh and the same cuts on the tubes', () => {
  const a = rig(true), b = rig(false);
  try {
    for (const r of [a, b]) {
      r.set.buildOnly(2, new Set([SMALL]));
      const arm = r.set.skinOf(SMALL)!.junction.arms[0]!.vesselId;
      r.states.set(arm, { ...REST, wig: 0.6 });   // (the arm's course moved: a coil, unpinned)
      r.set.markDirty(arm);
      r.set.step(); r.work(); r.set.step();
    }
    const ma = a.set.skinOf(SMALL)!, mb = b.set.skinOf(SMALL)!;
    assert.deepEqual([...ma.position], [...mb.position]);
    assert.deepEqual([...ma.index], [...mb.index]);
    assert.deepEqual(ma.cuts, mb.cuts);
    for (const arm of ma.junction.arms) assert.deepEqual([...(a.scene.vesselObject(arm.vesselId) as VesselObject).skinCut()], [...(b.scene.vesselObject(arm.vesselId) as VesselObject).skinCut()]);
  } finally { a.done(); b.done(); }
});

test('an arm moved through 30 positions, a frame each: every step on the page\'s thread stays inside its budget, the skin follows, and lands on the last position once the moves stop', () => {
  // (a step's wall time is the code's only while the CPU is the test's: beside other tests a step stalls on a CPU taken from it. The walk is made again, fresh, up to three times and judged
  //  on its best, the way the serial lane's timed tests are (tests/timing.ts steady): the budget is the same, a step that is over it on every walk still fails.)
  const walk = () => {
    const r = rig(true), ref = rig(false);
    try {
      r.set.buildOnly(2, new Set([SMALL]));
      const arm = r.set.skinOf(SMALL)!.junction.arms[0]!.vesselId;
      const worst = { ms: 0, f: -1 };
      for (let f = 0; f < 30; f++) {
        r.states.set(arm, { ...REST, wig: (f + 1) / 30 });
        r.set.markDirty(arm);
        const t0 = performance.now(); r.set.step(); const ms = performance.now() - t0;
        if (ms > worst.ms) { worst.ms = ms; worst.f = f; }
        if (f % 8 === 7) r.work();   // (the worker's answer comes some frames later)
      }
      for (let f = 0; f < 6 && (r.set.pending || r.set.busy); f++) { r.work(); const t0 = performance.now(); r.set.step(); worst.ms = Math.max(worst.ms, performance.now() - t0); }
      assert.equal(r.set.pending || r.set.busy, false, "settled");
      assert.ok(r.set.stats.rebuilds >= 4, `${r.set.stats.rebuilds} rebuilds`);
      ref.set.buildOnly(2, new Set([SMALL]));
      ref.states.set(arm, { ...REST, wig: 1 }); ref.set.markDirty(arm); ref.set.step();
      assert.deepEqual([...r.set.skinOf(SMALL)!.position], [...ref.set.skinOf(SMALL)!.position], 'the last position\'s skin');
      return worst;
    } finally { r.done(); ref.done(); }
  };
  const worst = steady(walk, (w) => w.ms < STEP_BUDGET_MS, (w) => w.ms);
  assert.ok(worst.ms < STEP_BUDGET_MS, `the worst step took ${worst.ms.toFixed(1)} ms (frame ${worst.f}), best of three walks`);
});

test('a worker that fails answers null: that skin and every later one are rebuilt in the step, as before', () => {
  const r = rig(true);
  try {
    r.set.buildOnly(2, new Set([SMALL]));
    const arm = r.set.skinOf(SMALL)!.junction.arms[0]!.vesselId, made = r.draws.length;
    r.set.markDirty(arm); r.set.step();
    r.queue.splice(0).forEach((q) => q.done(null));
    r.set.step();
    assert.equal(r.draws.length, made + 1, 'rebuilt in the step');
    r.set.markDirty(arm); for (let f = 0; f < 4 && r.set.pending; f++) r.set.step();   // (a slow rebuild in the step waits its gap, as before)
    assert.equal(r.queue.length, 0, 'not asked again');
    assert.equal(r.draws.length, made + 2);
  } finally { r.done(); }
});

test('a set cleared while a rebuild is out drops the answer when it comes', () => {
  const r = rig(true);
  try {
    r.set.buildOnly(2, new Set([SMALL]));
    const arm = r.set.skinOf(SMALL)!.junction.arms[0]!.vesselId;
    r.set.markDirty(arm); r.set.step();
    r.set.buildOnly(2, new Set([SMALL]));
    const made = r.draws.length;
    r.work();
    assert.equal(r.woke.n, 0);
    r.set.step();
    assert.equal(r.draws.length, made, 'nothing swapped');
  } finally { r.done(); }
});
