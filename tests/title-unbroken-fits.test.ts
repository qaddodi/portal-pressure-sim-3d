// No title holds a run the card's line cannot: a glued last pair, a tied abbreviation or one long word is at most what the narrowest title line holds. 6 Dec, Lowering pressure 2:
// "decompensated cirrhosis" was glued as one run (glueLastWord's old 24-character cap), wider than the card's line, and its end was cut off at the card's edge on every screen.
// Every title of every built-in deck, as the card prints it (titleText).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SOURCE_IDS, loadSource } from '../src/decks/source.ts';
import { titleText, glueLastWord, TITLE_LINE_MIN_CHARS, UNBROKEN_MAX } from '../src/ui/cards/title-breaks.ts';

test('a glued pair is short enough for any title line; a long last pair is left to wrap', () => {
  assert.equal(glueLastWord('A patient with decompensated cirrhosis'), 'A patient with decompensated cirrhosis');
  assert.equal(glueLastWord('Portal pressure falls at rest'), 'Portal pressure falls at rest');
  assert.ok(UNBROKEN_MAX < TITLE_LINE_MIN_CHARS);
});

test('no title of any deck holds an unbroken run longer than a title line holds', async () => {
  const bad: string[] = [];
  let n = 0;
  for (const id of SOURCE_IDS) {
    const deck = await loadSource(id);
    for (const s of deck.slides as { title?: string; id?: string }[]) {
      if (typeof s.title !== 'string' || !s.title) continue;
      n++;
      for (const run of titleText(s.title).split(' ')) {
        const glued = run.includes(' ');
        if ((glued && run.length > UNBROKEN_MAX) || run.length > TITLE_LINE_MIN_CHARS) bad.push(`${id}/${s.id ?? '?'}: "${run.replace(/ /g, '_')}" (${run.length})`);
      }
    }
  }
  assert.ok(n > 100, `every deck's titles were read (${n})`);
  assert.deepEqual(bad, []);
});
