// new-feature: src/ui/deck/notes-list
// ?notes alone lists the talks to pick printed notes from: the menu's own list, without loading the app.
import test from 'node:test';
import assert from 'node:assert/strict';
import { getWords, listGroups, notesHref } from '../src/ui/deck/notes-list/picks.ts';
import { presentTopics } from '../src/ui/menu/library.ts';

test('the list is the menu’s Present list: every talk once, under the same headings, in the same order', () => {
  const list = listGroups(), menu = presentTopics();
  assert.deepEqual(list.map((g) => [g.label, g.talks.map((t) => t.id)]), menu.map((g) => [g.label, g.decks.map((d) => d.id)]));
  assert.ok(list.every((g) => g.talks.every((t) => t.title)));
});

test('the address names the picked talks in order, as a PDF, and says when no figure is wanted', () => {
  assert.equal(notesHref(['hvpg'], false), './?notes=hvpg&tab&nofig');
  assert.equal(notesHref(['hvpg', 'varices'], true), './?notes=hvpg,varices&tab');
  assert.equal(new URLSearchParams(notesHref(['hvpg', 'varices'], true).slice(3)).get('notes'), 'hvpg,varices');
  assert.deepEqual([0, 1, 3].map(getWords), ['Get notes', 'Get notes for 1 talk', 'Get notes for 3 talks']);
});
