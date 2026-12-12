// An animator that keeps its own last time takes the clock's one stall rule through `motionSince`: at 1x a frame counts for at most 100 ms of motion, at the snapshot's 100x for 100 x 100,
// so an ease of a second lands in a frame, not in a hundred (the disease, organs, procedures, probes and names each had `Math.min(100, now - last)` in page time).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clock } from '../src/clock/frame.ts';

test('the first frame is 16 ms, a normal frame is its own length, a stall is cut', () => {
  assert.equal(clock.scale, 1);
  assert.equal(clock.motionSince(1000, -1), 16);
  assert.equal(clock.motionSince(1016, 1000), 16);
  assert.equal(clock.motionSince(5000, 1000), 100, 'a stalled frame is 100 ms of motion at 1x');
  assert.equal(clock.motionSince(900, 1000), 0, 'never backwards');
});

test('at 100x a frame keeps what it really had, up to 100 x the stall cap', () => {
  clock.setScale(100);
  try {
    assert.equal(clock.motionSince(2600, 1000), 1600, 'a 16 ms real frame is 1600 ms of page time and all of it is motion');
    assert.equal(clock.motionSince(60000, 1000), 10000, 'a stall still ends at the cap, scaled');
    assert.equal(clock.motionSince(1000, -1), 16);
  } finally { clock.setScale(1); }
});
