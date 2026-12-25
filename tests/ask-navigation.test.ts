// One navigation rule for every slide that opens on a card of its own, a case, a question (`question`, `caseQ`) or an `interact` (owner, 2 Dec 2026): the card is met going forward,
// by Next or by a jump forward, and never on the way back, by Back or a jump back. A question's card was met on Back and skipped on a jump, a case's the other way round.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stopsOf, next, back, goto, viewAt } from '../src/ui/deck/presenter-machine.ts';
import { caseOf, type Deck } from '../src/decks/schema.ts';
import { toDeck } from '../src/decks/hp/deck.ts';
import { authorDeck } from '../src/decks/author.ts';
import { noteAnswered, openingAt, forgetAnswered } from '../src/ui/deck/answered.ts';
import { loadSource, SOURCE_IDS } from '../src/decks/source.ts';

const slides = [
  { id: 'a', title: 'A', line: 'a' },
  { id: 'b', title: 'B', line: 'b', vignette: 'A man.' },
  { id: 'c', title: 'C', line: 'c', interact: { prompt: 'Guess', commit: { kind: 'choose', options: [{ text: 'A', why: 'a' }, { text: 'B', right: true, why: 'b' }] } } },
  { id: 'd', title: 'D', line: 'd' },
] as never[];

function rule(deck: Deck, label: string): number {
  const stops = stopsOf(deck);
  let cards = 0;
  deck.slides.forEach((s, i) => {
    const at = i + 1, st = stops[at]!;
    if (st.kind !== 'slide' || !caseOf(s)) return;
    cards++;
    assert.equal(viewAt(stops, { stop: at, beat: 0 }).words, 'case', `${label}/${s.id}: beat 0 is the card`);
    assert.deepEqual(goto(stops, at), { stop: at, beat: 1 }, `${label}/${s.id}: a start, a link or a jump back lands on the slide`);
    assert.deepEqual(goto(stops, at, { case: true }), { stop: at, beat: 0 }, `${label}/${s.id}: a jump forward meets the card`);
    assert.deepEqual(next(stops, { stop: at - 1, beat: stops[at - 1]!.kind === 'slide' ? (stops[at - 1] as { beats: number }).beats - 1 : 0 }), { stop: at, beat: 0 }, `${label}/${s.id}: Next walks onto the card`);
    assert.deepEqual(back(stops, { stop: at, beat: 1 }), at === 0 ? { stop: 0, beat: 0 } : { stop: at - 1, beat: stops[at - 1]!.kind === 'slide' ? (stops[at - 1] as { beats: number }).beats - 1 : 0 }, `${label}/${s.id}: Back from the answer goes to the slide before, never onto the card`);
    assert.notDeepEqual(back(stops, { stop: at + 1, beat: 0 }), { stop: at, beat: 0 }, `${label}/${s.id}: Back from the next slide lands past the card`);
  });
  return cards;
}

test('every kind of card (case, interact) is met going forward only', () => {
  assert.equal(rule(toDeck(authorDeck('nav', 'Nav', { slides }).deck), 'mine'), 2);
});

test('and so is a question slide and a case question, in every talk', async () => {
  let n = 0;
  for (const id of SOURCE_IDS) n += rule(toDeck(await loadSource(id)), id);
  assert.ok(n > 100, `${n} slides open on a card`);
});

test('a talk opened at a question asks it again until this tab has answered it (his card, 25 Dec 2026)', () => {
  const stops = stopsOf(toDeck(authorDeck('again', 'Again', { slides }).deck));
  forgetAnswered();
  const open = (i: number) => openingAt('again', stops, goto(stops, i));
  assert.deepEqual(open(3), { stop: 3, beat: 0 }, 'a reload or a link meets the question');
  assert.deepEqual(open(2), { stop: 2, beat: 1 }, 'a case with no question still opens on the slide');
  assert.deepEqual(open(4), goto(stops, 4), 'a slide with no card is left alone');
  noteAnswered('again', stops, { stop: 3, beat: 0 });
  assert.deepEqual(open(3), { stop: 3, beat: 0 }, 'standing on the question is not answering it');
  noteAnswered('again', stops, { stop: 3, beat: 1 });
  assert.deepEqual(open(3), { stop: 3, beat: 1 }, 'once the answer has been shown it opens on the answer');
  assert.deepEqual(openingAt('other', stops, goto(stops, 3)), { stop: 3, beat: 0 }, 'each talk keeps its own');
});
