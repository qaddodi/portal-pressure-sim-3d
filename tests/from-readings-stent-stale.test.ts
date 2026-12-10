// From readings, the stent rows after a TIPS answer (reaudit 10 Dec, B10): with TIPS set back to No the rows go dim, and a wrong number typed in one must not stay red with its "Outside ..." hint;
// set to Yes again, the typed text is checked again. One function (rowCheck) says what a row's text means for the typing, the rebuilding of a step and the switch of the TIPS answer.
// The rows are plain objects with the few members the code touches (no DOM in node); the code under test is the real one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { NEEDS_TIPS, rowCheck, syncStentRows } from '../src/ui/readings/copied/from-readings.copied.js';

interface Row { dataset: Record<string, string>; hint: { textContent: string }; querySelector(q: string): { textContent: string } | null; }
interface Input { disabled: boolean; closest(q: string): Row; }
const stentRows = () => {
  const rows = new Map<string, { input: Input; row: Row }>();
  for (const k of NEEDS_TIPS as Set<string>) {
    const hint = { textContent: '' };
    const row: Row = { dataset: { off: '1', bad: '0' }, hint, querySelector: (q) => (q === '.fr-hint' ? hint : null) };
    rows.set(k, { row, input: { disabled: true, closest: () => row } });
  }
  return { rows, find: (k: string) => rows.get(k)?.input ?? null };
};

test('rowCheck says what a typed text means: a number in range is fine, outside or not a number is wrong, empty is nothing', () => {
  const k = 'tipsMid';
  assert.deepEqual(rowCheck(k, ''), { bad: false, hint: '' });
  assert.deepEqual(rowCheck(k, undefined), { bad: false, hint: '' });
  assert.equal(rowCheck(k, '60').bad, false);
  const out = rowCheck(k, '9999'); assert.equal(out.bad, true); assert.match(out.hint, /^Outside .+ to .+$/);
  assert.deepEqual(rowCheck(k, 'abc'), { bad: true, hint: 'A number, please' });
});

test('TIPS Yes, a wrong stent number, No, Yes: the red border and the hint follow the TIPS answer, for every stent row', () => {
  const { rows, find } = stentRows();
  const raw: Record<string, unknown> = { tips: 1 };
  for (const k of NEEDS_TIPS as Set<string>) raw[k] = '99999';
  syncStentRows(find, raw);
  for (const [k, { row, input }] of rows) {
    assert.equal(input.disabled, false, `${k} is on with a TIPS`); assert.equal(row.dataset.off, '0');
    assert.equal(row.dataset.bad, '1', `${k}: the wrong number is red`); assert.match(row.hint.textContent, /^Outside /);
  }
  // TIPS set back to No: dim, read-only, nothing left over
  raw.tips = 0; syncStentRows(find, raw);
  for (const [k, { row, input }] of rows) {
    assert.equal(input.disabled, true, `${k} is off with no TIPS`); assert.equal(row.dataset.off, '1');
    assert.equal(row.dataset.bad, '0', `${k}: no red border on a dimmed row`); assert.equal(row.hint.textContent, '', `${k}: no hint on a dimmed row`);
  }
  // TIPS Yes again: the typed number is still there and is checked again
  raw.tips = 1; syncStentRows(find, raw);
  for (const [k, { row }] of rows) { assert.equal(row.dataset.bad, '1', `${k}: red again from its text`); assert.match(row.hint.textContent, /^Outside /); }
  // a good number typed in one row while the TIPS is Yes is fine, and stays fine across No and Yes
  raw.tipsMid = '60'; syncStentRows(find, raw);
  assert.equal(rows.get('tipsMid')!.row.dataset.bad, '0'); assert.equal(rows.get('tipsMid')!.row.hint.textContent, '');
  raw.tips = 0; syncStentRows(find, raw); raw.tips = 1; syncStentRows(find, raw);
  assert.equal(rows.get('tipsMid')!.row.dataset.bad, '0');
  // TIPS unknown (no answer) is the same as No
  delete raw.tips; syncStentRows(find, raw);
  for (const { row } of rows.values()) assert.equal(row.dataset.bad, '0');
});
