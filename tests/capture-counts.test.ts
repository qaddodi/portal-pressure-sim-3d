// The capture's counts are one set of numbers: what the panel says when the run ends, the timing summary, and the report's picture row. Build 9ccf7294 said "1501 pictures" on the panel, "1632 pictures"
// in the report and 133 failed in the timing; build eb71cebd said 1335 and 1336 and "68 failed" with the report's own row reading "0 with an issue". They differ because the zip also keeps the picture of a
// check that failed (a wrong answer, a press that changed nothing), and because a slide that failed or could not be taken has none. Now every count says where the rest went.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pictureCounts, countsWords, timingSummaryText, type FastRow } from '../src/ui/debug/audit/capture-fast-plan.ts';
import { resultOfShots, causeOfNote, causesWords } from '../src/ui/debug/request/shots.ts';
import { isProblem } from '../src/ui/debug/stress/report.ts';
import { pictureScope } from '../src/ui/debug/request/gpu.ts';
import { hasStates } from '../src/ui/debug/audit/review-ui.ts';
import { appWorld } from '../src/ui/debug/request/world.ts';

const row = (status: FastRow['status'], code = ''): FastRow => ({ file: 'a', deck: 'd', stop: 0, beat: 0, id: 'x', status, code, note: '', prepareMs: 1, drawMs: 1, verifyMs: 1, totalMs: 3, draws: 1, phases: {}, tries: 1, frames: {}, shot: {}, log: [] } as unknown as FastRow);
const many = (n: number, status: FastRow['status'], code = ''): FastRow[] => Array.from({ length: n }, () => row(status, code));

test('the counts add up: what the zip holds is the taken pictures and those kept as evidence, and every other slide is named', () => {
  // (the Mac run on eb71cebd: 1335 taken, 1 press that changed nothing kept, 59 not still and 9 inconsistent with no picture; the report counted 1336 pictures)
  const mac = [...many(1335, 'taken'), ...many(1, 'failed', 'identical-picture'), ...many(59, 'failed', 'not-still'), ...many(9, 'failed', 'inconsistent')];
  const c = pictureCounts(mac);
  assert.deepEqual(c, { taken: 1335, kept: 1, skipped: 0, failedNone: 68 });
  assert.equal(c.taken + c.kept, 1336);
  assert.equal(countsWords(c), '1335 pictures taken; 1 more are in the zip as the evidence of a failed check; 68 failed with no picture.');
  // (the iPhone run on 9ccf7294: 1501 taken, 129 wrong answers and 2 unchanged presses kept, 186 moving slides not taken, 2 inconsistent: the report counted 1632)
  const phone = pictureCounts([...many(1501, 'taken'), ...many(129, 'failed', 'wrong-feedback'), ...many(2, 'failed', 'identical-picture'), ...many(186, 'skipped', 'unsupported-moving'), ...many(2, 'failed', 'inconsistent')]);
  assert.equal(phone.taken + phone.kept, 1632);
  assert.match(countsWords(phone), /^1501 pictures taken; 131 more are in the zip .*; 2 failed with no picture; 186 not taken \(no still of them is a true picture\)\.$/);
  assert.equal(countsWords({ taken: 10, kept: 0, skipped: 0, failedNone: 0 }), '10 pictures taken.');
});

test('the timing summary names the zip\'s own picture count beside the taken one', () => {
  const text = timingSummaryText([...many(3, 'taken'), ...many(2, 'failed', 'wrong-feedback'), ...many(1, 'failed', 'not-still')], {}, 1000);
  assert.match(text, /Pictures: 3 taken, 0 not taken \(no still of them\), 3 failed\./);
  assert.match(text, /In the zip: 5 pictures/);
});

test('an audit failure is a problem the report lists, and the report says what its notes are made of', () => {
  assert.ok(isProblem('42-history/06-01-x-choice02-one: AUDIT FAILURE, the picture after pressing "one" is byte-identical to the slide\'s own picture'));
  assert.ok(isProblem('Measuring HVPG 7: AUDIT FAILURE after pressing "8-mmhg": option 1 is wrong as authored, the card says wrong'));
  assert.equal(causeOfNote('Gastric varices 11.1: CAPTURE FAILED (not-still): the page was still moving'), 'not-still');
  assert.equal(causeOfNote('Stiffness 3.1: CAPTURE FAILED (inconsistent): the question and the slide are not one patient'), 'inconsistent');
  assert.equal(causeOfNote('Portal vein thrombosis 2.1: not taken (unsupported-moving): the slide carries a moving doppler trace'), 'unsupported-moving');
  assert.equal(causeOfNote('Measuring HVPG 7: AUDIT FAILURE after pressing "x"'), 'wrong answer or unchanged press');
  assert.equal(causesWords(['a: CAPTURE FAILED (not-still): x', 'b: CAPTURE FAILED (not-still): x', 'c: CAPTURE FAILED (inconsistent): y']), '2 not-still, 1 inconsistent');
});

test('the report\'s picture row itemises its notes and counts the slides not taken apart from the failures', () => {
  const world = appWorld();
  const scope = pictureScope('?req=feature:junctions', world, { checks: ['layout', 'motion', 'pictures'], sizes: ['mac'] })!;
  const notes = ['A 1.1: CAPTURE FAILED (not-still): moving', 'A 2.1: CAPTURE FAILED (not-still): moving', 'B 3.1: CAPTURE FAILED (inconsistent): two patients',
    'C 4.1: AUDIT FAILURE, the picture after pressing "x" is byte-identical to the slide\'s own picture', 'D 5.1: not taken (unsupported-moving): a moving doppler trace'];
  const info = { build: { commit: 'abcdef0123456789', branch: '', engine: '', dirty: false }, runner: 'gpu', startedAt: '2026-12-13T00:00:00.000Z', seconds: 1, device: 'a Mac' };
  const res = resultOfShots({ scope, info, shots: [], ends: [{ layout: 'Mac', notes, ended: 'stopped' }], checks: scope.checks, validity: [], notJudged: [], isProblem });
  const summary = res.checks.find((c) => c.id === 'pictures')!.summary;
  assert.match(summary, /4 frame or capture notes \(2 not-still, 1 inconsistent, 1 wrong answer or unchanged press\)/);
  assert.match(summary, /1 slides not taken \(no still of them is a true picture\)/);
  assert.equal(res.findings.length, 4, 'the not-taken slide is no finding: nothing failed');
});

test('the Mac run\'s own file names (a talk folder, no size folder) are a run with states: the AI exports were hidden there on eb71cebd, which predates 8f51bf293', () => {
  const names = ['01-hvpg/01-01-title.json', '01-hvpg/07-01-hvpg-and-bleeding-in-93-patients-choice01-8-mmhg.json', '01-hvpg/07-01-hvpg-and-bleeding-in-93-patients-choice01-8-mmhg.jpg',
    '29-treatment/18-01-check-choice03-why-does-the-α1-effect-of-carvedilol-add.json', 'timing.csv', 'REPORT.md', 'findings.json', 'sections/01-deck-hvpg.md'];
  assert.equal(hasStates(names), true);
  assert.equal(hasStates(names.filter((n) => !/^\d\d-/.test(n))), false, 'nothing but the top files: no state');
});
