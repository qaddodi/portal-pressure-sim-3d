// Critique leftovers (13 Dec): a spleen taken out reads "Removed", not "0.0 cm"; a varix that barely moves is drawn from zero, not on a 0.04 mm scale.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { absentWord } from '../src/ui/cuts.ts';
import { tileVal } from '../src/ui/cards/tile-model.ts';
import { leftScale } from '../src/ui/charts/curve/curve-pure.generated.js';

test('a removed spleen is a word, a spleen is a length, a floor varix stays None', () => {
  assert.equal(absentWord('spleen', 0), 'Removed');
  assert.equal(absentWord('spleen', 12.4), null);
  assert.equal(absentWord('varix', 2.0), 'None');
  assert.equal(absentWord('varix', 6.1), null);
  assert.equal(tileVal('spleen', 0), 'Removed');
  assert.notEqual(tileVal('spleen', 12.4), 'Removed');
});

test('a varix that barely moves over the gestation keeps a scale from zero; one that moves keeps its tight scale', () => {
  const flat = leftScale('varix', [3.4, 3.41, 3.44]);
  assert.equal(flat.min, 0);
  assert.ok(flat.max! >= 5, 'the axis reaches past the varix and its cut-off');
  assert.ok(leftScale('varix', [2.1, 5, 9]).min > 0);
});
