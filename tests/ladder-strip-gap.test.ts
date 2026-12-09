// Lowering portal pressure 13 on a 440 x 836 phone (layout-check 9 Dec, the one run he allowed on review 6466cbe6): the six ladders' last strip ("Pressure from gut to heart: Intestine 23") was cut 19 px
// at the bottom. ROOT CAUSE (the shared ladders card, every talk with a ladders slide on an upright phone): the card's room is taken back only from the wide form's charts (fitLadderRoom); the phone's strips
// kept their gaps (2 pzh) and the card's zoom stops at the 12 px floor. The rule: the gaps between the strips give back what the last strip runs past the card, never under 10 px.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripGapCut, STRIP_GAP_MIN } from '../src/ui/charts/ladder/cell-fit.ts';
import { parseCss } from './css-parse.ts';

test('the gaps give back what runs past the card, share and share alike, and never go under the least', () => {
  assert.equal(stripGapCut(0, 6, 16.7), 0);
  assert.equal(stripGapCut(19, 6, 16.7), 19 / 6, 'at 836 px the six gaps of 16.7 px give 19 px back: 3.2 px each');
  assert.equal(stripGapCut(300, 6, 16.7), 16.7 - STRIP_GAP_MIN, 'never under the least gap; what is still past is the card\'s own fit');
  assert.equal(stripGapCut(19, 6, STRIP_GAP_MIN), 0, 'a gap already at the least gives nothing');
  for (let e = 0; e <= 120; e += 3) for (const g of [10, 12, 16.7, 20, 26]) {
    const c = stripGapCut(e, 6, g);
    assert.ok(c >= 0 && g - c >= STRIP_GAP_MIN - 1e-9 && c * 6 <= e + 1e-9, `excess ${e}, gap ${g}`);
  }
  assert.equal(stripGapCut(19, 0, 16.7), 0);
});

test('the stylesheet takes the cut off the phone grid\'s row gap, from the clamp every phone had', () => {
  const rules = parseCss('src/ui/styles/app-05-presenter-cards.css', readFileSync('src/ui/styles/app-05-presenter-cards.css', 'utf8'));
  const r = rules.filter((x) => x.sel === '.pz.stack .pz-grid' && x.decls.some((d) => d.prop === 'row-gap'));
  assert.equal(r.length, 1);
  assert.equal(r[0]!.decls.find((d) => d.prop === 'row-gap')!.value, 'calc(var(--pz-gap) - var(--lad-gap-cut, 0px))');
  const base = parseCss('src/ui/styles/app-04-presenter.css', readFileSync('src/ui/styles/app-04-presenter.css', 'utf8')).find((x) => x.sel === '.pz-grid' && x.decls.some((d) => d.prop === '--pz-gap'));
  assert.equal(base?.decls.find((d) => d.prop === '--pz-gap')?.value, 'clamp(10px, calc(2 * var(--pzh)), 26px)', 'the gap every phone had is the one clamp');
  assert.equal(base?.decls.find((d) => d.prop === 'gap')?.value, 'var(--pz-gap)');
});
