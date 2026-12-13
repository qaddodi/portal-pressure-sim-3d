// The static capture's fixed waits, cut where a check did the same work twice (his d34fa43a brief, warm pictures 195 to 272 ms: still 26, settle still 35, layout 31, commit 31, quiet 24):
//  - the still check puts the page's fades at their end first, as the layout step does, and does not wait for each in its own time (finish-css.ts);
//  - the commit's second page frame is skipped when the first left the layout as the settle step solved it (stable-quiet.ts canSkipSecondFrame).
import test from 'node:test';
import assert from 'node:assert/strict';
import { finishCssNow, setFinishFades, finishFadesOn } from '../src/debug/snapshot/static/finish-css.ts';
import { canSkipSecondFrame, earlySolveStands } from '../src/debug/snapshot/static/stable-quiet.ts';

type Fake = { playState: string; effect: { getComputedTiming(): { endTime: number } }; finish(): void };
const anim = (endTime: number, state = 'running'): Fake => { const a: Fake = { playState: state, effect: { getComputedTiming: () => ({ endTime }) }, finish() { a.playState = 'finished'; } }; return a; };
const docOf = (list: Fake[]): Document => ({ getAnimations: () => list }) as unknown as Document;

test('a fade that has an end is finished now, a loop is left, a finished one is not touched again', () => {
  const fade = anim(300), loop = anim(Infinity), done = anim(100, 'finished');
  assert.equal(finishCssNow(docOf([fade, loop, done])), 1);
  assert.equal(fade.playState, 'finished');
  assert.equal(loop.playState, 'running');
});

test('an animation that will not finish does not stop the rest being read', () => {
  const bad = { playState: 'running', effect: { getComputedTiming: () => { throw new Error('no'); } }, finish() {} } as unknown as Fake;
  assert.doesNotThrow(() => finishCssNow(docOf([bad])));
});

test('finishing is off until the static method switches it on', () => {
  assert.equal(finishFadesOn(), false);
  setFinishFades(true); assert.equal(finishFadesOn(), true);
  setFinishFades(false); assert.equal(finishFadesOn(), false);
});

test('the commit keeps its second frame unless the first left the solved layout exactly as it was', () => {
  const none = () => 0, one = () => 1;
  assert.equal(canSkipSecondFrame('a|b|0', 'loaded', none, () => 'a|b|0'), true);
  assert.equal(canSkipSecondFrame(undefined, 'loaded', none, () => 'a|b|0'), false, 'no solve to compare with');
  assert.equal(canSkipSecondFrame('a|b|0', 'loaded', none, () => 'a|c|0'), false, 'a name moved');
  assert.equal(canSkipSecondFrame('a|b|0', 'loaded', one, () => 'a|b|0'), false, 'a painted chip is missing from the claims');
  assert.equal(canSkipSecondFrame('a|b|0', 'loading', none, () => 'a|b|0'), false, 'a font is still arriving');
});

test('the layout solved beside the still check is used only when everything it stood on still holds', () => {
  const e = { converged: true, reading: 'a|b|0' };
  assert.equal(earlySolveStands(e, '', false, 'a|b|0', 0), true);
  assert.equal(earlySolveStands(null, '', false, 'a|b|0', 0), false, 'no early solve was started');
  assert.equal(earlySolveStands({ converged: false, reading: 'a|b|0' }, '', false, 'a|b|0', 0), false, 'it did not settle');
  assert.equal(earlySolveStands(e, 'moving: camera', false, 'a|b|0', 0), false, 'the page was not still when the check ended');
  assert.equal(earlySolveStands(e, '', true, 'a|b|0', 0), false, 'a plate was painted since: the names moved');
  assert.equal(earlySolveStands(e, '', false, 'a|c|0', 0), false, 'a name moved after the solve');
  assert.equal(earlySolveStands(e, '', false, 'a|b|0', 1), false, 'a painted chip is not in the claims');
});
