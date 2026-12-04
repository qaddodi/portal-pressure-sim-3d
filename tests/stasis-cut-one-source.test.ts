// Portal "Stasis" is near-zero flow only; a slow vein that still moves reads "Slow" (Mohammad, 4 Dec 2026, TIPS Doppler 8: the left portal vein at 8.5 cm/s read "Stasis";
// his pick: Stasis under 5 cm/s). The cut is one number, the engine's FLOW_CUTS.stasis, and every place that names stasis reads it: judgeFlow (Doppler reading, figure labels,
// Details sentence, screen-reader caption), the summary table's PV velocity mark, the Tests dock's portal flow tile, the vessel smoke shader and the talks' {fact} for the cut.
// Node only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { FLOW_CUTS } from '../src/engine/hales/portal/flow-cuts.js';
import { judgeFlow } from '../src/scene/lenses/vel-normal.copied.js';
import { RATE } from '../src/ui/deck/from2d/table-marks.js';
import { FIGURES } from '../src/clinical/figures.ts';

const VELS = [0.5, 1.5, 3, 4.9, 5, 5.1, 6, 8.5, 9, 12, 14.9, 15, 30];

test('the stasis cut is under 5 cm/s, and 8.5 cm/s reads slow, not stasis', () => {
  assert.equal(FLOW_CUTS.stasis, 5);
  assert.ok(FLOW_CUTS.stasisOff > FLOW_CUTS.stasis, 'the event clears above the cut (hysteresis)');
  const j = judgeFlow(8.5, null, [15, 40]);
  assert.equal(j.stasis, false);
  assert.equal(j.word, 'slow');
});

test('judgeFlow and the summary table switch to stasis at the same velocity', () => {
  for (const v of VELS) {
    const j = judgeFlow(v, null, [15, 40]);
    const table = String(RATE.pvVel(v)[1]);
    const want = v < FLOW_CUTS.none ? 'none' : v < FLOW_CUTS.stasis ? 'stasis' : v < 15 ? 'slow' : 'normal';
    assert.equal(j.word, want, `judgeFlow at ${v} cm/s`);
    if (v >= FLOW_CUTS.none) assert.equal(table, want === 'stasis' ? 'Stasis' : want === 'slow' ? 'Slow' : 'Normal', `table at ${v} cm/s`);
  }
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
