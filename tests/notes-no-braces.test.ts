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
  let printed = 0;
  for (const id of ids) {
    const d = (await loadBuiltin(id))!;
    const baked = bakedById(id);
    if (!baked) continue;
    printed++;
    const text = handoutHTML(d, baked.states.map((x) => (x?.fp ?? null) as never)).replace(/<style[\s\S]*?<\/style>/g, '').replace(/<script[\s\S]*?<\/script>/g, '');
    for (const m of text.matchAll(/\{[^}<]{1,40}\}/g)) bad.push(`${id}: ${m[0]}`);
  }
  assert.ok(printed > 40, `${printed} talks printed with their numbers`);
  assert.deepEqual(bad, [], 'a reading is printed as braces: resolve it with plainText at its slide (handout.ts)');
});

// The notes are a textbook: a sentence may not tell the reader to read the picture or the table "down", or say what the picture leaves out. Narrow on purpose: "shown" and
// "strip" are real words of medicine and of a figure's legend, so only the phrases the critic found are named.
const PICTURE_TALK = [
  /are shown instead/, /not shown here/, /\bthe figure lets\b/, /Compare the first\b/, /Read down the\b/, /Read from top to bottom/, /Read beside\b/,
  /The endoscope here stays/, /\bshown here\b/, /\bis shown only here\b/, /under that reference/,
  /earlier Baveno statement that/, /leaves standing/, /numbers shown are illustrative/, /these (values|numbers) are illustrative/, /stays here to show/, /centre\b/, /analogue/, /[.;:] [Hh]ere [a-z]/,
  /so it has no row/, /deliberately exaggerated/, /on carvedilol as shown/, /Read across/, /Read the rows/, /for each to standard care/,
];

test('no talk tells the reader how to read the picture', async () => {
  const ids = [...new Set([...builtinDecks().map((d) => d.id), ...lazyDecks().map((d) => d.id)])];
  const bad: string[] = [];
  for (const id of ids) {
    const d = (await loadBuiltin(id))!;
    const baked = bakedById(id);
    const text = handoutHTML(d, baked ? baked.states.map((x) => (x?.fp ?? null) as never) : []).replace(/<style[\s\S]*?<\/style>/g, '').replace(/<script[\s\S]*?<\/script>/g, '');
    for (const re of PICTURE_TALK) {
      const m = re.exec(text);
      if (m) bad.push(`${id}: ${text.slice(Math.max(0, m.index - 40), m.index + 60).replace(/\s+/g, ' ')}`);
    }
  }
  assert.ok(ids.length > 40, `${ids.length} talks read`);
  assert.deepEqual(bad, [], 'a sentence points at the picture: say the medicine in src/decks/say/prose.ts');
});
