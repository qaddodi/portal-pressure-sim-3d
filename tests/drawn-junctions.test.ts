// The drawing keeps the right hepatic vein's cut where the owner approved it (8 Dec 2026, Mohammad: "Just revert to how it was before all this stupid re weld"), whatever the engine's
// RHV_T share is for the pressures (0.95 since hales-engine PR 68). src/scene/drawn-junctions.ts is the one place the drawing's shares live. Run: node --test tests/drawn-junctions.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { JUNCTION_ROWS } from '../src/engine/hales/portal/topology.js';
import { DRAWN_AT, DRAWN_ROWS, DRAWN_CHAINS } from '../src/scene/drawn-junctions.ts';
import { MAP_JUNCTIONS } from '../src/scene/circuit/junction-cuts.ts';
import { JNODE } from '../src/scene/anatomy/placed-network.ts';

test('the drawing cuts the right hepatic vein at 0.529 (as before 2ed72b081) while the engine keeps 0.95 for the pressures; every other junction is the engine\'s own', () => {
  assert.equal(DRAWN_AT.RHV_T, 0.529);
  assert.equal(JUNCTION_ROWS.find((r) => r.node === 'RHV_T')!.at, 0.95, 'the pressures keep the stent ending at the cava');
  assert.equal(DRAWN_ROWS.find((r) => r.node === 'RHV_T')!.at, 0.529);
  for (const r of JUNCTION_ROWS) if (r.node !== 'RHV_T') assert.equal(DRAWN_ROWS.find((d) => d.node === r.node)!.at, r.at, r.node);
  assert.equal(DRAWN_CHAINS.find((c) => c.nodes.includes('RHV_T'))!.at[0], 0.529);
  assert.equal(JNODE.get('RHV_T')!.at, 0.529, 'the Anatomy places it there');
  assert.ok(Math.abs(MAP_JUNCTIONS.get('RHV_T')!.table - 0.529) < 1e-9, 'the map cuts it there');
});

test('nothing under src/scene reads the engine\'s junction shares to draw: only drawn-junctions.ts imports JUNCTION_ROWS or JUNCTION_CHAINS', () => {
  const hits: string[] = [];
  const walk = (d: string): void => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (/\.(ts|js)$/.test(f) && /\bJUNCTION_(ROWS|CHAINS)\b/.test(readFileSync(p, 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, ''))) hits.push(p); } };
  walk(new URL('../src/scene', import.meta.url).pathname);
  assert.deepEqual(hits.map((h) => h.replace(/.*src\/scene\//, '')), ['drawn-junctions.ts']);
});
