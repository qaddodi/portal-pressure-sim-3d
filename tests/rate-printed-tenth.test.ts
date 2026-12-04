// A pressure is rated on the number it prints (4 Dec UI review, I-04): a reading of 9.96 prints "10.0" and is CSPH, 5.03 prints "5.0" and is not over 5. Every
// pressure rater of the tables, tiles and marks (table-marks RATE) and the engine's own (pressure-cuts.js) gives a value the rating its printed tenth gets.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RATE } from '../src/ui/deck/from2d/table-marks.js';
import { hvpgSev, ppgSev, pvSev, psgSev } from '../src/engine/hales/portal/pressure-cuts.js';
import { tenth } from '../src/engine/hales/core/gap.js';

const grid = Array.from({ length: 3001 }, (_, i) => i / 100);

test('every pressure rater rates the number as it prints, to a tenth', () => {
  const rate = RATE as unknown as Record<string, (v: number, f?: object) => unknown>;
  for (const k of ['hvpg', 'ppg', 'eus', 'pv', 'whvp', 'fhvp', 'sin']) {
    for (const v of grid) assert.deepEqual(rate[k]!(v, {}), rate[k]!(tenth(v), {}), `${k} ${v} rated unlike its printed ${tenth(v).toFixed(1)}`);
  }
  for (const f of [hvpgSev, ppgSev, pvSev, psgSev]) for (const v of grid) assert.equal(f(v), f(tenth(v)), `${f.name} ${v}`);
});

test('the review\'s cases: 9.96 is CSPH, 5.03 is not over 5', () => {
  assert.equal(hvpgSev(9.96), 'danger');
  assert.equal(hvpgSev(5.03), 'ok');
  assert.equal(ppgSev(5.96), 'caution');
});
