// Help › Touch says what the figure does (07-interactions I-06): a finger pans, two fingers turn, the turn springs home on its own, the laser is any touch device's, and the
// Pencil is a finger. The times are the gesture table's, so the words and the recognisers cannot drift apart.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TOUCH_GESTURES } from '../src/ui/shell/touch-gestures.ts';
import { HOLD_MS, TURN_HOME_MS } from '../src/ui/surface/gesture.ts';

const row = (how: RegExp) => TOUCH_GESTURES.find((r) => how.test(r.how))!;
const sec = (ms: number) => `${(ms / 1000).toFixed(1)} s`;

test('one finger pans, two fingers turn, and the turn returns home after the shared delay', () => {
  assert.match(row(/^Drag$/).what, /Pans/);
  const two = row(/two fingers/i);
  assert.match(two.what, /Turns/); assert.ok(two.what.includes(sec(TURN_HOME_MS)));
  assert.match(row(/^Pinch$/).what, /Zooms/);
});
test('a held finger that lifts opens the card, after the shared hold', () => {
  assert.ok(row(/then lift/).how.includes(sec(HOLD_MS)));
});
test('the laser is any touch screen\'s, and the Pencil is a finger', () => {
  assert.ok(!row(/presenting/).what.includes('iPad'));
  assert.ok(row(/Apple Pencil/).what.includes('finger'));
});
