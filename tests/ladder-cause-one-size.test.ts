// Sites 11: "Sinusoidal obstruction syndrome" was set smaller than the other five causes (each stepped down alone to fit beside its site). The six are one size: the least any of them needs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { causeSizeOf } from '../src/ui/charts/ladder/model.ts';

test('every cell takes the smallest size any cell needs', () => {
  const own = [17, 17, 17, 13.4, 17, 17];
  for (const o of own) assert.equal(causeSizeOf(o, own), 13.4);
  assert.equal(causeSizeOf(17, [NaN, 0]), 17, 'cells that have not measured say nothing');
});
