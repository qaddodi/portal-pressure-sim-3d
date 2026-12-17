// 16 Dec 2026: two checkouts of the app drew the same patient with readings 0.1 apart (LPV 21.1 and 21.2, Varices 17.8 and 17.9) from the same code and the same baked patients. Cause: the engine host
// loaded a preset ON the engine that had been running (the dev page, and any live load, does not read public/patients/baked.json), and a load does not rebuild the solver's starting pressures, the shown
// means or the vitals' filters, so the patient came out up to 6e-3 mmHg different by how long the page had run first. Fixed in the engine (hales-engine PR 108: a load starts from restingEngine, the build's
// own start). This pins it here, on the copy this app runs: a patient picked after the page ran is the patient picked on a fresh one, and both are the patient the build bakes (scripts/bake-patients.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';

const host: Record<string, unknown> = await import('../src/engine/hales/host/worker-core.js');
const createCore = host.createCore as (post: (m: { type: string; D?: number[] }) => void) => { handle(m: object): Promise<void>; engine(): { snapshot(): unknown }; dispose(): void };
const bedsideRun = host.bedsideRun as (e: unknown) => Iterable<void>;
const { restingEngine } = await import('../src/engine/hales/portal/bedside-rest.js');
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** The state and drawn widths a load leaves after the page ran `ranMs` as the healthy patient (the page's own messages: run on, run off, pick). */
async function loaded(id: string, ranMs: number): Promise<{ snap: Record<string, unknown>; D: number[] }> {
  const frames: { D: number[] }[] = [];
  const core = createCore((m) => { if (m.type === 'frame') frames.push(m as { D: number[] }); });
  if (ranMs) { await core.handle({ type: 'run', running: true }); await sleep(ranMs); }
  await core.handle({ type: 'run', running: false });
  await core.handle({ type: 'preset', id, reqId: 1 });
  await core.handle({ type: 'run', running: false });
  const out = { snap: JSON.parse(JSON.stringify(core.engine().snapshot())) as Record<string, unknown>, D: Array.from(frames[frames.length - 1]!.D) };
  core.dispose();
  return out;
}
/** What the build bakes for a preset (`warm`: the load on a resting engine, then its 40 s run-in): scripts/bake-patients.mjs. */
function baked(id: string): Record<string, unknown> {
  const e = restingEngine(); for (const _ of e.loadPresetSteps(id, {}));
  const w = restingEngine(); w.restore(e.snapshot()); for (const _ of bedsideRun(w));
  return JSON.parse(JSON.stringify(w.snapshot())) as Record<string, unknown>;
}

for (const id of ['postprandial', 'cirr-comp']) {
  test(`${id}: picked after the page ran for 2 s it is the patient picked at once, and the one the build bakes`, async () => {
    const a = await loaded(id, 0), b = await loaded(id, 2000), bk = baked(id);
    assert.deepEqual(b.D, a.D, 'the drawn widths do not depend on how long the page ran');
    for (const k of ['P', 'Q', 'V', 't', 'cyc']) {
      assert.deepEqual(b.snap[k], a.snap[k], `${k}: the same after a page that ran`);
      assert.deepEqual(a.snap[k], bk[k], `${k}: the same as the baked patient`);
    }
  });
}

test('two bakes of a patient on resting engines are the same bytes', () => {
  assert.equal(JSON.stringify(baked('cirr-comp')), JSON.stringify(baked('cirr-comp')));
});
