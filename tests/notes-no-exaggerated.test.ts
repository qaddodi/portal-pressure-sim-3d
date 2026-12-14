// The printed notes carry no figure, chart or reading from a state the deck calls a deliberate exaggeration (the eight-unit transfusion of The circulation in cirrhosis:
// a portal pressure of 41.9 mmHg, a cardiac output of 229%). A textbook gives no number made too big; the point is in the words.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deckOrder, loadBuiltin } from '../src/decks/registry.ts';
import { isExaggerated } from '../src/decks/exaggerated.ts';
import { showsFigure, figureAsks } from '../src/ui/deck/figures/blocks.ts';
import { textbookDeck } from '../src/decks/say/textbook.ts';

test('a slide the deck calls a deliberate exaggeration asks for no figure and prints no readings', async () => {
  let seen = 0;
  for (const id of deckOrder()) {
    const d = await loadBuiltin(id);
    if (!d) continue;
    const ids = new Set(d.slides.filter(isExaggerated).map((s) => s.id));
    if (!ids.size) continue;
    seen += ids.size;
    for (const s of d.slides.filter((x) => ids.has(x.id))) assert.equal(showsFigure(s), false, `${id}/${s.id} draws a figure`);
    for (const a of figureAsks(d)) assert.ok(!ids.has(a.slide), `${id}: a figure is asked at ${a.slide}`);
    for (const s of textbookDeck(d).slides.filter((x) => ids.has(x.id))) assert.equal(s.tiles, undefined, `${id}/${s.id} prints readings`);
  }
  assert.ok(seen > 0, 'no slide is called exaggerated any more: drop this test');
});
