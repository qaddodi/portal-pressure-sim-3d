import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bakedGate, readsBaked } from '../src/engine/baked-gate.ts';
import { PRESETS } from '../src/engine/hales/portal/scenario.js';

// Audit 10 Dec, 1.4.3: every message from the first preset on waited for patients/baked.json, so the healthy patient each visit opens with (never baked) waited for a fetch it
// does not use. Now only a preset the build bakes waits, and once one waits the rest queue behind it in order.
const days = (id: string): number => (PRESETS as { id: string; days?: number }[]).find((p) => p.id === id)?.days ?? 0;
type M = { type: string; id?: string; days?: number; n?: number };

test('which loads read the bake: a preset with years of disease and no days of its own (bake-patients.mjs keys)', () => {
  assert.equal(readsBaked({ type: 'preset', id: 'healthy' }, days), false);
  assert.equal(readsBaked({ type: 'preset', id: 'cirr-decomp' }, days), true);
  assert.equal(readsBaked({ type: 'preset', id: 'cirr-decomp', days: 30 }, days), false, 'its own days: not the baked key');
  assert.equal(readsBaked({ type: 'params' }, days), false);
  // a deck's chain and presetMetrics restore a baked patient too (hales-engine PR 103), so a second engine's first message, a chain, starts the fetch and waits for it
  assert.equal(readsBaked({ type: 'sequence', steps: [{ preset: 'healthy' }, { params: {} }] }, days), false, 'a chain of no baked patient');
  assert.equal(readsBaked({ type: 'sequence', steps: [{ params: {} }, { preset: 'cirr-decomp' }] }, days), true);
  assert.equal(readsBaked({ type: 'sequence', steps: [{ preset: 'cirr-decomp', presetDays: 30 }] }, days), false, 'a preset with days of its own is simulated');
  assert.equal(readsBaked({ type: 'sequence', steps: null }, days), false);
  assert.equal(readsBaked({ type: 'presetMetrics', ids: ['healthy', 'budd-chiari'] }, days), true);
  assert.equal(readsBaked({ type: 'presetMetrics', ids: ['healthy'] }, days), false);
});

test('healthy runs at once while the file is fetched; a baked preset waits for it and everything after it keeps its order', async () => {
  const ran: string[] = [];
  let open!: () => void; const file = new Promise<void>((r) => { open = r; });
  let fetched = 0;
  const route = bakedGate<M>((m) => { ran.push(`${m.type}:${m.id ?? m.n}`); }, () => { fetched++; return file; }, (m) => readsBaked(m, days), (m) => m.type === 'preset');
  route({ type: 'preset', id: 'healthy' }); route({ type: 'params', n: 1 });
  assert.deepEqual(ran, ['preset:healthy', 'params:1'], 'not held for the file'); assert.equal(fetched, 1);
  route({ type: 'preset', id: 'cirr-decomp' }); route({ type: 'params', n: 2 }); route({ type: 'preset', id: 'healthy' });
  assert.deepEqual(ran, ['preset:healthy', 'params:1'], 'the baked one waits, and what came after it waits behind it');
  open(); await file; for (let i = 0; i < 5; i++) await Promise.resolve();
  assert.deepEqual(ran, ['preset:healthy', 'params:1', 'preset:cirr-decomp', 'params:2', 'preset:healthy']);
  route({ type: 'preset', id: 'cirr-comp' });
  assert.equal(ran.at(-1), 'preset:cirr-comp', 'the file is in: no more waiting'); assert.equal(fetched, 1);
});
