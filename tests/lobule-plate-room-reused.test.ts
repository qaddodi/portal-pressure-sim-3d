// iPhone ?perf at 7c785a55: "room for lobule strands, bitmap 4096 x 2048, levels" took 126 ms (texStorage2D, 13 levels). A plate or strands texture no longer shown is kept (its GPU storage with it) and the next
// picture of the same size is laid in it: three allocates only for a source it has not sent before, so the room costs nothing the second time (his 4 Dec "do all 3"; sheet docs/approved/lobule-room.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';

class FakeBitmap { closed = false; width: number; height: number; constructor(w: number, h: number) { this.width = w; this.height = h; } close(): void { this.closed = true; } }
(globalThis as { ImageBitmap?: unknown }).ImageBitmap = FakeBitmap;
const { CelScene } = await import('../src/scene/scene.ts');
const { Lobule3D } = await import('../src/scene/micro3d/lobule3d.ts');
type Tex = import('three').Texture;
interface Priv { newPlateTexture(n: string, p?: { width: number; height: number }): Tex; retire(t: Tex | null): void; emptyPool(): void; pool: Map<string, Tex> }
const scene = new CelScene();
const lob = new Lobule3D(scene.lobule, scene.shared, true) as unknown as Priv;
const mk = (name: string, w: number, h: number): { t: Tex; b: FakeBitmap; disposed: () => number } => {
  const b = new FakeBitmap(w, h), t = lob.newPlateTexture(name, b); t.image = b; t.needsUpdate = true;
  let n = 0; t.addEventListener('dispose', () => { n++; });
  return { t, b, disposed: () => n };
};

test('a retired strands texture is kept, closed, and handed to the next picture of the same size', () => {
  const a = mk('lobule strands', 4096, 2048);
  lob.retire(a.t);
  assert.equal(a.b.closed, true, 'its old picture is closed');
  assert.equal(a.disposed(), 0, 'its GPU storage is not let go');
  const next = new FakeBitmap(4096, 2048);
  const again = lob.newPlateTexture('lobule strands', next);
  assert.equal(again, a.t, 'the same texture, so three finds the room made');
  assert.equal(lob.pool.size, 0, 'taken out of the pool');
  again.image = next; again.needsUpdate = true;
  lob.retire(again);
});

test('a picture of another size, or another kind, never takes a kept texture; one spare of each kind is held', () => {
  const kept = lob.pool.get('lobule strands')!;
  assert.ok(kept);
  assert.notEqual(lob.newPlateTexture('lobule strands', new FakeBitmap(2048, 1024)), kept, 'another size gets its own');
  assert.notEqual(lob.newPlateTexture('lobule plate', new FakeBitmap(4096, 2048)), kept, 'another kind too');
  const b = mk('lobule strands', 4096, 2048);
  lob.retire(b.t);
  assert.equal(lob.pool.get('lobule strands'), b.t, 'the newest is the spare');
  assert.equal(kept.image, null);
  assert.ok(lob.pool.size <= 2, 'never more than the plate and the strands');
});

test('letting the rasters go disposes the kept textures', () => {
  const a = mk('lobule plate', 2048, 2048);
  lob.retire(a.t);
  lob.emptyPool();
  assert.equal(a.disposed(), 1);
  assert.equal(lob.pool.size, 0);
});
