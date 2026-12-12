// Data that has not come blocks a capture; motion alone does not (src/debug/snapshot/readiness.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blocksCapture, pendingWord } from '../src/debug/snapshot/readiness.ts';

test('decorative motion is drawn as it stands', () => {
  for (const w of ['moving: endo-scope', 'moving: chart:trial, card-rail', 'opacity is running on div.dk-card', 'the camera is moving', 'a live strip is still filling', '']) assert.equal(blocksCapture(w), false, w);
});

test('a patient or a number that has not come blocks it, the 12 Dec TIPS candidacy slide among them', () => {
  for (const w of [
    "the figure has not reached the slide's state yet (its labels would print the slide before's patient)", 'the model is morphing', 'no card is up yet',
    'a reading on a card is still "…" (its number has not arrived)', 'fonts are loading', 'a card is leaving', 'the Doppler is acquiring',
    'moving: endo-scope; the model is morphing',
  ]) assert.equal(blocksCapture(w), true, w);
});

test('a card that says it is working its numbers out is not a finished slide', () => {
  assert.equal(pendingWord('[data] Working this out for the patient on screen · HVPG'), 'Working this out for the patient on screen');
  assert.equal(pendingWord('[data] HVPG 14 mmHg'), '');
});

test('the pending words are the charts\' own wait words', async () => {
  const { WAIT_WORDS } = await import('../src/ui/charts/fit.ts');
  const { PENDING_WORDS } = await import('../src/debug/snapshot/readiness.ts');
  assert.ok(PENDING_WORDS.includes(WAIT_WORDS));
});
