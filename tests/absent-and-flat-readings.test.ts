// Critique leftovers (13 Dec): a spleen taken out reads "Removed", not "0.0 cm"; a varix that barely moves is drawn from zero, not on a 0.04 mm scale.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { absentWord } from '../src/ui/cuts.ts';
import { tileVal, tileView } from '../src/ui/cards/tile-model.ts';
import { RATE } from '../src/ui/deck/kit/table-marks.js';
import { leftScale } from '../src/ui/charts/curve/curve-pure.generated.js';

test('a removed spleen is a word, a spleen is a length, a floor varix stays None', () => {
  assert.equal(absentWord('spleen', 0), 'Removed');
  assert.equal(absentWord('spleen', 12.4), null);
  assert.equal(absentWord('varix', 2.0), 'None');
  assert.equal(absentWord('varix', 6.1), null);
  assert.equal(tileVal('spleen', 0), 'Removed');
  assert.notEqual(tileVal('spleen', 12.4), 'Removed');
});

test('a removed spleen has no rating, no needle and no start on its data card; a spleen that is there is rated as before', () => {
  const gone = tileView('spleen', { spleen: 0 }, { ref: { spleen: 16.2 } });
  assert.deepEqual([gone.text, gone.unit, gone.word, gone.rate, gone.delta, gone.bar!.now, gone.bar!.was], ['Removed', '', '', 'none', '', null, null]);
  assert.deepEqual(RATE.spleen(0, {}), [null, '']);
  const back = tileView('spleen', { spleen: 12.4 }, { ref: { spleen: 0 } });
  assert.deepEqual([back.text, back.word, back.rate, back.delta, back.bar!.was], ['12.4', 'Normal', 'ok', '', null], 'nothing is counted from a spleen that was not there');
  const there = tileView('spleen', { spleen: 14 }, { ref: { spleen: 16.2 } });
  assert.deepEqual([there.word, there.rate, there.delta], ['Large', 'mid', 'from 16.2']);
  assert.ok(there.bar!.now != null && there.bar!.was != null);
  assert.equal(tileView('varix', { varix: 2 }).word, 'None', 'the varix\'s "None" rating stands');
});

test('a varix that barely moves over the gestation keeps a scale from zero; one that moves keeps its tight scale', () => {
  const flat = leftScale('varix', [3.4, 3.41, 3.44]);
  assert.equal(flat.min, 0);
  assert.ok(flat.max! >= 5, 'the axis reaches past the varix and its cut-off');
  assert.ok(leftScale('varix', [2.1, 5, 9]).min > 0);
});
