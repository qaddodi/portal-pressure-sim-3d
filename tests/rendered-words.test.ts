// 13 Dec, Mohammad's 5ee9e342 review: the capture's same-patient check read the CSPH cut-off 10 and the patient's HVPG 16.6 as one number, "1016.6". `innerText` joins two inline elements
// that sit side by side with nothing between them; the snapshot now reads its card words from the text nodes (src/debug/snapshot/rendered-words.ts), a space where one element ends.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { wordsOfNodes, type WordNode, type WordParent } from '../src/debug/snapshot/rendered-words.ts';
import { gradientReads, inconsistentReads } from '../src/debug/snapshot/readiness.ts';

const el = (shown = true): WordParent => ({ checkVisibility: () => shown });
const text = (v: string, parent: WordParent | null): WordNode => ({ nodeType: 3, nodeValue: v, parentElement: parent });

test('two neighbouring elements are two words, one element\'s own pieces are one', () => {
  const tick = el(), value = el(), name = el(), unit = el();
  assert.equal(wordsOfNodes([text('HVPG', name), text('10', tick), text('16.6', value), text('mmHg', unit)]), 'HVPG 10 16.6 mmHg');
  const one = el();
  assert.equal(wordsOfNodes([text('16', one), text('.', one), text('6', one)]), '16.6', 'a number set as three text nodes of one span stays whole');
});

test('what is not drawn is left out as innerText leaves it', () => {
  const on = el(), off = el(false), on2 = el();
  assert.equal(wordsOfNodes([text('HVPG 16.6', on), text('88.8', off), text('mmHg', on2)]), 'HVPG 16.6 mmHg', 'a hidden sizer or display:none part');
});

test('a stop held beside its pill is written against its word', () => {
  const a = el(), b = el(), c = el();
  assert.equal(wordsOfNodes([text('The HVPG is ', a), text('16.6 mmHg', b), text('.', c), text(' (', a), text('10', b), text(')', c)]), 'The HVPG is 16.6 mmHg. (10)');
});

test('the CSPH cut-off 10 beside the HVPG 16.6 is no 1016.6 (the 13 Dec review)', () => {
  const glued = '[ladder] HVPG CSPH 5 1016.6 mmHg';
  assert.equal(gradientReads(glued).get('HVPG')?.get('ladder')?.has(1016.6), true, 'the old text: the read took the glue for a reading');
  const n = [el(), el(), el(), el(), el(), el()];
  const apart = wordsOfNodes([text('HVPG', n[0]!), text('CSPH', n[1]!), text('5', n[2]!), text('10', n[3]!), text('16.6', n[4]!), text('mmHg', n[5]!)]);
  assert.equal(apart, 'HVPG CSPH 5 10 16.6 mmHg');
  const got = gradientReads(`[ladder] ${apart}`).get('HVPG')?.get('ladder');
  assert.deepEqual([...got ?? []], [16.6]);
  assert.deepEqual(inconsistentReads(`[teach] The HVPG is 16.6 mmHg | [ladder] ${apart}`), []);
});
