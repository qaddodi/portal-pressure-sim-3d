// How often the "one number, one value" check (audit/figure-faults.ts) would cry wolf on what the talks say themselves. Every slide's static words (all its cards, options and notes' leftovers
// joined: more than any one picture shows) are read for quantities and held against each other; a slide whose own words say one quantity two ways is a find or a false alarm. The 13 Dec sweep
// found 2 of 402 (Albumin 4: "22% ... 41%" under one noun, TIPS complete 12: a waist of 4 cm and one of 1 cm); a rate near 1% is the price of reading words, 3% would mean the reader is guessing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSource } from '../src/decks/source.ts';
import { AG_IDS } from '../src/decks/ag/raw.ts';
import { RW_IDS } from '../src/decks/rw/copied/index.ts';
import { NW_IDS } from '../src/decks/nw/raw.ts';
import { judgeNumbers, mentionsOf } from '../src/ui/debug/audit/figure-faults.ts';

const strings = (o: unknown, out: string[] = []): string[] => {
  if (typeof o === 'string') out.push(o);
  else if (Array.isArray(o)) o.forEach((x) => strings(x, out));
  else if (o && typeof o === 'object') Object.values(o).forEach((x) => strings(x, out));
  return out;
};

test('the number check on every talk\'s own words: it reads a few hundred quantities and finds the same one said two ways on under 3% of the slides', async () => {
  let slides = 0, mentions = 0;
  const flagged: string[] = [];
  for (const id of [...AG_IDS, ...RW_IDS, ...NW_IDS]) {
    const deck = (await loadSource(id)) as unknown as { slides?: Record<string, unknown>[]; steps?: Record<string, unknown>[] };
    for (const [i, s] of (deck.slides ?? deck.steps ?? []).entries()) {
      slides++;
      const words = strings({ ...s, notes: undefined, ask: undefined }).join(' . ').replace(/<[^>]+>/g, '');
      const ms = mentionsOf('card', words);
      mentions += ms.length;
      if (judgeNumbers(ms).length) flagged.push(`${id} ${i + 1}`);
    }
  }
  assert.ok(slides > 300, `${slides} slides read`);
  // (a reading guard: the reader must still find quantities, or "under 3%" would hold for nothing. The floor was 100 when 152 were typed in the words (13 Dec); since 15 Dec the model's
  // numbers in the words are live tokens ({pvFlow}, {hvpg}: Treatment alone went from 10 typed quantities to 0, by the rule "a note holds no hand-typed model number"), 98 are typed now,
  // and a token's value is only known on the page, so the 13 Dec floor counted numbers that were taken out on purpose.)
  assert.ok(mentions > 70, `${mentions} quantities read`);
  assert.ok(flagged.length / slides < 0.03, `${flagged.length} of ${slides} slides say a quantity two ways: ${flagged.join(', ')}`);
});
