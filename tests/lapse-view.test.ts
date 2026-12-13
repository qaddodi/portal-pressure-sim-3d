// The seam that lets the audit's capture show a time-lapse slide at day 0 or with the days done (src/decks/hp/lapse-view.ts): the app's own behaviour when nothing asks, one view at a time, and a
// link that takes itself off.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lapseViewNow, registerLapseShow, setLapseView, showLapseView } from '../src/decks/hp/lapse-view.ts';

test('nothing asks by default, a view is held until it is put back, and a slide with no link shows none', () => {
  assert.equal(lapseViewNow(), null);
  assert.equal(showLapseView('start'), 'none');
  setLapseView('end');
  assert.equal(lapseViewNow(), 'end');
  setLapseView(null);
  assert.equal(lapseViewNow(), null);
});

test('the open talk\'s link answers for the slide that is up, and taking it off leaves none', () => {
  const asked: string[] = [];
  const off = registerLapseShow((want) => { asked.push(want); return want; });
  assert.equal(showLapseView('start'), 'start');
  assert.equal(showLapseView('end'), 'end');
  assert.deepEqual(asked, ['start', 'end']);
  off();
  assert.equal(showLapseView('end'), 'none');
  // (an older link taken off after a newer one registered does not take the newer one away)
  const first = registerLapseShow(() => 'start'), second = registerLapseShow(() => 'end');
  first();
  assert.equal(showLapseView('end'), 'end');
  second();
});
