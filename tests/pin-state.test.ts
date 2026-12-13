// The snapshot host's idea of whether the model is still on the pinned moment (src/debug/snapshot/pin-state.ts). The sequence that cost his brief capture 122 s of 200 s (13 Dec, build 9ee899b3):
// a slide's own moment is pinned, a parameter button (setParams) is pressed, then the slide's own button is pressed back, which morphs to the SAME state object. It must read as stale.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPinState } from '../src/debug/snapshot/pin-state.ts';

const own = { t: 40 }, other = { t: 41 };

test('a morph back to the very state that is pinned is a move of the model, after a parameter press', () => {
  const p = createPinState();
  p.sent({ type: 'morph', snap: own }); p.pin(own);
  assert.equal(p.stale(), false, 'pinned: nothing has moved');
  assert.equal(p.sent({ type: 'setParams' }), true);
  assert.equal(p.saved, null);
  assert.equal(p.stale(), true, 'a parameter press leaves the pinned moment (saved null)');
  // (the press was waited for with no state to put back: the pin is still the slide's own)
  assert.equal(p.sent({ type: 'morph', snap: own }), true);
  assert.equal(p.saved, own);
  assert.equal(p.pinned, own, 'the same object as the pinned one: identity alone says nothing moved');
  assert.equal(p.stale(), true, 'but the page eased the model off the pin and back: it is put back, not waited for');
  p.pin(own);
  assert.equal(p.stale(), false, 'once put back it is current again');
});

test('a new saved state is stale until it is pinned; a morph the page sends during the host\'s own pin is not covered by it', () => {
  const p = createPinState();
  p.sent({ type: 'morph', snap: own }); p.pin(own);
  p.sent({ type: 'morph', snap: other });
  assert.equal(p.stale(), true);
  p.pin(own);
  assert.equal(p.stale(), true, 'a pin of an older state does not clear a newer one');
  p.pin(other);
  assert.equal(p.stale(), false);
});

test('only what moves the model counts as a move', () => {
  const p = createPinState();
  assert.equal(p.sent({ type: 'perfStats' }), false);
  assert.equal(p.sent({ type: 'run', running: false }), false);
  assert.equal(p.sent({ type: 'run', running: true }), true);
  assert.equal(p.sent({ type: 'breath' }), true);
  assert.equal(p.stale(), false, 'a play or a breath changes nothing saved');
});

test('a morph lands at once under the capture still, and keeps its ease for a learner', async () => {
  const { landedAtOnce } = await import('../src/debug/snapshot/pin-state.ts');
  const m = { type: 'morph', snap: { t: 1 }, ms: 900 } as const;
  assert.deepEqual(landedAtOnce(m, true), { type: 'morph', snap: { t: 1 }, ms: 0 });
  assert.equal(landedAtOnce(m, false), m);
  const other = { type: 'run', running: false } as const;
  assert.equal(landedAtOnce(other, true), other);
  const zero = { type: 'morph', snap: {}, ms: 0 } as const;
  assert.equal(landedAtOnce(zero, true), zero);
});
