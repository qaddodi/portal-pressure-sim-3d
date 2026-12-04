// The type guard reaches what the stylesheet walk could not (4 Dec UI review, T-04; docs/approved/type.md): weights written in code (inline font strings, style objects'
// fontWeight, the chart looks' `font: [w, size]` arrays, CSS written in a string) and em font sizes in stylesheets. Counts per file in tests/type-in-code.json (frozen: only down).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { codeWeights, emSizes, typeInCode, overRecord, RECORD } from '../scripts/type-in-code.mjs';

test('the scanner finds every written form of an off-ladder weight, and passes the ladder', () => {
  const bad = [
    "ctx.font = '700 12px system-ui';",
    'el.style.font = `700 ${px}px Inter`;',
    '<b style={{ fontWeight: 700 }}>x</b>',
    "const s = { fontWeight: 'bold' };",
    "  'talk.lbl': { base: { font: [700, px(14)] } },",
    "const css = '.x { font-weight: 800; }';",
  ];
  for (const l of bad) assert.equal(codeWeights(l).length, 1, l);
  const good = ["ctx.font = '600 13px/1.2 Inter';", '<b style={{ fontWeight: 500 }}/>', "base: { font: [400, em(1)] }", '// a comment: 700 12px', "const n = 700; const w = '700';"];
  for (const l of good) assert.equal(codeWeights(l).length, 0, l);
});

test('the scanner finds em font sizes in a stylesheet, in font-size and in the font shorthand', () => {
  assert.equal(emSizes('.a { font-size: 1.1em; }').length, 1);
  assert.equal(emSizes('.a { font: 600 0.9em/1.2 var(--ui); }').length, 1);
  assert.equal(emSizes('.a { font-size: var(--t-cap); letter-spacing: .06em; margin: 1em; }').length, 0);
  assert.equal(emSizes('/* font-size: 2em */').length, 0);
});

test('no file writes more off-ladder weights or em sizes than its record, and a new file writes none', () => {
  const files = execFileSync('git', ['ls-files', 'src'], { encoding: 'utf8' }).split('\n').filter(Boolean);
  const counts = typeInCode(files, (f: string) => readFileSync(f, 'utf8'));
  const over = overRecord(counts, JSON.parse(readFileSync(RECORD, 'utf8')));
  assert.deepEqual(over, [], `type written in code above its record (docs/approved/type.md: 400, 500, 600; sizes from the role ladder): ${over.join(', ')}`);
  assert.deepEqual(overRecord({ 'src/x.ts': { weights: 1 } }, {}), ['src/x.ts weights 1 > 0'], 'a new file starts clean');
});
