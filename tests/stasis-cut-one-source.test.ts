// Portal "Stasis" is near-zero flow only; a slow vein that still moves reads "Slow" (Mohammad, 4 Dec 2026, TIPS Doppler 8: the left portal vein at 8.5 cm/s read "Stasis";
// his pick: Stasis under 5 cm/s). The cut is one number, the engine's FLOW_CUTS.stasis, and every place that names stasis reads it: judgeFlow (Doppler reading, figure labels,
// Details sentence, screen-reader caption), the summary table's PV velocity mark, the Tests dock's portal flow tile, the vessel smoke shader and the talks' {fact} for the cut.
// Node only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { FLOW_CUTS } from '../src/engine/hales/portal/flow-cuts.js';
import { judgeFlow, PROBE_NORMAL } from '../src/scene/lenses/vel-normal.copied.js';
import { RATE, SCALE } from '../src/ui/deck/from2d/table-marks.js';
import { TILES } from '../src/ui/tests/copied/dock-tiles.copied.js';
import { factValue } from '../src/clinical/facts.ts';
import { FIGURES } from '../src/clinical/figures.ts';

const VELS = [0.5, 1.5, 3, 4.9, 5, 5.1, 6, 8.5, 9, 12, 14.9, 15, 15.5, 16, 30];
const PV = PROBE_NORMAL.PV_TRUNK as [number, number];

test('the stasis cut is under 5 cm/s, and 8.5 cm/s reads slow, not stasis', () => {
  assert.equal(FLOW_CUTS.stasis, 5);
  assert.ok(FLOW_CUTS.stasisOff > FLOW_CUTS.stasis, 'the event clears above the cut (hysteresis)');
  const j = judgeFlow(8.5, null, PV);
  assert.equal(j.stasis, false);
  assert.equal(j.word, 'slow');
});

test('judgeFlow and the summary table switch to stasis at the same velocity', () => {
  for (const v of VELS) {
    const j = judgeFlow(v, null, PV);
    const table = String(RATE.pvVel(v)[1]);
    const want = v < FLOW_CUTS.none ? 'none' : v < FLOW_CUTS.stasis ? 'stasis' : v < PV[0] ? 'slow' : 'normal';
    assert.equal(j.word, want, `judgeFlow at ${v} cm/s`);
    if (v >= FLOW_CUTS.none) assert.equal(table, want === 'stasis' ? 'Stasis' : want === 'slow' ? 'Slow' : 'Normal', `table at ${v} cm/s`);
  }
});

// The Slow cut is the talks' normal floor (velocity.ge-16-cms; his OK for the model, 20 Dec; it was 15): the Doppler's portal range, the summary table, the dock tile and the curve chart's line read it.
test('the main portal vein reads Slow under the talks\' normal floor, everywhere', () => {
  const floor = factValue('velocity.ge-16-cms');
  assert.equal(floor, 16);
  assert.equal(PV[0], floor, 'the Doppler and the velocity map (PROBE_NORMAL)');
  assert.ok((SCALE as Record<string, [number, number, number[]]>).pvVel[2].includes(floor), 'the curve chart and the table bar draw the cut');
  const tile = (TILES as { id: string; s?: (v: number, m: object) => string }[]).find((t) => t.id === 'pvflow')!;
  for (const [v, word] of [[15.5, 'Slow'], [16.5, 'Normal']] as const) {
    assert.equal(judgeFlow(v, null, PV).word, word.toLowerCase(), `judgeFlow at ${v}`);
    assert.equal(String(RATE.pvVel(v)[1]), word, `table at ${v}`);
    assert.equal(tile.s!(1, { pvVel: v }), word, `dock tile at ${v}`);
  }
});

// The 15 cm/s facts are Stine's and Zocco's PVT risk cut-off, cited in the talks; the app's own screens (About, tiles, Doppler) describe the model's mark, which is 16.
test('no app screen outside the talks cites the PVT risk cut-off as the model\'s Slow mark', () => {
  const bad: string[] = [];
  const walk = (d: string) => { for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) walk(p); else if (/\.(ts|tsx|js)$/.test(n)) readFileSync(p, 'utf8').split('\n').forEach((line, i) => { if (/(velocity|flow)\.lt-15-cms/.test(line)) bad.push(`${p}:${i + 1}`); }); } };
  for (const d of ['src/ui', 'src/scene']) walk(d);
  assert.deepEqual(bad, []);
});

test('the talks\' stasis figure is the engine cut', () => {
  const f = (FIGURES as Record<string, { value: unknown; text: string }>)[`velocity.lt-${FLOW_CUTS.stasis}-cms`];
  assert.ok(f, 'a {fact:velocity.lt-<cut>-cms} exists for the cut');
  assert.equal(f.value, FLOW_CUTS.stasis);
  assert.equal(f.text, `<${FLOW_CUTS.stasis} cm/s`);
  assert.ok(!('velocity.lt-9-cms' in FIGURES), 'the old 9 cm/s fact is gone');
});

// No code outside the engine writes the stasis cut as a bare number: a line that names stasis (or the stagnant smoke) and compares a velocity to a literal is a second source.
test('no source outside the engine hard-codes the stasis cut', () => {
  const files: string[] = [];
  const walk = (d: string) => { for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) { if (p !== join('src', 'engine')) walk(p); } else if (/\.(ts|tsx|js)$/.test(n) && !/generated/.test(n)) files.push(p); } };
  walk('src');
  const bad: string[] = [];
  for (const f of files) {
    readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
      if (/vel[A-Za-z]*\(?[^)]*\)?\)?\s*<\s*\d+(\.\d+)?\s*\?\s*'Stasis'/.test(line) || /(?<!Math\.)abs\(vel\)\s*<\s*\d+\.\d+\)/.test(line) || /stasis \d+ cm\/s/i.test(line)) bad.push(`${f}:${i + 1}`);
    });
  }
  assert.deepEqual(bad, []);
});
