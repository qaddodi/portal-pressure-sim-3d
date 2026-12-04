// The talk menu's started talk (Mohammad's pick 1, 4 Dec 2026, "Slide 5 of 11"; docs/approved/talks-menu.md): the row names the slide it stopped on in words.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startedWord } from '../src/ui/menu/umenu-logic.ts';

test('a talk left at its fifth stop of eleven reads "Slide 5 of 11", the stop counted from one', () => {
  assert.equal(startedWord(4, 11), 'Slide 5 of 11');
  assert.equal(startedWord(18, 25), 'Slide 19 of 25');
});

test('the preview\'s Resume names the same slide the row does', async () => {
  const { W } = await import('../src/ui/deck/words.ts');
  assert.equal(W.resumeAt(5), 'Resume slide 5');
  assert.match(startedWord(4, 11), /Slide 5 /);
});
