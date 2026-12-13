// The audit's feedback judge (src/ui/debug/audit/answer-judge.ts) on what the page reads back from a question's card: right and wrong answers agree, a disagreement is named, and a card that holds
// more than one feedback block is a finding of its own (build 9ccf7294 read the first of many and called 150 right answers wrong: the first was option 1's hidden sizer, with no data-right).
import test from 'node:test';
import assert from 'node:assert/strict';
import { judgeFeedback, type FeedbackRead } from '../src/ui/debug/audit/answer-judge.ts';

const ask = { options: [
  { text: '8 mmHg', why: 'None of the 49 who bled had an HVPG less than 12 mmHg, so 8 is too low.', right: false },
  { text: '12 mmHg', why: 'None of the 49 who bled had an HVPG less than 12 mmHg.', right: true },
] };
const read = (o: Partial<FeedbackRead> = {}): FeedbackRead => ({ blocks: 1, said: 'true', line: `Right. ${ask.options[1]!.why}`, ...o });

test('a right answer shown right, and a wrong one shown wrong, agree', () => {
  assert.equal(judgeFeedback(ask, 1, read()), '');
  assert.equal(judgeFeedback(ask, 0, read({ said: 'false', line: `Not quite. The answer is B. ${ask.options[0]!.why}` })), '');
});

test('a card that says the opposite, or another option\'s reason, or no line, is named', () => {
  assert.match(judgeFeedback(ask, 1, read({ said: 'false' })), /is right as authored, the card says wrong/);
  assert.match(judgeFeedback(ask, 0, read({ said: 'true', line: 'Right. x' })), /is wrong as authored, the card says right/);
  assert.match(judgeFeedback(ask, 1, read({ line: 'Not quite. y' })), /its feedback line reads "Not quite\. y"/);
  assert.match(judgeFeedback(ask, 1, read({ line: 'Right. Something else entirely.' })), /not the authored explanation/);
  assert.match(judgeFeedback(ask, 1, read({ line: '' })), /no line for the option taken/);
  assert.match(judgeFeedback(ask, 1, read({ said: null })), /the card says nothing/);
  assert.match(judgeFeedback(ask, 1, null), /no feedback/);
  assert.match(judgeFeedback(ask, 5, read()), /no feedback/);
});

test('more than one feedback block is never read: it is the finding (the cause of the 150 false failures)', () => {
  assert.match(judgeFeedback(ask, 1, read({ blocks: 3 })), /holds 3 feedback blocks .* not one/);
  assert.match(judgeFeedback(ask, 1, read({ blocks: 0 })), /holds 0 feedback blocks/);
});

test('a reason that opens with its own verdict still reads as the authored reason (the "Right. Right." of overlay.ts is the slide\'s, not the judge\'s)', () => {
  const dup = { options: [{ text: 'a', why: 'Right. Only the time is open.', right: true }] };
  assert.equal(judgeFeedback(dup, 0, { blocks: 1, said: 'true', line: 'Right. Right. Only the time is open.' }), '');
});
