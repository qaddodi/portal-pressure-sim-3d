// A figure the words cite is the guideline's, never read as the notes' own numbered figure (design lead, 15 Dec 2026: "Fig. 3" in a talk's prose after the page prints its own Fig. 3).
// The rule over every talk: in the printed words outside a "Sources:" line, every "Fig. N" says whose it is ("Baveno VIII Fig. 3", "AASLD 2024 Fig. 2" or "its Fig. 3" right after the guideline).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deckOrder, loadBuiltin } from '../src/decks/registry.ts';
import { handoutHTML } from '../src/ui/deck/handout.ts';

test('every talk: a printed "Fig. N" in the words names the guideline it belongs to', async () => {
  const bad: string[] = [];
  let cited = 0;
  for (const id of deckOrder()) {
    const d = (await loadBuiltin(id))!;
    const text = handoutHTML(d, []).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
    for (const sentence of text.split(/(?<=(?<!Figs?)[.?!])\s+/)) {
      if (/^\W*Sources?:/.test(sentence)) continue;
      for (const m of sentence.matchAll(/\bFigs?\. \d/g)) {
        const before = sentence.slice(0, m.index);
        cited++;
        if (!/(?:Baveno VIII|AASLD 2024|its|supplement) ?$/.test(before)) bad.push(`${id}: ${sentence.slice(Math.max(0, m.index! - 50), m.index! + 20)}`);
      }
    }
  }
  assert.ok(cited > 5, `${cited} figure citations judged`);
  assert.deepEqual(bad, [], 'a figure cited without its source reads as the notes\' own');
});
