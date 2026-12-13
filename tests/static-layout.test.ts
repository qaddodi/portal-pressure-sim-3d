// The static layout solve's pure loop (src/debug/snapshot/static/fixed-point.ts): bounded passes, a fixed point is equal readings running, and the module flag is off by default.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fixedPoint } from '../src/debug/snapshot/static/fixed-point.ts';

const seq = (xs: string[]) => { let n = 0; return () => xs[Math.min(n++, xs.length - 1)]!; };

test('a layout that is the same twice running is a fixed point after two steps', async () => {
  const r = await fixedPoint(seq(['a', 'a']), { max: 6 });
  assert.equal(r.converged, true);
  assert.equal(r.steps, 2);
});

test('readings that move are stepped until they stop, and the log keeps each one', async () => {
  const r = await fixedPoint(seq(['a', 'b', 'c', 'c', 'c']), { max: 6 });
  assert.equal(r.converged, true);
  assert.equal(r.steps, 4);
  assert.deepEqual(r.readings, ['a', 'b', 'c', 'c']);
});

test('a layout that never settles stops at the bound and says so', async () => {
  let n = 0;
  const r = await fixedPoint(() => String(n++), { max: 5 });
  assert.equal(r.converged, false);
  assert.equal(r.steps, 5);
  assert.equal(n, 5);
  assert.match(r.why, /kept changing/);
});

test('an equal reading with something still pending is not a fixed point, and its reason is kept', async () => {
  let left = 2;
  const r = await fixedPoint(() => 'same', { max: 6, why: () => (left-- > 0 ? '1 painted chip(s) are not in the keep-out list' : '') });
  assert.equal(r.converged, true);
  assert.equal(r.steps, 3);
  const stuck = await fixedPoint(() => 'same', { max: 3, why: () => 'a placement is still running' });
  assert.equal(stuck.converged, false);
  assert.equal(stuck.why, 'a placement is still running');
});

test('the step is awaited in order, once per pass, and each pass is given its number', async () => {
  const seen: number[] = [];
  await fixedPoint(async (i) => { await Promise.resolve(); seen.push(i); return i < 2 ? String(i) : 'z'; }, { max: 8 });
  assert.deepEqual(seen, [0, 1, 2, 3]);
});

test('calm of 1 takes the first reading, calm of 3 needs three equal ones', async () => {
  assert.equal((await fixedPoint(seq(['a']), { max: 4, calm: 1 })).steps, 1);
  assert.equal((await fixedPoint(seq(['a', 'a', 'a']), { max: 4, calm: 3 })).steps, 3);
  assert.equal((await fixedPoint(seq(['a', 'a', 'b', 'b', 'b']), { max: 6, calm: 3 })).steps, 5);
});

test('max 0 takes no step and is not converged', async () => {
  const r = await fixedPoint(() => 'a', { max: 0 });
  assert.equal(r.converged, false);
  assert.equal(r.steps, 0);
});

test('a seed that the first step leaves as it stood is calm after one step; a step that moves it is not', async () => {
  const same = await fixedPoint(seq(['a', 'a']), { max: 6, seed: 'a' });
  assert.equal(same.converged, true);
  assert.equal(same.steps, 1, 'the layout before the pass equals the layout after it: two equal readings');
  const moved = await fixedPoint(seq(['b', 'b']), { max: 6, seed: 'a' });
  assert.equal(moved.converged, true);
  assert.equal(moved.steps, 2, 'a layout the pass changed is confirmed by a second one');
  const stale = await fixedPoint(() => 'a', { max: 3, seed: 'a', why: () => '1 painted chip(s) are not in the keep-out list' });
  assert.equal(stale.converged, false, 'a missing chip stops it however equal the readings');
});
