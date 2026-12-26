// iPhone ?perf at 7c785a55: "room for lobule strands, bitmap 4096 x 2048, levels" took 126 ms (texStorage2D, 13 levels). A plate or strands texture no longer shown is kept (its GPU storage with it) and the next
// picture of the same size is laid in it: three allocates only for a source it has not sent before, so the room costs nothing the second time (his 4 Dec "do all 3"; sheet docs/approved/lobule-room.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';

class FakeBitmap { closed = false; width: number; height: number; constructor(w: number, h: number) { this.width = w; this.height = h; } close(): void { this.closed = true; } }
(globalThis as { ImageBitmap?: unknown }).ImageBitmap = FakeBitmap;
const { PlateTextures } = await import('../src/scene/lobule/plate-textures.ts');
type Tex = import('three').Texture;
const lob = new PlateTextures(() => null), pool: Map<string, Tex> = lob['pool'];
const mk = (name: string, w: number, h: number): { t: Tex; b: FakeBitmap; disposed: () => number } => {
  const b = new FakeBitmap(w, h), t = lob.plate(name, b); t.image = b; t.needsUpdate = true;
  let n = 0; t.addEventListener('dispose', () => { n++; });
  return { t, b, disposed: () => n };
};

test('a retired strands texture is kept, closed, and handed to the next picture of the same size', () => {
  const a = mk('lobule strands', 4096, 2048);
  lob.retire(a.t);
  assert.equal(a.b.closed, true, 'its old picture is closed');
  assert.equal(a.disposed(), 0, 'its GPU storage is not let go');
  const next = new FakeBitmap(4096, 2048);
  const again = lob.plate('lobule strands', next);
  assert.equal(again, a.t, 'the same texture, so three finds the room made');
  assert.equal(pool.size, 0, 'taken out of the pool');
  again.image = next; again.needsUpdate = true;
  lob.retire(again);
});

test('a picture of another size, or another kind, never takes a kept texture; one spare of each kind is held', () => {
  const kept = pool.get('lobule strands')!;
  assert.ok(kept);
  assert.notEqual(lob.plate('lobule strands', new FakeBitmap(2048, 1024)), kept, 'another size gets its own');
  assert.notEqual(lob.plate('lobule plate', new FakeBitmap(4096, 2048)), kept, 'another kind too');
  const b = mk('lobule strands', 4096, 2048);
  lob.retire(b.t);
  assert.equal(pool.get('lobule strands'), b.t, 'the newest is the spare');
  assert.equal(kept.image, null);
  assert.ok(pool.size <= 2, 'never more than the plate and the strands');
});

test('letting the rasters go disposes the kept textures', () => {
  const a = mk('lobule plate', 2048, 2048);
  lob.retire(a.t);
  lob.empty();
  assert.equal(a.disposed(), 1);
  assert.equal(pool.size, 0);
});

// 5 Dec, iPhone ?perf at 00e43f8b: the worker's pictures are bytes (plate-client.ts PlatePic), laid in a DataTexture whose mipmaps are level 0 and the worker's levels, so three and
// the uploader both read every level as { data, width, height } and nothing is made or cut on the page.
const bytePic = (w: number, h: number) => {
  const levels: { w: number; h: number; data: Uint8Array }[] = [];
  for (let lw = w, lh = h; lw > 1 || lh > 1;) { lw = Math.max(1, lw >> 1); lh = Math.max(1, lh >> 1); levels.push({ w: lw, h: lh, data: new Uint8Array(lw * lh * 4) }); }
  let closed = false;
  return { width: w, height: h, data: new Uint8Array(w * h * 4), levels, close() { closed = true; }, get closed() { return closed; } };
};

test('a byte picture is laid in a texture of bytes: its levels are its mipmaps in three\'s own shape, nothing to flip, premultiply or make', () => {
  lob.empty();
  const p = bytePic(4096, 2048), t = lob.plate('lobule strands', p) as Tex & { isDataTexture?: boolean };
  assert.equal(t.isDataTexture, true);
  assert.equal(t.image, p);
  assert.equal(t.mipmaps.length, 13, 'level 0 and the 12 below, 4096 x 2048 down to 1 x 1');
  assert.deepEqual(t.mipmaps.map((m) => [(m as { width: number }).width, (m as { height: number }).height]).slice(0, 2), [[4096, 2048], [2048, 1024]]);
  assert.ok(t.mipmaps.every((m) => (m as { data: Uint8Array }).data instanceof Uint8Array));
  assert.equal(t.generateMipmaps, false, 'the GPU makes no level'); assert.equal(t.flipY, false); assert.equal(t.premultiplyAlpha, false);
  assert.equal(t.version > 0, true, 'marked to be sent');
  // retired and taken again by the next byte picture of the same size: the same texture (its room), the new picture laid in it
  lob.retire(t);
  assert.equal(p.closed, true); assert.equal(t.mipmaps.length, 0, 'the old levels let go');
  const q = bytePic(4096, 2048), again = lob.plate('lobule strands', q);
  assert.equal(again, t); assert.equal(again.image, q); assert.equal(again.mipmaps.length, 13);
  // a bitmap never takes a byte texture's room, nor the other way round (three fills them differently)
  lob.retire(again);
  assert.notEqual(lob.plate('lobule strands', new FakeBitmap(4096, 2048)), t);
});

test('the strands\' arrival times from the worker are bytes laid in as they came: no levels, a linear filter, the picture as the image', () => {
  const p = { ...bytePic(2048, 2048), levels: null };
  const t = lob.times(p) as Tex & { isDataTexture?: boolean };
  assert.equal(t.isDataTexture, true); assert.equal(t.image, p); assert.equal(t.mipmaps.length, 0);
  assert.equal(t.generateMipmaps, false); assert.equal(t.flipY, false); assert.equal(t.version > 0, true);
});
