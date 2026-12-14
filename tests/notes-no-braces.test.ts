// A reading in braces ({plt}, {map@low}) is a number the notes fill in at its slide. Two places printed it as braces: the case paragraph of a slide and the closing questions
// ("A 63-year-old man ... Platelets are {plt}"). Every talk of the build is printed with its baked numbers and no brace may be left.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { builtinDecks, lazyDecks, loadBuiltin } from '../src/decks/registry.ts';
import { handoutHTML } from '../src/ui/deck/handout.ts';
import { bakedById } from '../src/ui/charts/baked/store.ts';
import { ensureChartsBaked } from './baked-decks.ts';

ensureChartsBaked();

test('no talk prints a reading as braces once its numbers are in', async () => {
  const ids = [...new Set([...builtinDecks().map((d) => d.id), ...lazyDecks().map((d) => d.id)])];
  const bad: string[] = [];
  for (const id of ids) {
    const d = (await loadBuiltin(id))!;
    const baked = bakedById(id);
    if (!baked) continue;
    const text = handoutHTML(d, baked.states.map((x) => (x?.fp ?? null) as never)).replace(/<style[\s\S]*?<\/style>/g, '').replace(/<script[\s\S]*?<\/script>/g, '');
    for (const m of text.matchAll(/\{[^}<]{1,40}\}/g)) bad.push(`${id}: ${m[0]}`);
  }
  assert.deepEqual(bad, [], 'a reading is printed as braces: resolve it with plainText at its slide (handout.ts)');
});
