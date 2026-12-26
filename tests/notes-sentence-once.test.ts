// No printed sentence is printed twice in one block (15 Dec 2026, Variceal bleed page 11: "The bridge and the salvage TIPS follow." twice). A slide cut into cards hands each card the same note
// (overlay.ts SPLIT_PAGES); the notes print it once, whatever the words become after the textbook pairs (src/decks/say/textbook.ts textbookDeck).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { builtinDecks, lazyDecks, loadBuiltin } from '../src/decks/registry.ts';
import { handoutHTML } from '../src/ui/deck/handout.ts';

test('no block of any talk prints the same sentence twice', async () => {
  const ids = [...new Set([...builtinDecks().map((d) => d.id), ...lazyDecks().map((d) => d.id)])];
  const bad: string[] = [];
  let judged = 0;
  for (const id of ids) {
    const html = handoutHTML((await loadBuiltin(id))!);
    for (const block of html.split('<section class="slide">').slice(1)) {
      const body = block.split('</section>')[0]!.replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<\/(?:p|li|div|h\d)>/g, '\n').replace(/<[^>]+>/g, '');
      const seen = new Set<string>();
      for (const line of body.split('\n')) for (const sen of line.split(/(?<=[.?!])\s+/)) {
        const t = sen.replace(/\s+/g, ' ').trim();
        if (t.length < 25 || !/[.?!]$/.test(t)) continue;
        if (seen.has(t)) bad.push(`${id}: ${t.slice(0, 90)}`);
        seen.add(t);
        judged++;
      }
    }
  }
  assert.ok(judged > 5000, `${judged} sentences judged`);
  assert.deepEqual(bad, [], 'a sentence a block prints twice: the slide words or the pairs repeat it');
});
