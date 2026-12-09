// The case capture's stop-card checks judge the card the way the app words it (a start stop's title is the app's own line, not its moment's), and a stop that opens
// a Tests card by itself has its arrival screen kept apart from its own card's picture (9 Dec, build 9369d93e's log: "still not still ... stop card has not taken this stop's words" and
// "the button X is not on the card" on every start stop and from the scope stop on).
import test from 'node:test';
import assert from 'node:assert/strict';
import { stopTitle, START_TITLE } from '../src/ui/case/words.ts';
import { openedBase, stopBase, picturesOf, type CaseRec } from '../src/ui/debug/audit/capture-cases-plan.ts';

test('a start stop prints the app words, so the capture compares with them', () => {
  assert.equal(stopTitle({ type: 'start', title: 'Refractory ascites' }), START_TITLE);
  assert.equal(stopTitle({ type: 'key', title: 'Band (EVL)' }), 'Band (EVL)');
});

test('the arrival picture of a stop that opens a card is named and listed', () => {
  const base = stopBase(6, 70, 'Esophageal varix ruptured');
  assert.equal(openedBase(base), `${base}-opens`);
  const rec = { stops: [{ picture: 'a', opened: 'b', pulled: null, looks: [] }] } as unknown as CaseRec;
  assert.deepEqual(picturesOf(rec), ['a', 'b']);
});
