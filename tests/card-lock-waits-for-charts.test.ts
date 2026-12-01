// BRTO slide 7 (1 Dec, "Glitch"): with the procedure at 4/4 the card stood 52 px tall (its header) with a 273 px chart inside, clipped for good, and on slide 8 its chart box was 0.
// Root: a landed card's step change is a fresh measure that takes the lock again; taken while the chart had not drawn (a chart mounted afresh is 0 px until its first frame), it locked the card without its picture.
// The fresh measure now waits for the picture, for every card that holds a chart: the rule is pure and held across the reducer's whole life here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { waitsForCharts, boxOf, BOX_START } from '../src/ui/cards/box-lock.ts';

test('a shown card does not take a fresh lock while a picture in it has not drawn', () => {
  assert.equal(waitsForCharts(true, true, 1), true);
  assert.equal(waitsForCharts(true, true, 3), true);
});

test('every other measure goes on as before: first landing, observer passes, a card with every picture drawn', () => {
  assert.equal(waitsForCharts(true, false, 2), false, 'a card not yet let in measures freely: the layer waits for its pictures itself');
  assert.equal(waitsForCharts(false, true, 2), false, 'an observer measure is only a note');
  assert.equal(waitsForCharts(true, true, 0), false, 'all drawn: the fresh lock is taken');
});

test('a whole slide: landed at 222, the step re-measures with the chart missing (header 52): the lock stays 222, then the drawn chart takes it at its true height', () => {
  let s = boxOf(BOX_START, { t: 'measure', key: 'k|1', h: 222, fresh: true, shown: false }).state;
  s = boxOf(s, { t: 'show', key: 'k|1' }).state;
  // the step: fresh pass with the chart not drawn: skipped by the rule, so no measure reaches the reducer
  assert.equal(waitsForCharts(true, true, 1), true);
  assert.equal(s.h, 222);
  // the chart draws: the same pass again, now allowed, at the card's real height
  const out = boxOf(s, { t: 'measure', key: 'k|2', h: 240, fresh: true, shown: true });
  assert.equal(out.state.h, 240);
  assert.equal(out.report, true);
});
