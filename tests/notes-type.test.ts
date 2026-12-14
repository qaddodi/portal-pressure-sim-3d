// The printed notes' type scale (src/ui/deck/notes-type.ts; owner 14 Dec 2026, "refine the typography"): a small set of sizes, each for one kind of thing, gaps of whole or half body lines,
// a number held to its unit, and a running head that never names the talk twice.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAPS, LINE_MM, TYPE, glue } from '../src/ui/deck/notes-type.ts';
import { BAND_MM } from '../src/ui/deck/notes-wrap.ts';

test('the paper CSS sets its small type from the scale: none of the near-duplicate sizes the pages used to mix is left', async () => {
  const { CSS } = await import('../src/ui/deck/handout.ts');
  const paged = CSS.split('\n').filter((l) => /\.full|\.paged|\.sheet/.test(l)).join('\n');
  const sizes = new Set([...paged.matchAll(/font-size: ([\d.]+)pt/g)].map((m) => Number(m[1])));
  for (const gone of [5.8, 6.6, 7, 7.4, 7.8, 8.6]) assert.ok(!sizes.has(gone), `${gone} pt was folded into the scale`);
  for (const step of Object.values(TYPE)) assert.ok(sizes.has(parseFloat(step)), `${step} is used`);
  const small = [...sizes].filter((s) => s < 10.4);
  assert.ok(small.length <= 9, `at most nine sizes under 10.4 pt: ${small.join(', ')}`);
});

test('gaps are a whole body line or a half of one, so the space between blocks keeps one measure', () => {
  assert.ok(Math.abs(LINE_MM - BAND_MM) < 0.01);
  assert.equal(GAPS.line, `${LINE_MM}mm`);
  assert.ok(Math.abs(parseFloat(GAPS.half) * 2 - LINE_MM) < 0.02);
});

test('a number keeps its unit, and Fig. and Section their number, on one line', () => {
  const no = (t: string): string => glue(t).replace(/ /g, '~');
  assert.equal(no('about 9.5 mmHg here'), 'about 9.5~mmHg here');
  assert.equal(no('1.1 L/min and 730 mL/day'), '1.1~L/min and 730~mL/day');
  assert.equal(no('5 g/dL, 5 mEq/L'), '5~g/dL, 5~mEq/L');
  assert.equal(no('Fig. 3 and Section 4'), 'Fig.~3 and Section~4');
  assert.equal(no('2 of 5 patients, 10 to 12 weeks'), '2 of 5 patients, 10 to 12~weeks');
});

test('a unit over a unit, a times sign and a run of capitals hold together (G1)', async () => {
  const { softHyphens } = await import('../src/ui/deck/notes-type.ts');
  const no = (t: string): string => glue(t).replace(/ /g, '~').replace(/‑/g, '‑');
  assert.equal(no('velocity <15 cm/s and 5 mg/dL, 2 mL/min/kg'), 'velocity <15~cm/s and 5~mg/dL, 2~mL/min/kg');
  assert.equal(no('SSM <25 kPa'), 'SSM <25~kPa');
  assert.equal(no('cm × s and A · B'), 'cm~× s and A~· B');
  assert.equal(glue('HRS-AKI'), 'HRS‑AKI');
  assert.equal(glue('non-selective'), 'non-selective');
  assert.ok(softHyphens('corticosteroids and nonselective').includes('cortico­steroids') && softHyphens('nonselective').includes('non­selective'));
});

test('the pass in path/model glues composite units too', async () => {
  const { glueUnits } = await import('../src/ui/charts/path/model.ts');
  assert.equal(glueUnits('<15 cm/s and 5 mg/dL in 72 h').replace(/ /g, '~'), '<15~cm/s and 5~mg/dL in 72~h');
});
