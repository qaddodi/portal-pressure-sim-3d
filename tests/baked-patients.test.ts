// The menu's patients are baked at build (scripts/bake-patients.mjs): picking one restores a finished patient instead of running its years of disease. Pinned across EVERY preset with
// years (the cause, the engine's fluid sub-steps, hit them all: Decompensated 8 s, Budd-Chiari 10 s in node): each has a baked snapshot under the key the worker looks for; the load
// that uses it tells the page the same patient as the slow load and leaves the same engine state, to the last digit; and a deck's chain (fresh Engine per slide) never reads the baked ones.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { createCore, keptKey } from '../src/engine/hales/host/worker-core.js';
import { PRESETS } from '../src/engine/hales/portal/scenario.js';
import { Engine } from '../src/engine/hales/portal/engine.js';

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

test('a baked load is the same patient as the slow load, runs no run-in, and is much faster (cirr-comp: every preset shares the path)', async () => {
  const slow = await load('cirr-comp');
  // (a baked entry is { snap, warm }: the run-in is made at build time, hales-engine worker-core.js; the first switch to a baked patient ran 3,200 steps before, 10 Dec re-audit A3)
  const entry = baked.get(keptKey('cirr-comp', undefined, 1)) as { snap?: unknown; warm?: unknown };
  assert.ok(entry && entry.snap && entry.warm, 'the baked entry carries its snapshot and its warm snapshot');
  let steps = 0; const step = Engine.prototype.step; Engine.prototype.step = function (this: unknown, ...a: [number]) { steps++; return step.apply(this, a); };
  let fast: Awaited<ReturnType<typeof load>>;
  try { fast = await load('cirr-comp', { baked }); } finally { Engine.prototype.step = step; }
  assert.deepEqual(fast.params, slow.params);
  // (only the shown means' breath window starts over, a few 1e-5 mmHg: engine-warm-kept.test.ts; the pressures, flows and volumes are the run-in's own, to the last bit)
  const a = JSON.parse(fast.snap) as Record<string, unknown>, b = JSON.parse(slow.snap) as Record<string, unknown>;
  for (const k of ['P', 'Q', 'V', 't', 'cyc', 'rng']) assert.deepEqual(a[k], b[k], `${k}: the live run-in's, to the last bit`);
  // (the core's resting engine and the load's fresh one, hales-engine PR 108, are 150 steps each, the engine constructor's own; the run-in is 3,200)
  assert.ok(steps < 1000, `a baked patient runs no run-in (${steps} steps; the resting engines' own few are not it)`);
  assert.ok(fast.ms < slow.ms, `baked ${fast.ms.toFixed(0)} ms, slow ${slow.ms.toFixed(0)} ms`);
});

test('the heaviest patient loads in under 2 s from its baked file (8 s worked out)', async () => {
  const fast = await load('cirr-decomp', { baked });
  assert.ok(fast.ms < 2000, `cirr-decomp baked load took ${fast.ms.toFixed(0)} ms`);
});
