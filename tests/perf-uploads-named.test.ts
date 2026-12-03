// iPhone ?perf at c54bbe78: "186 ms, most in render, 7 new textures uploaded" said how many and not which. The large pictures a frame sends are named on its line, and the background
// texture job names what its slowest step sent.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Texture, LinearMipmapLinearFilter } from 'three';
import { frameBegin, frameEnd, renderStats, watchUploads } from '../src/clock/render-stats.ts';
import { pictureWords } from '../src/scene/materials/warm.ts';

class FakeBitmap { width: number; height: number; constructor(w: number, h: number) { this.width = w; this.height = h; } }
Object.defineProperty(FakeBitmap, 'name', { value: 'ImageBitmap' });
(globalThis as { ImageBitmap?: unknown }).ImageBitmap ??= FakeBitmap;
const ImageBitmap = (globalThis as unknown as { ImageBitmap: typeof FakeBitmap }).ImageBitmap;
const info = { render: { calls: 1, triangles: 3, lines: 0, points: 0 }, memory: { geometries: 0, textures: 0 }, reset() {}, autoReset: true };

test('a frame names the large pictures it sent: size, kind, a band, a room; small ones are left out', () => {
  const calls: string[] = [];
  const cx = {
    texImage2D: (...a: unknown[]) => { calls.push(`img ${a.length}`); },
    texSubImage2D: (...a: unknown[]) => { calls.push(`sub ${a.length}`); },
    texStorage2D: (...a: unknown[]) => { calls.push(`st ${a.length}`); },
  };
  watchUploads(cx); watchUploads(cx);
  frameBegin(info);
  cx.texImage2D(1, 0, 2, 3, 4, new ImageBitmap(2048, 2048));
  cx.texImage2D(1, 0, 2, 1188, 774, 0, 3, 4, new Uint8Array(4));
  cx.texImage2D(1, 1, 2, 3, 4, new ImageBitmap(1024, 1024));   // (a level, not the picture)
  cx.texImage2D(1, 0, 2, 3, 4, new ImageBitmap(64, 64));       // (small)
  cx.texSubImage2D(1, 0, 0, 512, 3, 4, new ImageBitmap(4096, 256));
  cx.texStorage2D(1, 13, 2, 4096, 2048);
  frameEnd(info);
  assert.equal(calls.length, 6, 'every call still reaches the context, once');
  assert.deepEqual(renderStats()!.uploads, ['4096 x 2048 room (13 levels)', '2048 x 2048 bitmap', '4096 x 256 bitmap band', '1188 x 774 data']);
  frameBegin(info); frameEnd(info);
  assert.equal(renderStats()!.uploads, undefined, 'the next frame starts empty');
});

test('the texture job says what it sent in words', () => {
  const t = new Texture(new ImageBitmap(2048, 1024) as never); t.name = 'organ art liver'; t.generateMipmaps = true; t.minFilter = LinearMipmapLinearFilter;
  assert.equal(pictureWords(t), 'organ art liver, bitmap 2048 x 1024, levels');
});

test('a frame names the large geometry buffers it sent and the programs it linked; small buffers are left out', () => {
  const cx = { bufferData: (..._a: unknown[]) => undefined, linkProgram: (..._a: unknown[]) => undefined };
  watchUploads(cx);
  frameBegin(info);
  cx.bufferData(34962, new Float32Array(1 << 19), 35044);   // (2 MB)
  cx.bufferData(34962, new Float32Array(16), 35044);        // (small)
  cx.linkProgram({});
  frameEnd(info);
  assert.deepEqual(renderStats()!.uploads, ['buffer 2.0 MB', 'program linked']);
});
