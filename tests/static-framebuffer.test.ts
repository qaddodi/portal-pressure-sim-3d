// The static renderer's capture framebuffer: one fixed size for a batch, one allocation for N slides (src/debug/snapshot/static/framebuffer.ts). Pure: no page, no canvas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFramebufferPool, createShotPools, fixedShotSize, pageSizeOf } from '../src/debug/snapshot/static/framebuffer.ts';

test('one allocation serves every slide of a batch at one size', () => {
  const made: [number, number][] = [];
  const pool = createFramebufferPool((w, h) => { made.push([w, h]); return { w, h }; });
  const size = fixedShotSize(1440, 900, 2);
  const first = pool.get(size);
  for (let i = 0; i < 500; i++) assert.equal(pool.get(fixedShotSize(1440, 900, 2)), first);
  assert.equal(pool.allocations, 1);
  assert.deepEqual(made, [[size.w, size.h]]);
});

test('a changed size makes one new buffer, drops the old one, and then holds', () => {
  const dropped: unknown[] = [];
  const pool = createFramebufferPool((w, h) => ({ w, h }), (b) => dropped.push(b));
  const a = pool.get(fixedShotSize(1000, 700, 2)), b = pool.get(fixedShotSize(1000, 701, 2));
  assert.notEqual(a, b);
  assert.deepEqual(dropped, [a]);
  assert.equal(pool.get(fixedShotSize(1000, 701, 2)), b);
  assert.equal(pool.allocations, 2);
  pool.release();
  assert.equal(pool.size, null);
  assert.deepEqual(dropped, [a, b]);
  pool.get(fixedShotSize(1000, 701, 2));
  assert.equal(pool.allocations, 3);
});

test('fixedShotSize is deterministic, rounded, and kept inside the device limits', () => {
  assert.deepEqual(fixedShotSize(402, 874, 3), fixedShotSize(402.2, 873.6, 3));
  const s = fixedShotSize(1440, 900, 2);
  assert.equal(s.dpr, 2); assert.equal(s.w, 2880); assert.equal(s.h, 1800);
  assert.equal(fixedShotSize(1440, 900, 1.99).key, fixedShotSize(1440, 900, 1.9999).key);   // quarter steps, rounded down: 1.99 and 1.9999 are one buffer
  assert.equal(fixedShotSize(1440, 900, 0.5).dpr, 1);
  assert.equal(fixedShotSize(1440, 900, NaN).dpr, 1);
  const big = fixedShotSize(3000, 2000, 4);
  assert.ok(big.w * big.h <= 12e6 * 1.01 && Math.max(big.w, big.h) <= 8192);
  const none = fixedShotSize(0, 900, 2);
  assert.equal(none.w, 0); assert.equal(none.h, 0);
});

test('the page canvas pool: a batch of slides at the viewport size allocates one canvas, and drops it on release', () => {
  type C = { width: number; height: number };
  let made = 0;
  const pools = createShotPools(fixedShotSize(1440, 900, 2), () => { made++; return { width: 0, height: 0 } as unknown as HTMLCanvasElement; });
  const first = pools.page.get(pageSizeOf(2880, 1800, pools.size)) as unknown as C;
  assert.deepEqual([first.width, first.height], [2880, 1800]);
  for (let i = 0; i < 100; i++) assert.equal(pools.page.get(pageSizeOf(2880, 1800, pools.size)) as unknown, first);
  assert.equal(made, 1); assert.equal(pools.page.allocations, 1);
  pools.page.release();
  assert.deepEqual([first.width, first.height], [0, 0]);
});

test('the shots take two page canvases in turn: a batch allocates two, never one per picture, and the second is dropped on release', () => {
  let made = 0;
  const pools = createShotPools(fixedShotSize(1440, 900, 2), () => { made++; return { width: 0, height: 0 } as unknown as HTMLCanvasElement; });
  const size = pageSizeOf(2880, 1800, pools.size);
  const a = pools.page.get(size) as unknown, b = pools.alt.get(size) as unknown;
  assert.notEqual(a, b);
  for (let i = 0; i < 50; i++) { assert.equal(pools.page.get(size) as unknown, a); assert.equal(pools.alt.get(size) as unknown, b); }
  assert.equal(made, 2);
  pools.alt.release();
  assert.equal((b as { width: number }).width, 0);
});
