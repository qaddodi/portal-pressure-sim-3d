// The stay clock the Chart's x axis reads: seconds since the patient began, in days. With the engine's `clockS` it is that; before the pin lands, the fallback is the day number
// plus the bedside time since the day began.
import test from 'node:test';
import assert from 'node:assert/strict';
import { staySecondsOf, stayDaysOf } from '../src/ui/record/stay.ts';

test('a frame with clockS is read as it is', () => {
  assert.equal(staySecondsOf({ clockS: 90061.5, day: 1, t: 12, gen: 3 }), 90061.5);
  assert.equal(stayDaysOf({ clockS: 172800 }), 2);
});
test('without clockS: a day is 86400 s and bedside time adds to it', () => {
  const g = 91;
  assert.equal(staySecondsOf({ day: 0, t: 5, gen: g }), 0);
  assert.equal(staySecondsOf({ day: 0, t: 7.5, gen: g }), 2.5);
  // the day changes at model time 8: that frame is the start of day 3
  assert.equal(staySecondsOf({ day: 3, t: 8, gen: g }), 3 * 86400);
  assert.equal(staySecondsOf({ day: 3, t: 20, gen: g }), 3 * 86400 + 12);
});
test('a new patient (gen) starts the fallback over, and the clock never reads below the day it is on', () => {
  assert.equal(staySecondsOf({ day: 2, t: 100, gen: 5 }), 2 * 86400);
  assert.equal(staySecondsOf({ day: 0, t: 3, gen: 6 }), 0);
  assert.equal(staySecondsOf({ day: 0, t: 1, gen: 6 }), 0);   // (model time set back: the day begins again here)
});
