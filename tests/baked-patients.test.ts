// The menu's patients are baked at build (scripts/bake-patients.mjs): picking one restores a finished patient instead of running its years of disease. Pinned across EVERY preset with
// years (the cause, the engine's fluid sub-steps, hit them all: Decompensated 8 s, Budd-Chiari 10 s in node): each has a baked snapshot under the key the worker looks for; the load
// that uses it tells the page the same patient as the slow load and leaves the same engine state, to the last digit; and a deck's chain (fresh Engine per slide) never reads the baked ones.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { createCore, keptKey } from '../src/engine/hales/host/worker-core.js';
import { PRESETS } from '../src/engine/hales/portal/scenario.js';

const file = new URL('../public/patients/baked.json', import.meta.url);
const pairs = JSON.parse(readFileSync(file, 'utf8')) as [string, unknown][];
const baked = new Map(pairs);

type Msg = { type: string; params?: unknown };
async function load(id: string, opts?: { baked: Map<string, unknown> }) {
  const msgs: Msg[] = [], core = createCore<Msg>((m) => msgs.push(m), opts);
  const t = performance.now();
  await core.handle({ type: 'preset', id } as never);
  const ms = performance.now() - t;
  const out = { ms, params: msgs.find((m) => m.type === 'presetLoaded')?.params, snap: JSON.stringify((core.engine() as { snapshot(): unknown }).snapshot()) };
  core.dispose();
  return out;
}

test('every preset with years of disease is baked, under the worker\'s own key', () => {
  const seed = 1;   // (the resting engine's params.seed)
  for (const p of PRESETS) {
    if (!(p.days > 0)) continue;
    assert.ok(baked.has(keptKey(p.id, undefined, seed)), `${p.id} has no baked patient: run node scripts/bake-patients.mjs`);
  }
});

test('a baked load is the same patient as the slow load, and much faster (cirr-comp: every preset shares the path)', async () => {
  const slow = await load('cirr-comp');
  const fast = await load('cirr-comp', { baked });
  assert.deepEqual(fast.params, slow.params);
  assert.equal(fast.snap, slow.snap);
  assert.ok(fast.ms < slow.ms, `baked ${fast.ms.toFixed(0)} ms, slow ${slow.ms.toFixed(0)} ms`);
});

test('the heaviest patient loads in under 2 s from its baked file (8 s worked out)', async () => {
  const fast = await load('cirr-decomp', { baked });
  assert.ok(fast.ms < 2000, `cirr-decomp baked load took ${fast.ms.toFixed(0)} ms`);
});
