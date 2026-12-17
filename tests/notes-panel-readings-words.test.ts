// new-feature: tests/notes-textbook.test.ts
// The reading printed under each panel of a button group says the reading as a textbook names it: "HE risk index 0.49", never the tile's "HE risk (model)" (Landmark trials Fig 18, 17 Dec 2026).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { panelReadings } from '../src/ui/deck/figures/panel-readings.ts';
import { loadDeck } from '../src/ui/deck/deck-of.ts';

test('a panel caption names HE risk as an index, with no "(model)"', async () => {
  const deck = await loadDeck('landmark-trials');
  const slide = deck!.slides.find((s) => s.id === 'rifaximin');
  assert.ok(slide, 'the Landmark trials slide whose buttons read HE risk');
  const out = panelReadings(slide!, () => ({ he: 0.49 }) as never);
  const all = out ? [...out.values()] : [];
  assert.ok(all.length >= 2 && all.every((t) => /^HE risk index 0\.49/.test(t)), JSON.stringify(all));
});
