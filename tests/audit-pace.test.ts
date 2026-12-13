import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extraView } from '../src/ui/debug/audit/capture-fast-plan.ts';
import { canSkipHold } from '../src/debug/snapshot/static/stable-quiet.ts';

test('expanded review preserves instrument views and default keeps all views', () => {
  for (const reduced of [false, true]) {
    assert.equal(extraView([''], reduced), undefined);
    assert.equal(extraView(['teaching', 'instrument'], reduced), 'instrument');
    assert.equal(extraView(['untucked', 'tucked'], reduced), reduced ? undefined : 'tucked');
  }
});
test('only a settled, idle page with loaded fonts, current claims and equal readings qualifies', () => {
  const ok = (before: string | undefined, awake = false, fonts = 'loaded', stale = 0, end = 'A') =>
    canSkipHold(before, awake, fonts, () => stale, () => end);
  assert.equal(ok('A'), true);
  assert.equal(ok(undefined), false);
  assert.equal(ok('A', true), false);
  assert.equal(ok('A', false, 'loading'), false);
  assert.equal(ok('A', false, 'loaded', 1), false);
  assert.equal(ok('A', false, 'loaded', 0, 'B'), false);
});

import { paceOfAddress, paceQuery, PACE_OFF } from '../src/ui/debug/audit/capture-pace.ts';
import { captureSrc } from '../src/ui/debug/audit/capture-outer.ts';

test('both speed options are off unless the address or the tick boxes ask', () => {
  assert.deepEqual(paceOfAddress('?audit=here'), PACE_OFF);
  assert.deepEqual(paceOfAddress('?audit=here&panels=expanded'), { skipTucked: true, fastQuiet: false });
  assert.deepEqual(paceOfAddress('?audit=here&quiet=stable'), { skipTucked: false, fastQuiet: true });
  assert.deepEqual(paceOfAddress('?audit=here&panels=all&quiet=0'), PACE_OFF);
  assert.equal(paceQuery(PACE_OFF), '');
  assert.equal(paceQuery({ skipTucked: true, fastQuiet: true }), '&panels=expanded&quiet=stable');
});
test('a capture frame gets the tick boxes, not the outer address\'s own flags, and the walk gets none', () => {
  const base = { speed: 20, pick: null, decks: null };
  const frame = (search: string, o: object) => captureSrc('/', search, { ...base, ...o });
  assert.equal(frame('?audit=1', { pace: PACE_OFF }), '/?audit=capture&speed=20');
  assert.match(frame('?audit=1', { pace: { skipTucked: true, fastQuiet: true } }), /&panels=expanded&quiet=stable/);
  // the outer address's flags are replaced by the boxes (unticked: off, whatever the address said)
  assert.doesNotMatch(frame('?audit=1&panels=expanded&quiet=stable', { pace: PACE_OFF }), /panels|quiet/);
  assert.doesNotMatch(frame('?audit=1', { fast: false, pace: { skipTucked: true, fastQuiet: true } }), /panels|quiet/);
});
