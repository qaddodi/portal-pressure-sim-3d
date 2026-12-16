// The IR TIPS preview slider shows the engine's own PPG for the diameter tried, never a number worked out in the view (review 16 Dec INST-01; his go 16 Dec).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { previewKey, previewName, previewPatch } from '../src/ui/tests/ir/preview-model.ts';

const answer = (ppg: number) => ({ base: { ppg: 9.04 }, rx: { ppg } }) as never;

test('the shown number is the engine answer to one decimal, whatever it is', () => {
  for (const v of [3.04, 6.25, 11.96, 14]) assert.equal(previewName(true, answer(v)), `Preview PPG ${v.toFixed(1)} mmHg`);
});
test('no answer yet, or no diameter tried: no number is shown', () => {
  assert.equal(previewName(true, null), 'Preview PPG …');
  assert.equal(previewName(true, { base: {}, rx: {} } as never), 'Preview PPG …');
  assert.equal(previewName(false, answer(5)), 'Preview diameter');
});
test('the question changes only the diameter of the stent as it is', () => {
  assert.deepEqual(previewPatch('tips', { tips: { on: true, d: 8, x: 1 }, other: 2 }, 10), { tips: { on: true, d: 10, x: 1 } });
  assert.notEqual(previewKey('p', 'tips', 8), previewKey('p', 'tips', 10));
});
