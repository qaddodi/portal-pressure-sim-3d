// The printed Lecture notes read as a medical textbook (owner, 14 Dec 2026: "Need to review the content so it doesn't refer to a 'card' or something weird like that or a tile or
// whatever. The notes need to read like a medical textbook"). The talks keep their own words on the slides and in the Presenter view; the notes print the textbook wording of
// src/decks/say/textbook.ts. These rules hold it:
//   1. no printed word of any built-in talk names the app's things, the talk, its slides or the room (NOT_TEXTBOOK), the cover and the foot included;
//   2. every pair of TEXTBOOK still matches words a talk has (a talk reworded leaves its pair behind: remove it), and changes them;
//   3. the slides keep their words: only the notes take the textbook wording;
//   4. a script of your own, whose words no pair covers, prints no "Tap X:", no "drag", no "the room" and no "the X talk".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { builtinDecks, lazyDecks, loadBuiltin } from '../src/decks/registry.ts';
import { handoutHTML } from '../src/ui/deck/handout.ts';
import { userDeck } from '../src/ui/deck/user-deck.ts';
import { TEXTBOOK, NOT_TEXTBOOK, textbook, textbookDeck } from '../src/decks/say/textbook.ts';
import type { Deck } from '../src/decks/schema.ts';

const IDS = [...new Set([...builtinDecks().map((d) => d.id), ...lazyDecks().map((d) => d.id)])];
const all = async (): Promise<Deck[]> => Promise.all(IDS.map(async (id) => (await loadBuiltin(id))!));

/** The words a page prints, as a reader sees them: the notes' body without the screen-only bar, its tags and its entities. */
const printed = (html: string): string => html.replace(/^[\s\S]*<body>/, '').replace(/<div class="bar"[\s\S]*?<\/div>/, '')
  .replace(/<\/(?:p|li|h1|h2)>/g, '\n').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"');

/** Every word a talk writes that the notes can print. */
const wordsOf = (d: Deck): string[] => [d.summary, ...d.objectives, ...d.checks.flat(), ...(d.sections ?? []).map(([n]) => n), ...d.slides.flatMap((s) => [
  s.kicker, s.title, s.line, s.caveat, s.notes, s.vignette, s.question, s.caseQ, s.interact?.prompt, ...(s.ask ?? []),
])].filter((t): t is string => !!t);

test('no printed word of any talk names a card, a tile, a button, the talk, its slides or the room', async () => {
  const bad: string[] = [];
  for (const d of await all()) {
    for (const line of printed(handoutHTML(d)).split('\n')) {
      for (const sen of line.split(/(?<=[.?!])\s+/)) {
        const t = sen.replace(/\s+/g, ' ').trim();
        const hit = NOT_TEXTBOOK.map((re) => re.exec(t)?.[0]).find(Boolean);
        if (hit) bad.push(`${d.id}: "${hit}" in ${t.slice(0, 140)}`);
      }
    }
  }
  assert.deepEqual(bad, [], 'give the sentence its textbook wording in src/decks/say/textbook.ts (TEXTBOOK), keeping every fact, number and citation');
});

test('every textbook pair still matches words a talk has, and changes them', async () => {
  const words = (await all()).flatMap(wordsOf);
  const stale = TEXTBOOK.filter(([from]) => !words.some((w) => w.includes(from))).map(([from]) => from.slice(0, 100));
  assert.deepEqual(stale, [], 'a talk was reworded: remove its pair');
  assert.deepEqual(TEXTBOOK.filter(([from, to]) => from === to).map(([f]) => f), []);
  assert.equal(new Set(TEXTBOOK.map(([f]) => f)).size, TEXTBOOK.length, 'each pair once');
});

test('the slides keep their own words: only the notes take the textbook wording', async () => {
  const d = (await loadBuiltin('circulation'))!;
  const before = JSON.stringify(d), tb = textbookDeck(d);
  assert.equal(JSON.stringify(d), before, 'the talk is not changed in place');
  const wall = d.slides.find((s) => s.id === 'wall')!;
  assert.match(wall.notes ?? '', /the card's 100 nm/, 'the Presenter view keeps the speaker\'s words');
  assert.match(tb.slides.find((s) => s.id === 'wall')!.notes ?? '', /; the model's 100 nm is a round figure/);
  assert.doesNotMatch(printed(handoutHTML(d)), /the card's 100 nm/);
});

test('a script of your own prints as a textbook too: no "Tap X:", no dragging, no room, no talk', () => {
  assert.equal(textbook('Tap Pressure drop: the sinusoids light up. The HVPG is 14 mmHg.'), 'The sinusoids light up. The HVPG is 14 mmHg.');
  assert.equal(textbook('Drag the slider to watch it. Ask the room what they expect. Varices form.'), 'Varices form.');
  assert.equal(textbook('Collaterals follow (the “Collaterals and varices” talk).'), 'Collaterals follow (“Collaterals and varices”).');
  // (a sentence with a number is never dropped whole: it is a fact, and waits for its own wording)
  assert.equal(textbook('Drag it to 12 mmHg.'), 'Drag it to 12 mmHg.');
  // (a sentence that names the Next key is the speaker's, as the notes always left it out)
  assert.equal(textbook('Press Next to step through it: the puncture.'), '');
  const mine = userDeck({ id: 'm1', title: 'Mine', summary: 's', steps: [
    { title: 'One', preset: 'healthy', notes: 'Tap Pressure drop: the sinusoids carry the drop. Drag the slider and watch. The “Ascites” talk shows the rest.' },
    { title: 'Two', preset: 'healthy', notes: 'Wait for the room to choose. Portal flow rises after a meal.' },
  ] } as never);
  const page = printed(handoutHTML(mine));
  for (const re of NOT_TEXTBOOK) assert.doesNotMatch(page, re);
  assert.match(page, /The sinusoids carry the drop\./);
  assert.match(page, /“Ascites” shows the rest\./);
  assert.match(page, /Portal flow rises after a meal\./);
});
