// GFX-04 residency: the Lobule's rasters (plate, strands, their times, the zoom window) are let go a while after the camera leaves it, and the worker paints them again on return like the first plate.
// Node only: a fake worker client and fake bitmaps that count their closing.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const { CelScene } = await import('../src/scene/scene.ts');
const { PLATE_PX } = await import('../src/scene/lobule/plate.ts');
const { Lobule3D, LOBULE_RELEASE_MS } = await import('../src/scene/micro3d/lobule3d.ts');
const { clock } = await import('../src/clock/frame.ts');
const scene = new CelScene();

type Ask = { times?: boolean; strands?: boolean };
type Done = (b: unknown, extra?: Record<string, unknown>) => void;
interface Lob {
  plates: unknown; plateIn: boolean; releases: number; releaseRasters(): void;
  strNow: unknown; strTimes: unknown; marksKey: string; texFront: unknown; awayTimer: unknown;
  lines: { visible: boolean; renderOrder: number; parent: unknown } | null; group: unknown;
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
  // the camera leaves: a timer is set (a still view has no frames), and the rasters go when it fires
  const timers = clock.stats().timers.length;
  lob.update(false, 0, 0, 1, false);
  assert.ok(lob.awayTimer, 'a release is waiting'); assert.equal(clock.stats().timers.length, timers + 1);
  lob.update(false, 0, 0, 1, false); assert.equal(clock.stats().timers.length, timers + 1, 'one timer, not one a frame');
  assert.ok(LOBULE_RELEASE_MS >= 30_000, 'long enough that the next slide on the Lobule finds its rasters');
  lob.releaseRasters();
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
  assert.ok(lines(), 'the lines are in'); assert.equal(lines()!.visible, true); assert.ok(lines()!.parent, 'in the lobule\'s group, so it takes the one fade');
  assert.equal(lines()!.renderOrder, -1.9, 'over the plate (-2), under the vessels (-1)');
  const mesh = lines();
  lob.update(false, 0, 0, 1, false); lob.releaseRasters();
  assert.equal(lines(), mesh, 'kept'); assert.equal(lines()!.visible, false, 'hidden while the strands are away');
  lob.update(true, 0, 0, 1, true);
  asks[1]!.done(bitmap(), { strands: bitmap(), strandTimes: bitmap(), lines: packed });
  for (let i = 0; i < 60 && !(lob.strNow && lob.marksKey); i++) lob.update(true, 0, 0, 1, true);
  assert.equal(lines(), mesh, 'not made twice'); assert.equal(lines()!.visible, true);
});
