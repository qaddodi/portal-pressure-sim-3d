// A numbered step of a figure prints as the marker the words use: a dark disc with its numeral (Mohammad, 15 Dec: "should look like the 1,2,3,4,5 in the text (with the circles)").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isStepName } from '../src/ui/deck/figures/svg.ts';
import { MARK_MM, MARK_PT } from '../src/ui/deck/figures/grow.ts';
import { TYPE } from '../src/ui/deck/notes-type.ts';
import type { Item } from '../src/ui/shell/figure-image.ts';

const text = (t: string, size: number, weight = 700, halo = ''): Item => ({
  k: 'text', text: t, x: 10, y: 10, w: 10, font: `normal ${weight} ${size}px Inter`, fill: 'rgb(27, 23, 16)', halo, haloW: halo ? 4 : 0, spacing: 0, rot: 0, alpha: 1,
}) as Item;

test('a bold numeral alone and larger than the figure\'s names is a step; a reading, a word or a small number is not', () => {
  assert.ok(isStepName([text('3', 23.8, 700, 'rgba(1,1,1,.9)'), text('3', 23.8)], 13.6), 'the halo copy and the ink are one step');
  assert.ok(!isStepName([text('9.4', 23.8), text('mmHg', 12)], 13.6), 'a reading with its unit');
  assert.ok(!isStepName([text('9', 13.6)], 13.6), 'a number as small as the names');
  assert.ok(!isStepName([text('Liver', 23.8)], 13.6), 'a word');
  assert.ok(!isStepName([text('3', 23.8, 400)], 13.6), 'a light numeral');
  assert.ok(!isStepName([], 13.6));
});

test('the figure\'s marker is the words\' marker: one size, one place that says it', () => {
  assert.equal(`${MARK_PT}pt`, TYPE.micro);
  assert.equal(MARK_MM, 3.6);
});
