// The static renderer's direct apply, its pure part (src/debug/snapshot/static/apply-pos.ts): where the pointer must stand for a compiled state, and that the switch is off by default.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { directPos, atPos, dirTo, setStaticApply, staticApplyOn } from '../src/debug/snapshot/static/apply-pos.ts';

const stops = [{ kind: 'title' }, { kind: 'slide', beats: 2 }, { kind: 'slide', beats: 1 }, { kind: 'check' }];

test('a slide stop and a beat it has give the pointer directly; anything else is null (the walk is the fallback)', () => {
  assert.deepEqual(directPos(stops, 1, 1), { stop: 1, beat: 1 });
  assert.deepEqual(directPos(stops, 2, 0), { stop: 2, beat: 0 });
  assert.equal(directPos(stops, 1, 2), null);
  assert.equal(directPos(stops, 1, -1), null);
  assert.equal(directPos(stops, 0, 0), null);
  assert.equal(directPos(stops, 3, 0), null);
  assert.equal(directPos(stops, 9, 0), null);
  assert.equal(directPos(stops, 1.5, 0), null);
});

test('atPos and dirTo read the pointer the way the store does', () => {
  assert.ok(atPos({ stop: 1, beat: 1 }, { stop: 1, beat: 1 }));
  assert.ok(!atPos({ stop: 1, beat: 0 }, { stop: 1, beat: 1 }));
  assert.equal(dirTo({ stop: 1, beat: 0 }, { stop: 1, beat: 1 }), 1);
  assert.equal(dirTo({ stop: 2, beat: 0 }, { stop: 1, beat: 1 }), -1);
  assert.equal(dirTo({ stop: 1, beat: 1 }, { stop: 1, beat: 0 }), -1);
});

test('the direct apply is off until it is switched on', () => {
  assert.equal(staticApplyOn(), false);
  setStaticApply(true); assert.equal(staticApplyOn(), true);
  setStaticApply(false); assert.equal(staticApplyOn(), false);
});
