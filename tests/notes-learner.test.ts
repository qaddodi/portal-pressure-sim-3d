// The learner wording of a slide (src/decks/say/learner.ts) replaces a field of a slide that exists, keeps that field's runtime tokens, and reaches the printed notes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { loadBuiltin } from '../src/decks/registry.ts';
import { LEARNER, learnerSlide } from '../src/decks/say/learner.ts';
import { textbookDeck } from '../src/decks/say/textbook.ts';
import type { Slide } from '../src/decks/schema.ts';

const tokens = (t: unknown): string[] => [...String(Array.isArray(t) ? t.join(' ') : t ?? '').matchAll(/\{[^}]+\}/g)].map((m) => m[0]).sort();
/** The readings on the slide's data card (its tiles and chart), as {tokens}. */
const drawn = (s: Slide): string[] => (s.tiles?.keys ?? []).map((k) => `{${k}}`);

test('every learner entry names a slide that exists and keeps the tokens of the field it replaces, and its background types none the slide does not show', async () => {
  for (const [key, fields] of Object.entries(LEARNER)) {
    const [deckId, slideId] = key.split('/') as [string, string];
    const deck = await loadBuiltin(deckId);
    assert.ok(deck, `${key}: no talk ${deckId}`);
    const s = deck!.slides.find((x) => x.id === slideId);
    assert.ok(s, `${key}: no slide ${slideId}`);
    for (const [k, v] of Object.entries(fields)) {
      if (k === 'notes') for (const x of tokens(v)) assert.ok(tokens([s!.line, s!.notes]).includes(x), `${key}.notes: ${x} is a reading the slide shows`);
      else if (k === 'line') {
        // (a card in the figure-legend voice leaves its other readings to its chart; the printed line may still say them)
        const card = tokens(s!.line), printed = tokens(v);
        for (const x of card) assert.ok(printed.includes(x), `${key}.line: keeps ${x} of the card`);
        for (const x of printed) assert.ok(card.includes(x) || drawn(s!).includes(x), `${key}.line: ${x} is a reading the slide shows`);
      } else assert.deepEqual(tokens(v), tokens(s![k as keyof Slide]), `${key}.${k}: the same {tokens} as the talk`);
    }
  }
});

test('a learner entry replaces the field before the textbook pass', async () => {
  const deck = (await loadBuiltin('circulation'))!;
  const s = deck.slides[0]!;
  (LEARNER as Record<string, unknown>)[`circulation/${s.id}`] = { notes: 'Portal blood passes through two capillary beds.' };
  try {
    assert.equal(learnerSlide('circulation', s).notes, 'Portal blood passes through two capillary beds.');
    assert.equal(textbookDeck(deck).slides[0]!.notes, 'Portal blood passes through two capillary beds.');
  } finally { delete (LEARNER as Record<string, unknown>)[`circulation/${s.id}`]; }
});

test('a slide cut for a screen prints the learner\'s words once: no later part adds its share of the talk\'s own words (Encephalopathy 5 to 8 told the rifaximin trial twice, 23 Dec)', () => {
  for (const [w, h] of [[1280, 1000], [390, 844]]) {
    const out = execFileSync(process.execPath, [new URL('./learner-cuts.ts', import.meta.url).pathname, String(w), String(h)], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    const { cut, twice } = JSON.parse(out.trim().split('\n').at(-1)!) as { cut: number; twice: string[] };
    assert.ok(cut > 20, `${w} x ${h}: ${cut} cut slides read`);
    assert.deepEqual(twice, [], `${w} x ${h}`);
  }
});
