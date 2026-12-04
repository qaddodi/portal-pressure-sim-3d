// Help › Touch says what the figure does (07-interactions I-06): a finger pans, a held finger turns, the turn springs home on its own, the laser is any touch device's, and the
// Pencil is a finger. The times are the gesture table's, so the words and the recognisers cannot drift apart.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TOUCH_GESTURES } from '../src/ui/shell/touch-gestures.ts';
import { HOLD_MS, TURN_HOME_MS } from '../src/ui/surface/gesture.ts';

const row = (how: RegExp) => TOUCH_GESTURES.find((r) => how.test(r.how))!;
const sec = (ms: number) => `${(ms / 1000).toFixed(1)} s`;

test('a drag moves the figure; it does not say it turns or stays', () => {
  assert.equal(row(/^Drag$/).what, 'Moves the figure. Fit brings it home.');
});
test('a held finger turns the figure, and the turn comes home after the gesture table\'s time', () => {
  const hold = row(/^Hold still/);
  assert.ok(hold.how.includes(sec(HOLD_MS)));
  assert.ok(hold.what.startsWith('Turns the figure') && hold.what.includes(sec(TURN_HOME_MS)), hold.what);
});
test('the laser is any touch screen\'s, and the Pencil is a finger', () => {
  assert.ok(!row(/presenting/).what.includes('iPad'));
  assert.ok(row(/Apple Pencil/).what.includes('finger'));
});
