import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { levelsOfCanvas, mipChain, flipRows, premultiplyInPlace, pictureOfCanvas } from '../src/scene/lobule/mip-chain.ts';

// The strands' and the plate's lower levels are made in the worker instead of by the GPU's blocking `generateMipmap` (107 to 148 ms a stain switch on a Mac, 5 Dec 2026).
// They must be the levels the GPU would have made: a plain 2 x 2 mean of the stored bytes, rounded half up, in the bitmap's own row order. This is the pixel comparison.

const rnd = (n: number, seed: number): Uint8Array => { const d = new Uint8Array(n); let x = seed; for (let i = 0; i < n; i++) { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; d[i] = x >>> 24; } return d; };
/** The reference: texel (x, y) of the next level is the mean of the four above, each channel rounded half up. Written out with no tricks. */
const reference = (src: Uint8Array, w: number, h: number): { w: number; h: number; data: number[] } => {
  const dw = Math.max(1, w >> 1), dh = Math.max(1, h >> 1), out: number[] = [];
  for (let y = 0; y < dh; y++) for (let x = 0; x < dw; x++) for (let c = 0; c < 4; c++) {
    let sum = 0;
    for (const [dy, dx] of [[0, 0], [0, 1], [1, 0], [1, 1]] as const) { const sy = Math.min(2 * y + dy, h - 1), sx = Math.min(2 * x + dx, w - 1); sum += src[(sy * w + sx) * 4 + c]!; }
    out.push(Math.floor((sum + 2) / 4));
  }
  return { w: dw, h: dh, data: out };
};

test('every level is the plain 2 x 2 mean of the one above, to 1 x 1, for the plate\'s shape and the strands\'', () => {
  for (const [w, h] of [[64, 64], [128, 64], [16, 4], [8, 1], [1, 8]] as const) {
    const d0 = rnd(w * h * 4, w * 31 + h), chain = mipChain(d0, w, h);
    let src: Uint8Array = d0, sw: number = w, sh: number = h, n = 0;
    while (sw > 1 || sh > 1) {
      const want = reference(src, sw, sh), got = chain[n]!;
      assert.equal(got.w, want.w); assert.equal(got.h, want.h);
      assert.deepEqual([...got.data], want.data, `${w}x${h} level ${n + 1}`);
      src = got.data; sw = want.w; sh = want.h; n++;
    }
    assert.equal(chain.length, n, 'down to 1 x 1, no level more');
    assert.equal(chain.length, Math.floor(Math.log2(Math.max(w, h))), 'the GPU\'s own count of levels below the first');
  }
});

test('a flat picture stays the same flat colour at every level (no drift from the rounding)', () => {
  const d = new Uint8Array(32 * 32 * 4).fill(173);
  for (const l of mipChain(d, 32, 32)) assert.ok(l.data.every((v) => v === 173));
});

test('the rows are in the bitmap\'s order (flipY: the canvas\'s last row first), and the colours premultiplied, before the levels are made', () => {
  const w = 4, h = 4, straight = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4; straight[o] = 200; straight[o + 1] = 100; straight[o + 2] = 50; straight[o + 3] = y * 60 + 15; }
  const flipped = flipRows(straight, w, h);
  assert.equal(flipped[3], 3 * 60 + 15, 'the first stored row is the canvas\'s last'); assert.equal(flipped[(h - 1) * w * 4 + 3], 15);
  const pm = Uint8Array.from(straight); premultiplyInPlace(pm);
  assert.equal(pm[0], Math.round((200 * 15) / 255)); assert.equal(pm[3], 15, 'alpha is never touched');
  const o = (3 * w) * 4; assert.equal(pm[o], Math.round((200 * 195) / 255));
  // the worker's whole step equals the same three in order, on a picture with a gradient from top to bottom
  const got = levelsOfCanvas(Uint8Array.from(straight), w, h), by = mipChain(flipRows(pm, w, h), w, h);
  assert.deepEqual(got.map((l) => [...l.data]), by.map((l) => [...l.data]));
  // and the picture's top (a stored last row) is where the gradient's start went: level 1 row 0 is the mean of stored rows 0 and 1 (canvas rows 3 and 2)
  assert.equal(got[0]!.data[3], Math.floor((195 + 195 + 135 + 135 + 2) / 4));
});

test('the worker asks for the levels with every painting and hands the buffers over (nothing is copied)', () => {
  // (the worker's painting steps are plate-worker.ts; the order they run in, and the levels, are plate-runner.ts: tests/plate-runner.test.ts)
  // (the picture the worker hands over, pictureOfCanvas, is level 0 and the same levels levelsOfCanvas makes; that each buffer is handed over is checked on the runner itself)
  const w = 8, h = 4, straight = Uint8Array.from({ length: w * h * 4 }, (_, i) => (i * 7) % 256);
  const pic = pictureOfCanvas(Uint8Array.from(straight), w, h, true, true), pm = Uint8Array.from(straight); premultiplyInPlace(pm);
  assert.deepEqual([...pic.data], [...flipRows(pm, w, h)], 'level 0: flipped and premultiplied');
  assert.deepEqual(pic.levels!.map((l) => [...l.data]), levelsOfCanvas(Uint8Array.from(straight), w, h).map((l) => [...l.data]), 'the levels: the same as before');
  assert.equal(pictureOfCanvas(Uint8Array.from(straight), w, h, false, false).levels, null);
  const lob = readFileSync('src/scene/micro3d/lobule3d.ts', 'utf8');
  assert.equal((lob.match(/levels: true/g) ?? []).length, 3, 'the plate on screen, the painting ahead and the next slide\'s painting all ask for them');
});
