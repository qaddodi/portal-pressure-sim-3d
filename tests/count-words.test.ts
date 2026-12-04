// A count in words is singular for one: "1 day", never "1 days" (review 4 Dec T-25: the chart's span read "Day 12 · 1 days"). One helper, src/ui/text/count.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { count } from '../src/ui/text/count.ts';
import { spanWord } from '../src/ui/bigtime/words.ts';

test('one is singular, every other count plural', () => {
  assert.equal(count(1, 'day'), '1 day');
  assert.equal(count(1.5, 'day'), '1.5 days');
  assert.equal(count(0, 'day'), '0 days');
  assert.equal(count(2, 'month'), '2 months');
  assert.deepEqual([1, 1.02, 2, 12].map(spanWord), ['1 day', '1 day', '2 days', '12 days']);
});
