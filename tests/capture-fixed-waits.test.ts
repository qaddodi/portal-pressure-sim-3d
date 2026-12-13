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

import { SETTLE_MS, CAPTURE_SETTLE_MS, settleHoldMs, setCaptureSettle } from '../src/ui/cards/arrival.ts';
import { lapseStartOf, dockItemOf, type FastItem } from '../src/ui/debug/audit/capture-fast-plan.ts';

test('a learner\'s cards always hold SETTLE_MS; the static capture holds two frames and puts it back', () => {
  assert.equal(settleHoldMs(), SETTLE_MS);
  setCaptureSettle(true);
  assert.equal(settleHoldMs(), CAPTURE_SETTLE_MS);
  assert.ok(CAPTURE_SETTLE_MS >= 32 && CAPTURE_SETTLE_MS < SETTLE_MS, 'two 60 Hz frames, never more than the app\'s own hold');
  setCaptureSettle(false);
  assert.equal(settleHoldMs(), SETTLE_MS);
});

test('a time-lapse slide is met at its days done untucked, tucked, then at day 0 untucked, tucked: its two rests flip once', () => {
  const end = { id: 'x', base: 'b', n: '3', title: 't', lapse: 'end', dock: false, step: null, edge: undefined, choice: undefined } as unknown as FastItem;
  const start = lapseStartOf(end)!, tucked = dockItemOf(end, 'tucked');
  assert.equal(start.lapse, 'start');
  // (capture-fast.ts `extra`: the second view first, day 0 after it; day 0's own second view follows it in turn)
  const later = [tucked, start];
  assert.deepEqual(later.map((i) => `${i.lapse}${i.dock ? ' tucked' : ' untucked'}`), ['end tucked', 'start untucked']);
  assert.equal(lapseStartOf(tucked), null, 'a second view has no day 0 of its own');
});

import { endTransitionOf, holdCssStill } from '../src/ui/debug/audit/capture-still-css.ts';

test('a transition run is ended for its own property only, and one that is over or missing is left', () => {
  const made = (transitionProperty: string, playState: string) => {
    const a = { transitionProperty, playState, finished: 0, finish() { a.finished++; } };
    return a;
  };
  const colour = made('color', 'running'), move = made('transform', 'running'), over = made('color', 'finished'), anim = { playState: 'running', finish() { throw new Error('an animation is never finished here'); } };
  const target = { getAnimations: () => [colour, move, over, anim] };
  assert.equal(endTransitionOf({ target, propertyName: 'color' }), 1);
  assert.deepEqual([colour.finished, move.finished, over.finished], [1, 0, 0]);
  assert.equal(endTransitionOf({ target: null, propertyName: 'color' }), 0);
  assert.equal(endTransitionOf({ target: {}, propertyName: 'color' }), 0);
});

test('the listener is put on the document once, in the capture phase, and taken off by the one that put it', () => {
  const on: { type: string; fn: unknown; cap: unknown }[] = [];
  const doc = {
    addEventListener: (type: string, fn: unknown, cap: unknown) => { on.push({ type, fn, cap }); },
    removeEventListener: (type: string, fn: unknown) => { const i = on.findIndex((x) => x.type === type && x.fn === fn); if (i >= 0) on.splice(i, 1); },
  } as unknown as Document;
  const off = holdCssStill(doc), again = holdCssStill(doc);
  assert.deepEqual(on.map((x) => [x.type, x.cap]), [['transitionrun', true]]);
  again(); assert.equal(on.length, 1, 'the second caller leaves it');
  off(); assert.equal(on.length, 0);
});
