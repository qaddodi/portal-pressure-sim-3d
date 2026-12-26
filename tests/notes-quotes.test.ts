// Every quote and apostrophe the printed notes print is curly, wherever the words came from (review item 5, 14 Dec 2026: a key line "liver's" beside a case's "couldn’t").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadBuiltin, builtinDecks, lazyDecks } from '../src/decks/registry.ts';
import { handoutHTML } from '../src/ui/deck/handout.ts';
import { curlyQuotes, printedWords } from '../src/ui/deck/notes-quotes.ts';
import type { Fp as StateFp } from '../src/ui/talk/slide-states.ts';

test('quotes and apostrophes are set by the character before them, across inline tags; code and primes are left', () => {
  assert.equal(curlyQuotes('<p>the liver\'s outflow, "the <b>gradient</b>" and \'wedge\'</p>'), '<p>the liver’s outflow, “the <b>gradient</b>” and ‘wedge’</p>');
  assert.equal(curlyQuotes('<p>a &quot;word&quot;</p>'), '<p>a “word”</p>');
  assert.equal(curlyQuotes('<p>end.</p><p>"New</p>'), '<p>end.</p><p>“New</p>', 'a new paragraph opens its quote');
  assert.equal(curlyQuotes('<style>a{font-family:"Inter"}</style><p class="x">5\' wide</p>'), '<style>a{font-family:"Inter"}</style><p class="x">5\' wide</p>');
});

test('no talk\'s notes print a straight quote or apostrophe (a prime after a digit aside)', async () => {
  const ids = [...new Set([...builtinDecks().map((x) => x.id), ...lazyDecks().map((x) => x.id)])];
  const fp: StateFp = { pv: 20, whvp: 18, fhvp: 6, ivc: 4, ra: 3, hvpg: 12, ppg: 16, asc: 2000, saag: 1.5, tp: 1.2 };
  const bad: string[] = [];
  let curly = 0;
  for (const id of ids) {
    const d = (await loadBuiltin(id))!;
    const words = printedWords(handoutHTML(d, d.slides.map(() => fp)));
    curly += (words.match(/[‘’“”]/g) ?? []).length;
    for (const m of words.matchAll(/(.{0,24})(?<!\d)['"](.{0,24})/gs)) bad.push(`${id}: ${m[0].replace(/\s+/g, ' ')}`);
  }
  assert.ok(curly > 130, `${curly} curly marks printed`);
  assert.deepEqual(bad.slice(0, 12), [], `${bad.length} straight marks`);
});
