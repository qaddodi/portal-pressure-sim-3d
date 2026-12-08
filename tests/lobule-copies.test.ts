// The neighbours drawn as copies of the lobule in focus (src/scene/lobule/field.ts LobuleCopies; docs/approved/lobule-units.md): which neighbours are copies,
// that every portal tract is laid whole by one owner the three lobules round it agree on, that a copy eases in and out and never pops, that the copies wait for
// their picture, and that the picture is drawn again only when the lobule changed or the zoom moved, no more often than COPY_EVERY_MS.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Matrix4 } from 'three';
import {
  COPY_EASE_MS, COPY_EVERY_MS, COPY_MAX_PX, COPY_MIN_PX, COPY_RESCALE, COPY_RING, LobuleCopies, copyIndex, latticeOf, tractOwner, LOBULE_COPIES_FS,
} from '../src/scene/lobule/field.ts';
import { latticeAt, touchedLobules, unitShape } from '../src/scene/lobule/geometry.ts';
import { LobuleView } from '../src/scene/lobule/view.ts';
import { ORDER } from '../src/scene/compositor.ts';

const near = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!) < 1e-9;
const weights = (c: LobuleCopies) => (c.mat.uniforms.uW!.value as Float32Array);
const sharp = (c: LobuleCopies) => (c.mat.uniforms.uS!.value as Float32Array);

test('the grid holds every lobule within reach but the one in focus, and the lattice reads back', () => {
  let n = 0;
  for (let q = -COPY_RING; q <= COPY_RING; q++) for (let r = -COPY_RING; r <= COPY_RING; r++) {
    const i = copyIndex(q, r);
    if (i >= 0) n++;
    const c = latticeAt(q, r);
    assert.deepEqual(latticeOf(c[0], c[1]), [q, r]);
  }
  assert.equal(n, 3 * COPY_RING * (COPY_RING + 1), 'the rings round the lobule, 6 + 12 + 18');
  assert.equal(copyIndex(0, 0), -1, 'the lobule in focus is never a copy');
});

test('every portal tract is laid whole by one lobule, the same one whichever of its three lobules asks', () => {
  for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) {
    const c = latticeAt(q, r);
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3, v = [c[0] + Math.cos(a), c[1] + Math.sin(a)];
      const o = tractOwner(c, k);
      const [oq, or] = latticeOf(o[0], o[1]);
      assert.ok(near(latticeAt(oq, or), o), 'the owner is a lobule of the lattice');
      assert.ok(Math.abs(Math.hypot(v[0]! - o[0], v[1]! - o[1]) - 1) < 1e-9, 'the corner is one of the owner\'s own');
      // (the other two lobules round the same corner name the same owner)
      for (let j = 0; j < 6; j++) {
        const b = (j * Math.PI) / 3, c2 = [v[0]! - Math.cos(b), v[1]! - Math.sin(b)] as [number, number];
        const [q2, r2] = latticeOf(c2[0], c2[1]);
        if (!near(latticeAt(q2, r2), c2)) continue;
        assert.ok(near(tractOwner(c2, j), o), `corner ${k} of (${q},${r}) and corner ${j} of (${q2},${r2}) agree`);
      }
    }
  }
  // (the shader's rule is the same: even corners to the lobule that sees the corner as its 0, odd ones as its 3)
  assert.match(LOBULE_COPIES_FS, /vec2 own = v \+ vec2\(mod\(k, 2\.0\) < 0\.5 \? -1\.0 : 1\.0, 0\.0\);/);
});

test('Classic keeps the blurred field; Portal, Acinus and Voronoi make the neighbours their outline touches sharp copies; Detailed neighbours all', () => {
  const v = new LobuleView({} as never, { canvas: () => null });
  v.setVisible(true);
  const goals = () => { v.update(0); return [...(v.copies as unknown as { goalW: Float32Array }).goalW]; };
  const on = (g: number[]) => g.filter((x) => x > 0).length;
  assert.equal(on(goals()), 0, 'free play\'s plain lobule: no copy');
  v.setLayers({ units: true }); v.setUnit('classic');
  assert.equal(on(goals()), 0, 'the Classic lobule keeps today\'s blur');
  for (const u of ['portal', 'acinus'] as const) {
    v.setUnit(u);
    const g = goals(), want = touchedLobules(unitShape(u).poly);
    assert.ok(want.length > 0);
    assert.equal(on(g), want.length, `${u}: every neighbour its outline touches, no other`);
    for (const c of want) { const [q, r] = latticeOf(c[0], c[1]); assert.equal(g[copyIndex(q, r)], 1); }
  }
  v.setUnit('classic'); v.setLayers({ units: false, neighbours: true });
  assert.equal(on(goals()), 36, 'Detailed neighbours: every lobule within reach');
  v.dispose();
});

test('a copy waits for its picture, then crossfades in and out by COPY_EASE_MS, never more in a frame', () => {
  const c = new LobuleCopies();
  c.want([latticeAt(1, 0)], false);
  for (let t = 0; t < 10; t++) assert.equal(c.step(16), true, 'a picture is owed: frames keep coming');
  assert.equal(weights(c).some((x) => x > 0), false, 'nothing shows before the picture is drawn');
  assert.equal(c.mesh.visible, false);
  const paints: string[] = [];
  c.capture({} as never, new Matrix4(), 200, 3, 0, (_t, _c, part) => { paints.push(part); });
  assert.deepEqual(paints, ['body', 'tracts']);
  const i = copyIndex(1, 0);
  let last = 0, frames = 0;
  while (weights(c)[i]! < 1) {
    c.step(16); frames++;
    assert.ok(weights(c)[i]! - last <= 16 / COPY_EASE_MS + 1e-6, 'no jump');
    last = weights(c)[i]!;
  }
  assert.ok(Math.abs(frames - COPY_EASE_MS / 16) <= 1, 'it takes the ease');
  assert.equal(sharp(c)[i], 1, 'a unit\'s neighbour is kept sharp');
  assert.equal(c.mesh.visible, true);
  c.want([], false);
  c.step(16);
  assert.ok(weights(c)[i]! > 0 && weights(c)[i]! < 1, 'it eases out, never off at once');
  for (let t = 0; t < 40; t++) c.step(16);
  assert.equal(weights(c)[i], 0); assert.equal(c.mesh.visible, false);
  assert.equal(c.step(16), false, 'nothing wanted, nothing moves: no frame is asked for');
});

test('the picture is drawn again only when the lobule changed or the zoom moved, at most every COPY_EVERY_MS, and never while the lobule dissolves', () => {
  const c = new LobuleCopies(), paint = () => {};
  assert.equal(c.due(0, true, 200), false, 'nothing wanted: never drawn');
  c.want([latticeAt(1, 0)], false);
  assert.equal(c.due(0, false, 200), false, 'the lobule dissolving: never drawn (its pixels drop)');
  assert.equal(c.due(0, true, 200), true);
  c.capture({} as never, new Matrix4(), 200, 2, 0, paint);
  assert.equal(c.due(1000, true, 200), false, 'unchanged: kept');
  c.touch();
  assert.equal(c.due(COPY_EVERY_MS - 1, true, 200), false, 'too soon');
  assert.equal(c.due(COPY_EVERY_MS, true, 200), true);
  c.capture({} as never, new Matrix4(), 200, 2, COPY_EVERY_MS, paint);
  assert.equal(c.due(2000, true, 200 * (1 + COPY_RESCALE * 0.9)), false, 'a small zoom keeps the picture');
  assert.equal(c.due(2000, true, 200 * (1 + COPY_RESCALE * 1.1)), true, 'a zoom past a sixth draws it at its new size');
  assert.equal(c.captures, 2);
});

test('the pictures are the lobule\'s own size on the screen, within their bounds, and their lines are as wide as the lobule in focus\'s', () => {
  const c = new LobuleCopies(), got: { dpr: number; res: number; n: number }[] = [];
  const paint = (t: { width: number }, _c: unknown, _p: unknown, dpr: number, res: number) => { got.push({ dpr, res, n: t.width }); };
  // (an iPhone 18 Pro at the lobule's framing: about 170 CSS px to a radius at 3 device px each)
  c.want([latticeAt(1, 0)], false);
  c.capture({} as never, new Matrix4(), 170, 3, 0, paint as never);
  const a = got[0]!;
  assert.ok(a.n >= COPY_MIN_PX && a.n <= COPY_MAX_PX && a.n % 64 === 0);
  assert.ok(Math.abs(a.n - 2 * 1.22 * 170 * 3) <= 64, 'device px to device px');
  // (a line w CSS px wide is w * dpr picture px, and the picture is shown at n / (2 PLATE_BOX) px to a radius: w CSS px on the screen at the same size)
  assert.ok(Math.abs(a.res * a.dpr - a.n) < 1e-6);
  assert.ok(Math.abs((a.n / (2 * 1.22)) / a.dpr - 170) < 1e-6);
  // (memory: two pictures with their mips)
  assert.ok(c.bytes > 0 && c.bytes < 2 * COPY_MAX_PX * COPY_MAX_PX * 4 * 1.34);
  c.dispose();
});

test('the copies draw over the blurred field and under everything of the lobule in focus, tested against its depth, on its ground fade', () => {
  const c = new LobuleCopies();
  assert.ok(ORDER.lobuleCopies > ORDER.lobuleField && ORDER.lobuleCopies < ORDER.lobuleCellPlate && ORDER.lobuleCopies < ORDER.lobuleMarks);
  assert.equal(c.mesh.renderOrder, ORDER.lobuleCopies);
  assert.equal(c.mat.depthTest, true); assert.equal(c.mat.depthWrite, false);
  assert.equal((c.mat.userData as { fadeKind?: string }).fadeKind, 'ground');
});
