// The key one of Print notes' figures is kept under on the device (src/ui/deck/figures/figure-key.ts; owner, 15 Dec 2026: "only change them if we actually change the slide views"):
// everything that makes its picture and nothing else, so a figure is drawn again when its view, its patient or the engine changes, and never because only the words did.
// Run: node --test tests/figure-key.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { figureKey } from '../src/ui/deck/figures/figure-key.ts';
import { figureAsks } from '../src/ui/deck/figures/blocks.ts';
import { loadDeck } from '../src/ui/deck/deck-of.ts';
import type { Deck } from '../src/decks/schema.ts';

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

test('a figure\'s key stays when only the slide\'s words change, and moves when its view, its patient or the engine does', async () => {
  const d = (await loadDeck('circulation'))!;
  const a = figureAsks(d)[0]!, i = d.slides.findIndex((s) => s.id === a.slide), k = figureKey(d, a);
  const words = clone(d) as Deck;
  words.slides[i]!.title = 'Another title'; words.slides[i]!.line = 'Other words'; words.slides[i]!.notes = 'Other notes';
  assert.equal(figureKey(words, a), k, 'the words are not in the picture');
  const view = clone(d) as Deck;
  const sc = view.slides[i]!.scene;
  if (sc) sc.lens = sc.lens === 'pressure' ? 'flow' : 'pressure'; else view.slides[i]!.shot = 'other' as never;
  assert.notEqual(figureKey(view, a), k, 'a changed view is a new picture');
  const patient = clone(d) as Deck;
  patient.slides[i]!.model = { ...(patient.slides[i]!.model ?? {}), changed: 1 } as never;
  assert.notEqual(figureKey(patient, a), k, 'another patient is a new picture');
  assert.notEqual(figureKey(d, a, 'another-engine'), k, 'the readings on the figure are the engine\'s');
});

test('every figure of every talk has its own key', async () => {
  const { deckOrder } = await import('../src/decks/registry.ts');
  const seen = new Map<string, string>();
  for (const id of deckOrder()) {
    const d = await loadDeck(id);
    if (!d) continue;
    for (const a of figureAsks(d)) {
      const k = figureKey(d, a), was = seen.get(k);
      assert.equal(was, undefined, `${id} ${a.block} has the key of ${was}`);
      seen.set(k, `${id} ${a.block}`);
    }
  }
  assert.ok(seen.size > 600, `${seen.size} figures keyed`);
});
