// 12 Dec 100-slide run, Lobule 2: the still check waited 380 ms on "moving: lobule-captions". The lobule's and the circuit's names solve in a job of their own, which ran at
// SOLVE_BUDGET_MS a frame whatever share the snapshot had asked for (setLabelsShare), so a placement LabelLayer makes in one frame took many software-GPU frames there.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { captionsShareMs, setLabelsShare, SOLVE_BUDGET_MS } from '../src/scene/labels/ride.ts';

test('the caption layers take the share a snapshot asks for, and their usual 3 ms otherwise', () => {
  assert.equal(captionsShareMs(), SOLVE_BUDGET_MS);
  setLabelsShare(250);
  try { assert.equal(captionsShareMs(), 250); } finally { setLabelsShare(0); }
  assert.equal(captionsShareMs(), SOLVE_BUDGET_MS, 'put back');
  for (const f of ['src/scene/lobule/LobuleCaptions.tsx', 'src/scene/circuit/CircuitCaptions.tsx']) {
    const s = readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
    assert.ok(s.includes('job.run(captionsShareMs())'), `${f} runs its job on the share`);
    assert.ok(!s.includes('job.run()'), `${f} has no job on the fixed budget`);
  }
});
