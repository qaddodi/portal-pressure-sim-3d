// GFX-04 residency: the Lobule's rasters (plate, strands, their times, the zoom window) are let go a while after the camera leaves it, and the worker paints them again on return like the first plate.
// Node only: a fake worker client and fake bitmaps that count their closing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Pic } from '../src/scene/materials/warm.ts';

const { CelScene } = await import('../src/scene/scene.ts');
const { PLATE_PX } = await import('../src/scene/lobule/plate.ts');
const { Lobule3D, LOBULE_RELEASE_MS } = await import('../src/scene/micro3d/lobule3d.ts');
const { clock } = await import('../src/clock/frame.ts');
const { ORDER } = await import('../src/scene/compositor.ts');
const { PlateTextures } = await import('../src/scene/lobule/plate-textures.ts');
const later = (): Promise<void> => new Promise((r) => setTimeout(r, 30));
const scene = new CelScene();

type Ask = { times?: boolean; strands?: boolean };
type Done = (b: unknown, extra?: Record<string, unknown>) => void;
interface Lob {
  plates: unknown; plateIn: boolean; releases: number; releaseRasters(): void;
  strNow: unknown; strTimes: unknown; marksKey: string; texFront: unknown; awayTimer: unknown;
  lines: { renderOrder: number; parent: unknown } | null; group: unknown;
  strNext: unknown; texSpare: unknown; atlas?: unknown;
  hep: { mat: { uniforms: Record<string, { value: { addEventListener(n: 'dispose', f: () => void): void } }> } } | null;
  update(on: boolean, under: number, now: number, rate: number, force: boolean): boolean;
}
const bitmaps: { open: boolean }[] = [];
const bitmap = (): unknown => { const b = { width: PLATE_PX, height: PLATE_PX, open: true, close() { b.open = false; } }; bitmaps.push(b); return b; };

test('out of sight for a while: the rasters go; shown again: the worker paints them again; the first-plate flag stays', () => {
  const lob = new Lobule3D(scene.lobule, scene.shared, true) as unknown as Lob;
  const asks: { a: Ask; done: Done }[] = [];
  lob.plates = { available: true, ask: (a: Ask, done: Done) => { asks.push({ a, done }); }, dispose() {} };
  // the first plate: the plate, the strands and the times
  lob.update(true, 0, 0, 1, true);
  assert.equal(asks.length, 1); assert.equal(asks[0]!.a.strands, true); assert.equal(asks[0]!.a.times, true);
  asks[0]!.done(bitmap(), { strands: bitmap(), strandTimes: bitmap() });
  for (let i = 0; i < 60 && !(lob.strNow && lob.strTimes && lob.marksKey); i++) lob.update(true, 0, 0, 1, true);
  assert.ok(lob.plateIn, 'the first plate is in'); assert.ok(lob.strNow && lob.strTimes);
  assert.equal(asks.length, 1, 'nothing else was asked of the worker');
  // (the table in texture-budget.ts is the code: the strands keep their mips, the times have none, no spare plate stays after a crossfade, no collagen atlas is made)
  assert.equal((lob.strNow as { generateMipmaps: boolean }).generateMipmaps, true); assert.equal((lob.strTimes as { generateMipmaps: boolean }).generateMipmaps, false);
  assert.equal(lob.texSpare, null, 'no spare plate once a crossfade has ended'); assert.equal(lob.strNext, null); assert.equal('atlas' in lob, false, 'no collagen atlas');
  // the camera leaves: a timer is set (a still view has no frames), and the rasters go when it fires
  const timers = clock.stats().timers.length;
  lob.update(false, 0, 0, 1, false);
  assert.ok(lob.awayTimer, 'a release is waiting'); assert.equal(clock.stats().timers.length, timers + 1);
  lob.update(false, 0, 0, 1, false); assert.equal(clock.stats().timers.length, timers + 1, 'one timer, not one a frame');
  assert.ok(LOBULE_RELEASE_MS >= 30_000, 'long enough that the next slide on the Lobule finds its rasters');
  // (the cells' textures go too: about 17 MB the budget table did not count, audit 10 Dec)
  const cells = new Set(lob.hep ? ['uSd', 'uIds', 'uSeeds'].map((k) => lob.hep!.mat.uniforms[k]!.value) : []), cellsGone = new Set<unknown>();
  for (const t of cells) t.addEventListener('dispose', () => cellsGone.add(t));
  lob.releaseRasters();
  assert.equal(cellsGone.size, cells.size, 'the cells\' textures left the GPU');
  assert.equal(lob.releases, 1); assert.equal(lob.strNow, null); assert.equal(lob.strTimes, null); assert.equal(lob.marksKey, '');
  assert.equal(lob.plateIn, true, 'the priming does not start again');
  assert.equal(bitmaps.filter((b) => b.open).length, 0, 'every bitmap was closed');
  // seen again before the timer: it is cancelled; seen again after: asked of the worker like the first
  lob.update(true, 0, 0, 1, true);
  assert.equal(lob.awayTimer, null, 'seen again: the timer is cancelled');
  assert.equal(asks.length, 2, 'the worker is asked again'); assert.equal(asks[1]!.a.strands, true); assert.equal(asks[1]!.a.times, true);
  asks[1]!.done(bitmap(), { strands: bitmap(), strandTimes: bitmap() });
  for (let i = 0; i < 60 && !(lob.strNow && lob.strTimes && lob.marksKey); i++) lob.update(true, 0, 0, 1, true);
  assert.ok(lob.strNow && lob.strTimes && lob.marksKey !== '', 'the rasters are back');
  assert.equal(asks.length, 2);
});

test('a lobule in view is never released, and a page with no worker never releases (painting it again would freeze the page)', () => {
  const lob = new Lobule3D(scene.lobule, scene.shared, true) as unknown as Lob;
  lob.plates = { available: false, ask() {}, dispose() {} };
  lob.update(false, 0, 0, 1, false);
  assert.equal(lob.awayTimer, null, 'no timer without a worker');
  lob.releaseRasters(); assert.equal(lob.releases, 0);
});

test('the thin lines (strand-lines.ts): geometry made once from the worker\'s centre lines, shown with the strands, hidden when they are let go, kept (a few MB) for the return', async () => {
  const { buildLobule } = await import('../src/scene/lobule/geometry.ts');
  const { PLATE_BOX, PLATE_S, plateShape } = await import('../src/scene/lobule/plate.ts');
  const { DISC_R } = await import('../src/scene/lobule/widths.ts');
  const { strandLines } = await import('../src/scene/lobule/strands.ts');
  const { packStrandLines } = await import('../src/scene/lobule/strand-lines.ts');
  const B = PLATE_BOX * PLATE_S, packed = packStrandLines(strandLines(plateShape(buildLobule()), PLATE_PX, PLATE_PX / (2 * B), B, DISC_R.cv * PLATE_S));
  const lob = new Lobule3D(scene.lobule, scene.shared, true) as unknown as Lob;
  const asks: { a: Ask; done: Done }[] = [];
  lob.plates = { available: true, ask: (a: Ask, done: Done) => { asks.push({ a, done }); }, dispose() {} };
  lob.update(true, 0, 0, 1, true);
  const lines = (): Lob['lines'] => lob.lines;
  assert.equal(lines(), null, 'none before the worker brings them');
  asks[0]!.done(bitmap(), { strands: bitmap(), strandTimes: bitmap(), lines: packed });
  for (let i = 0; i < 60 && !(lob.strNow && lob.marksKey); i++) lob.update(true, 0, 0, 1, true);
  await later();
  assert.ok(lines(), 'the lines are in (a part of their own, made when they arrive)'); assert.ok(lines()!.parent, 'in the lobule\'s group while the strands are shown, so it takes the one fade');
  assert.equal(lines()!.renderOrder, ORDER.lobuleLines, 'over the plate, under the vessels');
  const mesh = lines();
  lob.update(false, 0, 0, 1, false); lob.releaseRasters();
  assert.equal(lines(), mesh, 'kept'); assert.equal(lines()!.parent, null, 'out of the group while the strands are away');
  lob.update(true, 0, 0, 1, true);
  asks[1]!.done(bitmap(), { strands: bitmap(), strandTimes: bitmap(), lines: packed });
  for (let i = 0; i < 60 && !(lob.strNow && lob.marksKey); i++) lob.update(true, 0, 0, 1, true);
  assert.equal(lines(), mesh, 'not made twice'); assert.ok(lines()!.parent, 'back with the strands');
});

test('the release waits real time: a sped clock (the snapshot\'s 100x, the audit\'s speed) does not let the rasters go early', async () => {
  const lob = new Lobule3D(scene.lobule, scene.shared, true) as unknown as Lob;
  const asks: { a: Ask; done: Done }[] = [];
  lob.plates = { available: true, ask: (a: Ask, done: Done) => { asks.push({ a, done }); }, dispose() {} };
  lob.update(true, 0, 0, 1, true);
  asks[0]!.done(bitmap(), { strands: bitmap(), strandTimes: bitmap() });
  for (let i = 0; i < 60 && !(lob.strNow && lob.strTimes && lob.marksKey); i++) lob.update(true, 0, 0, 1, true);
  const scale = clock.scale;
  // (at 1000x, a page-time timer of LOBULE_RELEASE_MS would fire in 45 ms; 12 Dec NCPH run 53: at the snapshot's 100x every lobule slide found its rasters gone)
  clock.setScale(1000);
  try {
    lob.update(false, 0, 0, 1, false);
    for (let i = 0; i < 5; i++) await later();
    assert.equal(lob.releases, 0, 'still held: the release is the wall clock\'s');
  } finally { clock.setScale(scale); lob.update(true, 0, 0, 1, true); }
  assert.equal(lob.awayTimer, null, 'seen again: the timer is cancelled');
});

// (iPhone memory, 26 Dec 2026: the page kept a second copy, 84 MB, of every picture the chip already had)
test('a picture held as bytes lets them go once sent; a restored context paints the plate again, its bytes being gone', () => {
  const textures = new PlateTextures(() => null);
  const pic = () => {
    const level = { w: 2, h: 2, data: new Uint8Array(16) };
    const p: Pic = { width: 4, height: 4, data: new Uint8Array(64), levels: [level], close: () => { p.data = new Uint8Array(0); p.levels = null; } };
    return p;
  };
  const first = pic(), t = textures.plate('lobule strands', first);
  assert.equal(t.mipmaps.length, 2);
  t.onUpdate!(t);
  assert.equal(first.data!.length, 0, 'the bytes are gone'); assert.equal(t.mipmaps.length, 0);
  // (its GPU room is still known, so the next picture of the size is sent into it)
  textures.retire(t);
  assert.equal(textures.plate('lobule strands', pic()), t, 'the same texture, its room kept');

  const lob = new Lobule3D(scene.lobule, scene.shared, true) as unknown as Lob & { contextRestored(): void };
  const asks: { a: Ask; done: Done }[] = [];
  lob.plates = { available: true, ask: (a: Ask, done: Done) => { asks.push({ a, done }); }, dispose() {} };
  lob.update(true, 0, 0, 1, true);
  asks[0]!.done(bitmap(), { strands: bitmap(), strandTimes: bitmap() });
  for (let i = 0; i < 60 && !(lob.strNow && lob.strTimes && lob.marksKey); i++) lob.update(true, 0, 0, 1, true);
  lob.contextRestored();
  assert.equal(lob.strNow, null); assert.equal(lob.marksKey, ''); assert.equal(lob.releases, 0);
  lob.update(true, 0, 0, 1, true);
  assert.equal(asks.length, 2, 'the worker paints it again'); assert.equal(asks[1]!.a.times, true); assert.equal(asks[1]!.a.strands, true);
});
