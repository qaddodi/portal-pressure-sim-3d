// A second picture of the slide the page stands on leaves the model where the last pin put it (src/debug/snapshot/held-slide.ts), and puts it back whenever anything could have moved it.
// His d34fa43a brief: every tucked picture paid 5 to 9 ms to put back the state the model already stood on and 25 to 33 ms to wait for the page to be still, which settle does again.
import test from 'node:test';
import assert from 'node:assert/strict';
import { keepsModel, modelWaitsStill, type HeldNow, type HeldSlide } from '../src/debug/snapshot/held-slide.ts';
import { createPinState } from '../src/debug/snapshot/pin-state.ts';

const snap = { t: 40 };
const held: HeldSlide = { key: 'prehepatic/liver/1', moves: 3, snap };
const now = (o: Partial<HeldNow> = {}): HeldNow => ({
  key: 'prehepatic/liver/1', atSlide: true, moves: 3, stale: false, snap, frame: { running: false, t: 40 }, walks: false, ...o,
});

test('the same slide, nothing moved, paused at the pinned moment: kept', () => {
  assert.equal(keepsModel(held, now()), '');
});

test('every way the model could have moved puts it back', () => {
  assert.match(keepsModel(null, now()), /no picture/);
  assert.match(keepsModel(held, now({ key: 'prehepatic/liver/0' })), /another slide or beat/);
  assert.match(keepsModel(held, now({ atSlide: false })), /does not stand/);
  assert.match(keepsModel(held, now({ walks: true })), /procedure step or a time-lapse/);
  assert.match(keepsModel(held, now({ moves: 4 })), /moved the model/);
  assert.match(keepsModel(held, now({ stale: true })), /eased to a saved state/);
  assert.match(keepsModel(held, now({ snap: { t: 40 } })), /no saved state/);
  assert.match(keepsModel(held, now({ snap: null })), /no saved state/);
  assert.match(keepsModel(held, now({ frame: { running: true, t: 40 } })), /running/);
  assert.match(keepsModel(held, now({ frame: { running: false, t: 41 } })), /not at the pinned moment/);
  assert.match(keepsModel(held, now({ frame: null })), /running/);
});

test('driven by the real pin state: a press after the pin is a move, a pause is not', () => {
  const p = createPinState();
  let moves = 0;
  const send = (m: Parameters<typeof p.sent>[0]): void => { if (p.sent(m)) moves++; };
  send({ type: 'morph', snap }); p.pin(snap);
  const h: HeldSlide = { key: 'k', moves, snap: p.saved };
  const at = (): HeldNow => ({ key: 'k', atSlide: true, moves, stale: p.stale(), snap: p.saved, frame: { running: false, t: 40 }, walks: false });
  assert.equal(keepsModel(h, at()), '', 'pinned and untouched');
  send({ type: 'run', running: false });
  assert.equal(keepsModel(h, at()), '', 'a pause is no move');
  send({ type: 'setParams' });
  assert.notEqual(keepsModel(h, at()), '', 'a parameter press is');
});

test('the static apply proves the page still once, in the settle step; the runner page still checks after its pin', () => {
  assert.equal(modelWaitsStill(true), false);
  assert.equal(modelWaitsStill(false), true);
});
