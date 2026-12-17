import { test } from 'node:test';
import assert from 'node:assert/strict';
import { algorithmOf, onceEach } from '../src/ui/deck/handout.ts';

// An algorithm (a flowchart with the patient's path lit) prints once in a talk whichever branch a slide lights (17 Dec review, kind I: carvedilol Figs. 12 and 13, ascites Fig. 25).
const lit = (algo: string, branch: string): string => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 558 300" aria-label="${algo}, the patient's path lit. ${branch}"><g>${branch}</g></svg>`;
const blocks = (...ids: string[]) => ids.map((id) => ({ parts: [{ id }] })) as never;

test('the same algorithm lit on another branch is the one chart: the first prints, the later one does not', () => {
  const a = lit('Hold or restart carvedilol', 'reduce'), b = lit('Hold or restart carvedilol', 'restart'), c = lit('Stopping carvedilol once the cause is treated', 'stop');
  assert.equal(algorithmOf(a), 'Hold or restart carvedilol');
  assert.equal(algorithmOf('<svg aria-label="Pressure from gut to heart: Intestine 23"></svg>'), '');
  const out = onceEach(blocks('s1', 's2', 's3'), new Map([['s1', [a]], ['s2', [b]], ['s3', [c]]]));
  assert.deepEqual([...out.keys()], ['s1', 's3'], 'the second lighting of the first algorithm is left out; another algorithm stays');
});

test('a comparison of several pictures on one slide still prints whole', () => {
  const a = lit('Hold or restart carvedilol', 'reduce'), b = lit('Hold or restart carvedilol', 'restart');
  const out = onceEach(blocks('s1'), new Map([['s1', [a, b]]]));
  assert.equal(out.get('s1')!.length, 2);
});
