// The type guard reaches what the stylesheet walk could not (4 Dec UI review, T-04; docs/approved/type.md): weights written in code (inline font strings, style objects'
// fontWeight, the chart looks' `font: [w, size]` arrays, CSS written in a string) and em font sizes in stylesheets. The lint holds each file to its count at the fork point (scripts/text-ratchets.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { codeWeights, emSizes } from '../scripts/type-in-code.mjs';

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
