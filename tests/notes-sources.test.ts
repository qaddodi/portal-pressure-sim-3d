// A block's source line names each document once: the slide's cite and the note's "Sources:" sentence merge (src/ui/deck/notes-model.ts mergeSources; editorial review, 15 Dec 2026),
// and no printed source line of any talk repeats a statement number of the same document.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeSources, notesOf } from '../src/ui/deck/notes-model.ts';
import { builtinDecks, lazyDecks, loadBuiltin } from '../src/decks/registry.ts';
import { textbookDeck } from '../src/decks/say/textbook.ts';

test('the same document\'s statement numbers merge, in order, once, a number a range covers left out; other citations keep their words', () => {
  assert.deepEqual(mergeSources(['Baveno VIII 5.4; PMID 23281973', 'Baveno VIII 5.3, 5.4; Villanueva, NEJM 2013']), ['Baveno VIII 5.3, 5.4', 'PMID 23281973', 'Villanueva, NEJM 2013']);
  assert.deepEqual(mergeSources(['Baveno VIII 5.22 to 5.24, 5.7', 'Baveno VIII 5.23, RA5.7']), ['Baveno VIII 5.7, 5.22 to 5.24, RA5.7']);
  assert.deepEqual(mergeSources(['AASLD 2024 statement 5', 'AASLD 2024 statements 7, 12']), ['AASLD 2024 statements 5, 7, 12']);
  assert.deepEqual(mergeSources(['AASLD 2024 statements 12']), ['AASLD 2024 statement 12']);
  assert.deepEqual(mergeSources(['AASLD 2024 Fig. 2, p. 1193', 'Lechowicz 2015']), ['AASLD 2024 Fig. 2, p. 1193', 'Lechowicz 2015']);
});

test('no printed source line repeats a statement number of one document', async () => {
  const ids = [...new Set([...builtinDecks().map((d) => d.id), ...lazyDecks().map((d) => d.id)])];
  const bad: string[] = [];
  let judged = 0;
  for (const id of ids) {
    const d = textbookDeck((await loadBuiltin(id))!);
    for (const b of notesOf(d)) {
      const seen = new Set<string>();
      for (const s of b.sources) {
        const m = /^(Baveno VIII|AASLD \d{4} statements?|PMIDs?) (.+)$/.exec(s);
        if (!m) continue;
        judged++;
        for (const l of m[2]!.split(/,\s*/)) { const k = `${m[1]} ${l}`; if (seen.has(k)) bad.push(`${id} #${b.n}: ${k}`); seen.add(k); }
      }
    }
  }
  assert.ok(judged > 230, `${judged} numbered source lines judged`);
  assert.deepEqual(bad, []);
});
