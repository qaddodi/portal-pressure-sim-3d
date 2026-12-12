// The question a slide asks keeps the FIRST answer (ui/deck/interact-state.ts): the audit's capture presses every option of it, so each press is made from the question asked again
// (capture-choices.ts reopenQuestion). Without it a second option was a picture of the first answer: One patient, ten years 18, build fd652199.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { useInteract } from '../src/ui/deck/interact-state.ts';
import { reopenQuestion } from '../src/ui/debug/audit/capture-choices.ts';

test('the room\'s first answer stands, and a second press is ignored until the question is asked again', () => {
  const st = useInteract.getState();
  st.open('ten-years/he-answer');
  useInteract.getState().commit('ten-years/he-answer', 0);
  useInteract.getState().commit('ten-years/he-answer', 1);
  assert.deepEqual([useInteract.getState().answer, useInteract.getState().committed], [0, true], 'the second option did not take: the card still says the first');
  assert.equal(reopenQuestion(), true);
  assert.deepEqual([useInteract.getState().answer, useInteract.getState().committed], [null, false]);
  useInteract.getState().commit('ten-years/he-answer', 1);
  assert.deepEqual([useInteract.getState().answer, useInteract.getState().committed], [1, true], 'asked again, the second option is the answer');
});

test('a question nobody answered is left alone', () => {
  useInteract.getState().open('ten-years/list');
  assert.equal(reopenQuestion(), false);
});
