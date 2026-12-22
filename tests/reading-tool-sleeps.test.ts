// The reading card holds the clock only while its procedure moves (13 Dec, Mohammad's brief of 05980cbe: HVPG 9 stops each waited 3 x 1.5 s on "moving: reading-tool" at a landed step).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readingMoving, standClocks, standOf } from '../src/ui/talk/reading-plan.ts';

test('a step that has landed asks for no frames; a moving step and a Play run do', () => {
  assert.equal(readingMoving(true, { moving: false }), false);
  assert.equal(readingMoving(true, { moving: true }), true);
  assert.equal(readingMoving(true, null), true);
  assert.equal(readingMoving(false, { moving: true }), false);
  assert.equal(readingMoving(false, null), false);
});


// (22 Dec bug hunt: a slide left and reopened at once kept the last run's readings at step 1; Back onto a played slide showed "Ready" at step 5 of 5)
test('the card stands where the slide\'s procedure stands, however the slide was reached', () => {
  const tk: Record<string, number> = { irivc: 900, irpv: 400 };
  assert.equal(standClocks(tk, ['irivc', 'irpv'], standOf({ key: 'hvpg/how-ppg', phase: 'wait', at: -1 }, 'hvpg/how-ppg'), 1e9), true);
  assert.deepEqual(tk, {}, 'not started: no reading is left from an earlier run');
  assert.equal(standClocks(tk, ['irivc', 'irpv'], standOf({ key: 'hvpg/how-ppg', phase: 'done', at: 4 }, 'hvpg/how-ppg'), 1e9), true);
  assert.deepEqual(tk, { irivc: 1e9, irpv: 1e9 }, 'landed played through: every reading stands');
  for (const p of [{ key: 'hvpg/other', phase: 'wait', at: -1 }, { key: 'hvpg/how-ppg', phase: 'play', at: -1 }, { key: 'hvpg/how-ppg', phase: 'wait', at: 2 }]) {
    assert.equal(standClocks(tk, ['irivc'], standOf(p, 'hvpg/how-ppg'), 1e9), false, 'another slide, a run or a step between leaves the card as it is');
  }
});
