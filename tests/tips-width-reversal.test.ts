// The cause of the rise the fine sweep found, kept as a guard (green): the portal gradient rose with the stent only where the hepatic arterial buffer was opening the artery and the portal blood into the liver
// was falling. With the buffer off, none of these patients rises at any width from 3 to 12 mm. Since the engine's bufferLoss (hales-engine PR 107, his pick B, 16 Dec 2026) the gradient no longer rises
// anywhere (the law files), so the "wherever it rises" test below has nothing left to check on the default patient; it stays for a future engine that brings the rise back.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rises, sweepTips } from './tips-width-sweep.ts';

const RISE_TOLERANCE = 0.001;   // mmHg, as in the sweep files
const STEP = 0.05;
const PATIENTS = ['healthy', 'cirr-comp', 'csph', 'sos'];

for (const id of PATIENTS) {
  test(`${id}: with the buffer off the gradient does not rise as the TIPS widens (3 to 12 mm)`, () => {
    const rows = sweepTips(id, 3, 12, STEP, { habrStrength: 0 });
    assert.ok(rows.every((r) => r.converged), `${id}: every state settled`);
    assert.deepEqual(rises(rows, RISE_TOLERANCE), [], `${id}: no rise`);
  });
}

test('csph: wherever the gradient rises with the stent, the buffer gain is rising and the portal blood into the liver falling in that step', () => {
  const rows = sweepTips('csph', 3, 12, STEP);
  assert.ok(rows.every((r) => r.converged), 'every state settled');
  for (const r of rises(rows, RISE_TOLERANCE)) {
    assert.ok(r.habrTo > r.habrFrom, `${r.from} to ${r.to} mm: the artery's gain rises (${r.habrFrom.toFixed(2)} to ${r.habrTo.toFixed(2)})`);
    assert.ok(r.preRTo < r.preRFrom, `${r.from} to ${r.to} mm: the portal blood into the right lobe falls (${r.preRFrom.toFixed(2)} to ${r.preRTo.toFixed(2)} mL/s)`);
  }
});
