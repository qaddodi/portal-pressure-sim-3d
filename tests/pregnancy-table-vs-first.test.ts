// Capture review 94f3447 S3 (his pick, 4 Dec 2026: "Compare to Before pregnancy"): Pregnancy 9's title says pregnancy RAISES portal inflow,
// so each row's arrows are read against the Before pregnancy row (the one row that prints numbers), never against a normal liver; and the legend names Before pregnancy as what the arrows are against.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadBuiltin } from '../src/decks/registry.ts';
import { tableModel } from '../src/ui/talk/table-model.ts';
import { pendingRows } from '../src/ui/talk/table-rows.ts';
import { ensureChartsBaked } from './baked-decks.ts';
ensureChartsBaked();

const deck = (await loadBuiltin('pregnancy'))!;
const slide = deck.slides.find((s) => s.id === 'summary')!;

test('the pregnancy summary compares each row with the first (Before pregnancy), and says so', () => {
  assert.equal(slide.table?.vs, 'first');
  const m = tableModel(slide.table!, pendingRows(deck, slide));
  assert.equal(m.rel, true);
  assert.match(m.legend, /lower than before pregnancy/);
  assert.equal(m.rows[0]!.title, 'Before pregnancy');
  assert.ok(m.rows[0]!.ref, 'the first row is the reference');
});
