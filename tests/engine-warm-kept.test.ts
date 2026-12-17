// The app's own engine copy keeps a patient's run-in (hales-engine PR 75, merged 10 Dec 2026 on the owner's yes): a patient opened a second time comes back from the state its 40 s
// bedside run-in ended at, to the last bit, and much quicker than the first time. Run against the vendored worker core the page boots (src/engine/hales/host/worker-core.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../src/engine/hales/host/worker-core.js';

test('a patient opened again restores its run-in\'s end, to the last bit, and quicker', async () => {
  const msgs: { type: string; params?: unknown }[] = [];
  const core = createCore((m: { type: string }) => msgs.push(m));
  await core.handle({ type: 'run', running: false });
  const id = 'cirr-comp';
  let t = performance.now();
  await core.handle({ type: 'preset', id });
  const firstMs = performance.now() - t;
  const a = (core.engine() as { snapshot(): Record<string, unknown> }).snapshot();
  await core.handle({ type: 'preset', id: 'healthy', days: 0 });
  t = performance.now();
  await core.handle({ type: 'preset', id });
  const againMs = performance.now() - t;
  const b = (core.engine() as { snapshot(): Record<string, unknown> }).snapshot();
  for (const k of ['P', 'Q', 'V']) assert.deepEqual(b[k], a[k], `${k} as the run-in left it`);
  const loads = msgs.filter((m) => m.type === 'presetLoaded');
  assert.deepEqual(loads.at(-1)!.params, loads[0]!.params, 'the page is told the same patient');
  assert.ok(againMs < firstMs / 2, `again ${againMs.toFixed(0)} ms, first ${firstMs.toFixed(0)} ms`);
  core.dispose();
});

// A baked patient comes with its warm snapshot ({ snap, warm }, made by scripts/bake-patients.mjs): the first switch to it runs no run-in, and lands where a live run-in lands
// (re-audit 10 Dec 2026, A3: the bare snapshot ran the 3,200-step run-in on the first switch). The bare snapshot, the first shape, still loads and runs it.
test('a baked patient with its warm snapshot runs no run-in on its first switch, to the same state', async () => {
  type Eng = { params: { seed: number }; loadPresetSteps(id: string, o: object): Iterable<unknown>; snapshot(): unknown; restore(s: unknown): void };
  const { keptKey } = await import('../src/engine/hales/host/worker-core.js');
  const { bedsideRun } = (await import('../src/engine/hales/host/worker-core.js')) as unknown as { bedsideRun(e: Eng): Iterable<void> };
  const { restingEngine } = (await import('../src/engine/hales/portal/bedside-rest.js')) as unknown as { restingEngine(): Eng };
  const { Engine } = await import('../src/engine/hales/portal/engine.js');
  const id = 'cirr-comp';
  const e = restingEngine(); for (const _ of e.loadPresetSteps(id, {}));
  const snap = e.snapshot(), key = keptKey(id, undefined, e.params.seed);
  const w = restingEngine(); w.restore(snap); for (const _ of bedsideRun(w));
  const warm = w.snapshot();
  const first = async (entry: unknown) => {
    const core = createCore<{ type: string }>(() => {}, { baked: new Map([[key, entry]]) });
    await core.handle({ type: 'run', running: false });
    let steps = 0; const step = Engine.prototype.step; Engine.prototype.step = function (this: unknown, ...a: [number]) { steps++; return step.apply(this, a); };
    // (a load starts from a fresh resting engine, hales-engine PR 108: making one is `fresh` steps of the engine's own constructor, never the run-in's 3,200)
    restingEngine(); const fresh = steps; steps = 0;
    try { await core.handle({ type: 'preset', id }); } finally { Engine.prototype.step = step; }
    const s = (core.engine() as { snapshot(): Record<string, unknown> }).snapshot();
    core.dispose();
    return { steps: steps - fresh, s };
  };
  const live = await first(snap), fast = await first({ snap, warm });
  assert.ok(live.steps >= 3200, `the bare snapshot still runs its run-in (${live.steps} steps)`);
  assert.equal(fast.steps, 0, 'the warm snapshot runs none');
  for (const k of ['P', 'Q', 'V', 't', 'cyc', 'rng']) assert.deepEqual(fast.s[k], live.s[k], `${k} as a live run-in leaves it`);
});
