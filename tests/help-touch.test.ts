// Help › Touch says what the figure does (07-interactions I-06): a finger turns, a held finger pans, the turn springs home on its own, the laser is any touch device's, and the
// Pencil is a finger. The times are the gesture table's, so the words and the recognisers cannot drift apart.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TOUCH_GESTURES } from '../src/ui/shell/touch-gestures.ts';
import { HOLD_MS, TURN_HOME_MS } from '../src/ui/surface/gesture.ts';

const row = (how: RegExp) => TOUCH_GESTURES.find((r) => how.test(r.how))!;
const sec = (ms: number) => `${(ms / 1000).toFixed(1)} s`;

test('a drag turns and returns home after the shared delay', () => {
  assert.ok(row(/^Drag$/).what.includes(sec(TURN_HOME_MS))); assert.match(row(/^Drag$/).what, /Turns/);
});
test('a hold or two fingers pan', () => {
  const hold = row(/^Hold still/);
  assert.ok(hold.how.includes(sec(HOLD_MS)));
  assert.match(hold.what, /Pans/); assert.match(row(/^Two fingers/).what, /pan/);
});
test('the laser is any touch screen\'s, and the Pencil is a finger', () => {
  assert.ok(!row(/presenting/).what.includes('iPad'));
  assert.ok(row(/Apple Pencil/).what.includes('finger'));
});
