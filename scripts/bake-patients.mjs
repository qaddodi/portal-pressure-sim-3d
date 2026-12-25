#!/usr/bin/env node
// Bakes the patients the menu loads (every preset with years of disease) into public/patients/baked.json at BUILD time, so picking Decompensated cirrhosis restores a finished
// patient (and its 40 s bedside run-in) instead of running 540 simulated days (8 s in node since the engine's kidney layer, PR 52: 12 fluid sub-steps a day with ascites, each one 10 solves of the whole network).
// Made on restingEngine(), the engine the live load starts from, with the engine's own loadPresetSteps, and keyed with its keptKey: createCore({ baked }) restores it exactly as it
// restores a patient it kept itself (engine test/baked-presets.mjs: the same snapshot, to the last digit). Skipped when its signature (this script + the engine files it imports) is unchanged;
// the old file is deleted first, so a failed bake leaves none and the page loads patients the slow way.
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { bakeSig, isCurrent, writeSig } from './bake-sig.mjs';

const out = fileURLToPath(new URL('../public/patients/baked.json', import.meta.url));
const sig = bakeSig(fileURLToPath(import.meta.url));
if (!process.argv.includes('--force') && isCurrent([out], sig)) { console.log('baked patients: unchanged since the last bake (signature), skipped'); process.exit(0); }
for (const f of [out, `${out}.sig`]) if (existsSync(f)) rmSync(f);
// (worker-core.d.ts leaves bedsideRun out; the .js exports it from patients.js)
const { keptKey, bedsideRun } = /** @type {typeof import('../src/engine/hales/host/worker-core.js') & { bedsideRun: (engine: object) => Iterable<unknown> }} */ (
  /** @type {unknown} */ (await import('../src/engine/hales/host/worker-core.js')));
const { restingEngine } = await import('../src/engine/hales/portal/bedside-rest.js');
const { PRESETS } = await import('../src/engine/hales/portal/scenario.js');

const t = Date.now(), pairs = [];
for (const p of PRESETS) {
  if (!(p.days > 0)) continue;   // (healthy and the acute ones load in no time; 'healthy' is the resting engine itself)
  const e = restingEngine();
  for (const _ of e.loadPresetSteps(p.id, {}));   // (the worker's own call: loadPresetKept)
  const snap = e.snapshot(), key = keptKey(p.id, undefined, /** @type {{ seed: number }} */ (e.params).seed);
  // The 40 s bedside run-in too (hales-engine worker-core.js: a baked entry is `{ snap, warm }`): the live load restores `snap` into its resting engine and runs it, so this does the same, and the first
  // switch to the patient runs no run-in (re-audit 10 Dec 2026, A3: 462 ms and 3,200 steps for Decompensated, paid on the first switch to each baked patient).
  const w = restingEngine(); w.restore(snap);
  for (const _ of bedsideRun(w));
  pairs.push([key, { snap, warm: w.snapshot() }]);
}
mkdirSync(fileURLToPath(new URL('../public/patients/', import.meta.url)), { recursive: true });
const text = JSON.stringify(pairs);
writeFileSync(out, text);
writeSig([out], sig);
console.log(`baked patients: ${pairs.length} patients, ${(text.length / 1024).toFixed(0)} kB, ${((Date.now() - t) / 1000).toFixed(1)} s`);
process.exit(0);
