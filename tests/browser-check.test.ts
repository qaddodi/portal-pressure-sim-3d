// new-feature: scripts/browser-check.mjs (the judging half of the real browser check; the walk itself needs a browser)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crc32, deflateSync } from 'node:zlib';
import { BLANK_UNDER, CLEAR_UNDER, cardFaults, decodePng, figureShares, isNoise } from '../scripts/browser-lib.mjs';
import { jobs, parseArgs } from '../scripts/browser-check.mjs';

/** An 8-bit RGB PNG of `w` by `h`, painted by `colour`, each row with the filter `filter`. */
function png(w: number, h: number, colour: (x: number, y: number) => number[], filter = 0): Buffer {
  const rows = Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => colour(x, y)).flat());
  const paeth = (a: number, b: number, c: number) => { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); return pa <= pb && pa <= pc ? a : pb <= pc ? b : c; };
  const raw = rows.flatMap((row, y) => [filter, ...row.map((v, i) => {
    const a = i >= 3 ? row[i - 3] : 0, b = y ? rows[y - 1][i] : 0, c = i >= 3 && y ? rows[y - 1][i - 3] : 0;
    return (v - [0, a, b, (a + b) >> 1, paeth(a, b, c)][filter]) & 255;
  })]);
  const chunk = (type: string, data: Buffer) => { const len = Buffer.alloc(4), crc = Buffer.alloc(4), body = Buffer.concat([Buffer.from(type), data]); len.writeUInt32BE(data.length); crc.writeUInt32BE(crc32(body)); return Buffer.concat([len, body, crc]); };
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(Buffer.from(raw))), chunk('IEND', Buffer.alloc(0))]);
}
const paper = [241, 235, 224], vein = [80, 90, 200];
const picture = (x: number, y: number) => (x >= 20 && x < 60 && y >= 40 && y < 160 ? vein : paper);

test('a screenshot is read back the same whatever filter its rows were written with', () => {
  const plain = decodePng(png(80, 200, picture));
  for (const filter of [1, 2, 3, 4]) assert.ok(decodePng(png(80, 200, picture, filter)).pixels.equals(plain.pixels), `filter ${filter}`);
  assert.deepEqual([...plain.pixels.subarray((40 * 80 + 20) * 3, (40 * 80 + 20) * 3 + 3)], vein);
});

test('a figure that drew is measured; a flat canvas is blank; a card over it leaves none clear', () => {
  const img = decodePng(png(80, 200, picture));
  const open = figureShares(img, []);
  assert.ok(Math.abs(open.drawn - 0.3) < 0.02, `30% drawn, read ${open.drawn}`);
  assert.equal(open.clear, open.drawn);
  const covered = figureShares(img, [{ x: 0, y: 0, w: 80, h: 180 }]);
  assert.equal(covered.drawn, open.drawn);
  assert.ok(covered.clear < CLEAR_UNDER);
  assert.ok(figureShares(decodePng(png(80, 200, () => [0, 0, 0])), []).drawn < BLANK_UNDER, 'one flat colour, black included, is blank');
});

test('cards off the screen, filling it or lying on each other are faults; cards in their places are not', () => {
  const view = { w: 440, h: 956 };
  assert.deepEqual(cardFaults([{ name: 'top', x: 8, y: 8, w: 424, h: 244 }, { name: 'words', x: 8, y: 615, w: 424, h: 333 }], view), []);
  assert.match(cardFaults([{ name: 'low', x: 8, y: 700, w: 424, h: 400 }], view)[0], /runs off the screen/);
  assert.match(cardFaults([{ name: 'big', x: 8, y: 20, w: 424, h: 900 }], view)[0], /fills the screen/);
  assert.match(cardFaults([{ name: 'a', x: 8, y: 8, w: 424, h: 400 }, { name: 'b', x: 8, y: 300, w: 424, h: 300 }], view)[0], /lie on each other/);
});

test('only what the software renderer says about itself is left out, never an error of the app', () => {
  assert.ok(isNoise('[.WebGL-0x1]GL Driver Message (OpenGL, Performance, GL_CLOSE_PATH_NV, High): GPU stall due to ReadPixels'));
  for (const line of ['THREE.WebGLProgram: Shader Error 0', '[shader] a program the device refused', 'TypeError: x is undefined', 'Failed to load resource']) assert.ok(!isNoise(line), line);
});

test('the push check walks a part and the server all of it, on both sizes', () => {
  const full = parseArgs([]), quick = parseArgs(['--quick']);
  assert.deepEqual(jobs(full).map((j) => `${j.size} ${j.name}`), ['iphone free play', 'iphone hvpg', 'iphone variceal-bleed', 'iphone tips-complete', 'mac free play', 'mac hvpg']);
  assert.deepEqual(jobs(quick).map((j) => `${j.size} ${j.name}`), ['iphone free play', 'iphone hvpg']);
  assert.equal(parseArgs(['--quick', '--cap', '360']).cap, 360);
  assert.throws(() => parseArgs(['--browser', 'safari']));
});
