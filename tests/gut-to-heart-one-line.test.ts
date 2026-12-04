// Sites 10 (capture 127c8584): pressing Budd-Chiari made the Gut to Heart data card 19 px taller (243 to 262, then it stayed). The header row held "GUT TO HEART  PPG 21.5  HVPG Not measurable":
// "Not measurable" is wider than any number, so the row wrapped for that patient alone. A card never changes size on screen (rule 12), and the title may drop (Mohammad, 24 Nov): every Gut to Heart
// card that has readings keeps them and drops the title, so the row is one line for every patient on every deck that draws the chart.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { headClass } from '../src/ui/cards/head-class.ts';

test('a Gut to Heart card with readings drops the title and keeps them; with none it drops the row (as before)', () => {
  assert.equal(headClass('profile', 2), 'pz-dh dt-off');
  assert.equal(headClass('profile', 3), 'pz-dh dt-off');
  assert.equal(headClass('profile', 0), 'pz-dh off');
});

test('the Doppler card is as it was, and every other instrument keeps its title', () => {
  assert.equal(headClass('doppler', 1), 'pz-dh dt-off');
  assert.equal(headClass('doppler', 0), 'pz-dh off dt-off');
  for (const k of ['flows', 'shift', 'air', 'trace', undefined]) assert.equal(headClass(k, 2), 'pz-dh');
  // (4 Dec: the two-line chart over time and the beat-by-beat record name themselves; the title leaves, and the row with it when no reading is left)
  for (const k of ['flowtime', 'trace:beats']) { assert.equal(headClass(k, 1), 'pz-dh dt-off'); assert.equal(headClass(k, 0), 'pz-dh off dt-off'); }
});
