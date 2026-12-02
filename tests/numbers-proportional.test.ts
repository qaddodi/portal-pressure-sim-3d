import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stylesheets, importantIn } from '../scripts/css-layers.mjs';

// 24 Nov 2026 (captures a47f69ea, cfd1b272): a tabular "1" is a cell wider than its ink ("1 00", "Below 1 2", "21 .2"). The lifted sheet's universal rule was tabular, so every new reading class had to be fixed alone.
// 2 Dec 2026 (W3): the rule is decided by the `numbers` layer (src/ui/numbers.css), not by a stack of `!important` rules; the lifted sheet's universal tabular rule is gone.
const sheet = readFileSync('src/ui/numbers.css', 'utf8');

test('the universal rule is proportional, and tabular is an explicit short list after it', () => {
  const star = sheet.match(/^html \*, html \*::before, html \*::after \{ font-variant-numeric: ([^;]*?);/m);
  assert.ok(star, 'universal digit rule present');
  assert.ok(star![1]!.includes('proportional-nums'));
  assert.ok(!star![1]!.includes('tabular'));
  const list = sheet.match(/html:root :where\(([^]*?)\),\nhtml:root :where\(\1\) \* \{ font-variant-numeric: lining-nums tabular-nums; \}/);
  assert.ok(list, 'the tabular list follows the universal rule');
  assert.ok(sheet.indexOf(list![0]) > sheet.indexOf(star![0]), 'the list comes after the universal rule (a tie goes to the later rule)');
  for (const reading of ['.pzt-v', '.pzt-r', '.cl', '.cl-n', '.lb-val', '.cath-label', '.pz-line', '.pz-h', '.pz-table td.num']) {
    assert.ok(!list![1]!.split(',').some((x) => x.trim() === reading), `${reading} is a reading, not a column`);
  }
});

test('the figures are decided by their layer: numbers.css says no !important, and no sheet is a universal tabular rule again', () => {
  assert.equal(importantIn(sheet), 0, 'numbers.css wins by its layer');
  assert.ok(/^@layer numbers \{/m.test(sheet));
  for (const [f, css] of stylesheets()) {
    assert.ok(!/^\*[^{\n]*\{[^}\n]*tabular-nums/m.test(css), `${f}: a universal tabular rule`);
    if (f !== 'ui/numbers.css') assert.ok(!/font-(variant-numeric|feature-settings)[^;}]*!important/.test(css.replace(/\/\*[^]*?\*\//g, '')), `${f}: a figure rule that wins by !important (put it in numbers.css)`);
  }
});

test('the criteria card\'s case readings are named proportional (Pregnancy 7: "82 ×1 0³/µL", capture 2c00c0ce)', () => {
  assert.ok(sheet.includes('.pz-crit .pzc-end.pzc-end * { font-variant-numeric: lining-nums proportional-nums; }'));
});
