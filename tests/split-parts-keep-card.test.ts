// BRTO 8 (1 Dec, "Glitch"): the second part of a slide cut into several stood as its header with the chart box 0 px tall. Root: the cut gives a procedure to the first part only
// (overlay.ts FIRST), and the procedure's graph (evgraph) is drawn from it, so the later part had nothing to draw; and the card was not kept (the first part's procedure counted as its own screen), so the later part
// mounted its own empty card. A later part now keeps the first part's card, live, as the cut's comment always said. Held for EVERY cut slide of EVERY deck.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SPLIT_PAGES, partId } from '../src/decks/overlay.ts';
import { dataKeys, isNextPart, keepData } from '../src/ui/cards/keep.ts';
import { stopsOf } from '../src/ui/deck/presenter-machine.ts';
import { loadBuiltin } from '../src/decks/registry.ts';
import { eventGraphOf } from '../src/ui/charts/evgraph/model.ts';

test('isNextPart names a cut slide\'s parts and nothing else', () => {
  assert.equal(isNextPart('gastric-varices', 'brto', 'brto-2'), true);
  assert.equal(isNextPart('summary-deck', 'x-2', 'x-3'), false, 'not in the cut table');
  assert.equal(isNextPart('gastric-varices', 'bato', 'brto-2'), false, 'another slide');
  assert.equal(isNextPart('gastric-varices', 'brto', 'brto'), false);
});

test('a procedure on the first part does not stop the card being kept for the later part; on any other pair it still does', () => {
  const t = { kind: 'evgraph', title: 'x' };
  const a = { tool: t, tiles: ['ppg'], procedure: 'brto', data: 'tiles' }, b = { tool: t, tiles: ['ppg'], data: 'tiles' };
  assert.equal(keepData(a, b, true), true);
  assert.equal(keepData(a, b, false), false, 'two unrelated slides: the procedure owns the screen');
});

test('every later part of every cut slide, in every deck, is on its first part\'s card (a procedure never stops it)', async () => {
  let checked = 0;
  for (const k of Object.keys(SPLIT_PAGES)) {
    const [deckId, base] = [k.slice(0, k.indexOf('/')), k.slice(k.indexOf('/') + 1)];
    const deck = (await loadBuiltin(deckId))!, stops = stopsOf(deck), at = dataKeys(deck, stops);
    const idx = (id: string) => stops.findIndex((s) => s.kind === 'slide' && s.slide.id === id);
    const first = idx(base);
    assert.ok(first >= 0, k);
    for (let i = 1; i < SPLIT_PAGES[k]!; i++) {
      const j = idx(partId(base, i));
      assert.ok(j > first, `${k} part ${i + 1} exists`);
      const a = at[first], b = at[j];
      if (!a || a.key.startsWith('table:')) continue;   // (no data card; or a summary table, whose parts each show their own rows)
      assert.ok(b, `${k} part ${i + 1} has the card`);
      assert.equal(b!.key, a.key, `${k} part ${i + 1} is on the first part's card (it is a new empty card otherwise)`);
      checked++;
    }
  }
  assert.ok(checked > 5, `${checked} later parts checked`);
});

test('a later part that draws a procedure graph is always on a kept card (its own slide has no procedure to draw from)', async () => {
  for (const k of Object.keys(SPLIT_PAGES)) {
    const [deckId, base] = [k.slice(0, k.indexOf('/')), k.slice(k.indexOf('/') + 1)];
    const deck = (await loadBuiltin(deckId))!;
    const parts = deck.slides.filter((s) => s.id === base || s.id.startsWith(`${base}-`));
    const first = parts[0] as unknown as { tool?: { kind?: string }; procedure?: string };
    if (first?.tool?.kind !== 'evgraph') continue;
    for (const p of parts.slice(1)) assert.equal(eventGraphOf(p as never), null, `${k}: ${p.id} has no procedure of its own: it is only ever the first part's card`);
  }
});

// (his pick of 17 Dec, "Cut each button's words too": the button pressed on one part stays pressed on the others; any other slide lets it go)
test('a button pressed on one part of a cut slide stays pressed on its other parts, and only there', async () => {
  const { partPress, notePartPress, partShown } = await import('../src/ui/cards/part-press.ts');
  const key = Object.keys(SPLIT_PAGES).find((k) => SPLIT_PAGES[k]! >= 2)!, deckId = key.split('/')[0]!, id = key.slice(deckId.length + 1);
  assert.equal(partPress(deckId, id, 0), 0, 'a slide opens with its own button');
  notePartPress(deckId, id, 2, 0);
  assert.equal(partPress(deckId, partId(id, 1), 0), 2, 'its next part opens with the button pressed');
  assert.equal(partPress(deckId, partId(id, 1), 0), 2, 'however often the card is built');
  partShown(deckId, partId(id, 1));
  assert.equal(partPress(deckId, id, 0), 2, 'and back again');
  partShown(deckId, 'some-other-slide');
  assert.equal(partPress(deckId, partId(id, 1), 0), 0, 'once the talk has shown another slide, its parts start with their own');
  notePartPress(deckId, id, 2, 0);
  notePartPress(deckId, id, 0, 0);
  assert.equal(partPress(deckId, partId(id, 1), 0), 0, 'the own button pressed again keeps nothing');
});
