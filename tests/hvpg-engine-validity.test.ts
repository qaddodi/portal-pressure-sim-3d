// Whether a patient's HVPG can be measured is the ENGINE's verdict, never the page's (6 Dec 2026, hales-engine PR 35: engine.js hvpgTrue, metrics and fingerprint hvpgValid,
// hvpgReason, hvpgCaveat, hvpgVein). Until then the app guessed it from the parameters (the right hepatic vein's clot at 0.8, pressure-cuts.js hvBlocked) and the two could disagree:
// with only the right vein shut the engine reads the middle one, and the app still printed "Not measurable". The rule, held for every path rather than one surface:
//   1. No file of the app decides it: the lint rule hv-blocked-direct (scripts/lint-rules.mjs, tests/lint-rules.test.ts) fails any file that imports or calls the engine's parameter
//      rules (hvBlocked, hvMeasure); the retired guesses (hvpgBlockedBy, presetBlocked, flagFp, flagStep) are gone from engine/hv-flag.ts, so the typecheck fails any caller.
//      (The TIPS route's own check, the right vein's patency its tract is made through, is another question and the one allowed hvMeasure.)
//   2. Every state the page takes from the engine carries the verdict: the worker's fingerprint of every preset has hvpgValid equal to the engine's own metrics.
//   3. Where the old guess and the engine part, the page follows the engine: a right vein alone shut is measurable (the middle vein is read); all three shut is not.
//   4. The menu's patient snapshots carry the engine's verdict for every preset, so the chips say "not measurable" exactly where the engine does.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../src/engine/hales/host/worker-core.js';
import { PRESETS, defaultParams } from '../src/engine/hales/portal/scenario.js';
import { Engine } from '../src/engine/hales/portal/engine.js';
import { computeMetrics } from '../src/engine/hales/portal/metrics.js';
import { hvpgNotMeasurable } from '../src/engine/hv-flag.ts';
import { SNAPSHOTS } from '../src/ui/menu/snapshots.copied.js';

const metricsOf = (params: unknown) => computeMetrics(new Engine({ params } as never)) as { hvpgValid?: boolean; hvpgReason?: string | null };
async function fps(steps: object[]): Promise<Record<string, unknown>[]> {
  const out: Record<string, unknown>[] = [];
  const core = createCore((m: { type: string; i?: number; fp?: Record<string, unknown> }) => { if (m.type === 'seqStep') out[m.i!] = m.fp!; });
  core.handle({ type: 'run', running: false });
  await core.handle({ type: 'sequence', steps, reqId: 1 });
  core.dispose();
  return out;
}

test('every preset: the worker\'s fingerprint carries the engine\'s own verdict, and the menu\'s snapshot says the same', async () => {
  const list = PRESETS as { id: string; apply?: (p: unknown) => unknown }[];
  const got = await fps(list.map((p) => ({ preset: p.id })));
  let invalid = 0;
  list.forEach((p, i) => {
    const fp = got[i]!, m = metricsOf(p.apply ? p.apply(defaultParams()) : defaultParams());
    assert.equal(typeof fp.hvpgValid, 'boolean', `${p.id}: the fingerprint carries hvpgValid`);
    assert.equal(hvpgNotMeasurable(fp), m.hvpgValid === false, `${p.id}: the page reads the engine's verdict (fingerprint ${fp.hvpgValid}, metrics ${m.hvpgValid})`);
    const snap = (SNAPSHOTS as Record<string, { fp?: Record<string, unknown> }>)[p.id];
    if (snap) assert.equal(hvpgNotMeasurable(snap.fp), m.hvpgValid === false, `${p.id}: the menu's snapshot disagrees with the engine`);
    if (m.hvpgValid === false) { invalid++; assert.equal(fp.hvpgReason, m.hvpgReason, `${p.id}: the reason rides with it`); }
  });
  assert.ok(invalid >= 1, 'Budd-Chiari is among them');
  assert.ok(hvpgNotMeasurable(got[list.findIndex((p) => p.id === 'budd-chiari')]), 'Budd-Chiari: not measurable');
});

test('where the old guess and the engine part, the page follows the engine', async () => {
  const [rOnly, all] = await fps([
    { preset: 'cirrhosis', params: { thrombus: { RHV_IVC: 1 } } },
    { preset: 'cirrhosis', params: { thrombus: { RHV_IVC: 1, MHV_IVC: 1, LHV_IVC: 1 } } },
  ]);
  // (the right vein alone shut: the guess said "Not measurable"; the engine reads the middle vein)
  assert.equal(rOnly!.hvpgValid, true, 'the engine reads another vein');
  assert.equal(rOnly!.hvpgVein, 'M');
  assert.equal(hvpgNotMeasurable(rOnly), false);
  assert.equal(all!.hvpgValid, false);
  assert.equal(hvpgNotMeasurable(all), true);
});
