// The neighbours in soft focus (src/scene/lobule/field.ts LobuleCopies; docs/approved/lobule-units.md, "Soft focus"; Mohammad 11 Dec 2026, "let's do it C for all"): the lobule's own flat
// picture laid in every lobule round it, whole and sharp inside the unit in focus (Classic, Portal or Acinus) and fading and blurring with the distance from the unit's edge.
// Here: the curve (the mock's numbers), that a tract has one owner, that the copies crossfade between units and wait for their picture, that the picture is two draws in two frames
// and drawn again only when the lobule changed or the zoom moved, and that the Lobule asks for the unit it shows (never for the Voronoi cells, which are the field's).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Matrix4, Vector2, Vector3 } from 'three';
import {
  COPY_EASE_MS, COPY_EVERY_MS, COPY_HALF, COPY_MAX_PX, COPY_MIN_PX, COPY_RESCALE, COPY_RING, LOBULE_COPIES_FS, LobuleCopies, SOFT_BLUR_EDGE, SOFT_BLUR_FAR, SOFT_FULL,
  SOFT_REACH, latticeOf, softFocus, tractOwner,
} from '../src/scene/lobule/field.ts';
import { latticeAt, unitShape } from '../src/scene/lobule/geometry.ts';
import { LobuleView } from '../src/scene/lobule/view.ts';
import { ORDER } from '../src/scene/compositor.ts';
import { PLATE_BOX } from '../src/scene/lobule/plate.ts';

const near = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!) < 1e-9;
const kk = (c: LobuleCopies) => (c.mat.uniforms.uK!.value as Vector2);
const nn = (c: LobuleCopies) => (c.mat.uniforms.uN!.value as Vector2);

/** Whether the copies' plane draws anything (it is a draw of no vertices when nothing shows). */
const drawn = (c: { mesh: { geometry: { drawRange: { count: number } } } }) => c.mesh.geometry.drawRange.count > 0;

test('the soft focus is the mock he picked: whole to 70 px outside the unit, gone at 500, blur 3 px at the edge growing to 24, at 370 px to a lobule radius', () => {
  const R = 370;
  assert.equal(softFocus(0).alpha, 1); assert.equal(softFocus(0).sigma, 0);
  assert.equal(softFocus(SOFT_FULL).alpha, 1);
  assert.ok(Math.abs(SOFT_FULL * R - 70) < 1 && Math.abs(SOFT_REACH * R - 500) < 1);
  assert.equal(softFocus(SOFT_REACH).alpha, 0); assert.equal(softFocus(5).alpha, 0);
  assert.ok(Math.abs(softFocus(1.16).sigma * R - 24) < 1.5 && softFocus(1.16).sigma <= SOFT_BLUR_EDGE + SOFT_BLUR_FAR + 1e-9, 'the blur ends near 24 px');
  let a = 1, s = 0;
  for (let d = 0; d <= 2; d += 0.01) {
    const f = softFocus(d);
    assert.ok(f.alpha <= a + 1e-12, `the copy only fades outward (d ${d.toFixed(2)})`); assert.ok(f.sigma >= s - 1e-12, `the blur only grows outward (d ${d.toFixed(2)})`);
    a = f.alpha; s = f.sigma;
  }
  // (the shader holds the same numbers: a curve changed in one place and not the other would show only on a device)
  for (const x of [SOFT_FULL, SOFT_REACH, SOFT_BLUR_EDGE, SOFT_BLUR_FAR]) assert.ok(LOBULE_COPIES_FS.includes(x.toFixed(x < 0.1 ? 4 : 3)), `the shader holds ${x}`);
});

test('the plane reaches past the farthest the soft focus is seen: the portal lobule\'s far corner and the focus beyond it', () => {
  assert.ok(COPY_HALF >= Math.sqrt(3) + SOFT_REACH);
  for (const id of ['classic', 'portal', 'acinus'] as const) {
    for (const p of unitShape(id).poly) assert.ok(Math.hypot(p[0], p[1]) + SOFT_REACH <= COPY_HALF, `${id}: every corner's focus lies on the plane`);
  }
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
      for (let j = 0; j < 6; j++) {
        const b = (j * Math.PI) / 3, c2 = [v[0]! - Math.cos(b), v[1]! - Math.sin(b)] as [number, number];
        const [q2, r2] = latticeOf(c2[0], c2[1]);
        if (!near(latticeAt(q2, r2), c2)) continue;
        assert.ok(near(tractOwner(c2, j), o), `corner ${k} of (${q},${r}) and corner ${j} of (${q2},${r2}) agree`);
      }
    }
  }
});

test('the copies wait for their picture, ease in by COPY_EASE_MS, cross from one unit to the next and out, and never pop', () => {
  const c = new LobuleCopies();
  c.want(unitShape('classic'));
  for (let t = 0; t < 10; t++) assert.equal(c.step(16), true, 'a picture is owed: frames keep coming');
  assert.equal(drawn(c), false, 'nothing shows before the picture is drawn');
  c.capture({} as never, new Matrix4(), 200, 3, 0, () => {}); c.capture({} as never, new Matrix4(), 200, 3, 0, () => {});
  let last = 0, frames = 0;
  while (kk(c).y < 1) { c.step(16); frames++; assert.ok(kk(c).y - last <= 16 / COPY_EASE_MS + 1e-6, 'no jump'); last = kk(c).y; }
  assert.ok(Math.abs(frames - COPY_EASE_MS / 16) <= 1, 'it takes the ease');
  assert.equal(drawn(c), true); assert.equal(nn(c).y, 6, 'the Classic hexagon');
  // Classic to Portal: the hexagon goes out as the triangle comes in
  c.want(unitShape('portal')); c.step(16);
  assert.equal(c.state().in, 'portal'); assert.equal(c.state().out, 'classic');
  assert.ok(kk(c).x > 0.5 && kk(c).y > 0 && kk(c).y < 0.5, 'crosses over');
  assert.equal(nn(c).x, 6); assert.equal(nn(c).y, 3);
  for (let t = 0; t < 60; t++) c.step(16);
  assert.equal(c.state().out, null); assert.equal(kk(c).y, 1);
  // Acinus, then back to Portal while the Acinus is still coming in: nothing is dropped
  c.want(unitShape('acinus')); c.step(16); c.want(unitShape('portal'));
  assert.equal(c.state().in, 'portal'); assert.ok(kk(c).x + kk(c).y > 0.9);
  // the Voronoi lobule and every view that draws none: it eases out, never off at once
  c.want(null); c.step(16);
  assert.ok(kk(c).x + kk(c).y > 0 && drawn(c), 'it eases out');
  for (let t = 0; t < 60; t++) c.step(16);
  assert.equal(drawn(c), false); assert.equal(kk(c).x + kk(c).y, 0);
  assert.equal(c.step(16), false, 'nothing wanted, nothing moves: no frame is asked for');
  c.dispose();
});

test('a picture is the body in one frame and the tracts in the next, drawn again only when the lobule changed or the zoom moved, at most every COPY_EVERY_MS, never while it dissolves', () => {
  const c = new LobuleCopies(), paints: string[] = [];
  const paint = (_t: unknown, _c: unknown, part: string) => { paints.push(part); };
  assert.equal(c.due(0, true, 200), false, 'nothing wanted: never drawn');
  c.want(unitShape('acinus'));
  assert.equal(c.due(0, false, 200), false, 'the lobule dissolving: never drawn (its pixels drop)');
  assert.equal(c.due(0, true, 200), true);
  c.capture({} as never, new Matrix4(), 200, 2, 0, paint as never);
  assert.deepEqual(paints, ['body']); assert.equal(c.captures, 0, 'half a picture is not a picture');
  assert.equal(c.due(1, true, 200), true, 'the tracts are owed: the next frame');
  c.capture({} as never, new Matrix4(), 200, 2, 1, paint as never);
  assert.deepEqual(paints, ['body', 'tracts']); assert.equal(c.captures, 1);
  assert.equal(c.due(1000, true, 200), false, 'unchanged: kept');
  c.touch();
  assert.equal(c.due(COPY_EVERY_MS - 1, true, 200), false, 'too soon');
  assert.equal(c.due(COPY_EVERY_MS, true, 200), true);
  c.capture({} as never, new Matrix4(), 200, 2, COPY_EVERY_MS, paint as never); c.capture({} as never, new Matrix4(), 200, 2, COPY_EVERY_MS + 1, paint as never);
  assert.equal(c.due(2000, true, 200 * (1 + COPY_RESCALE * 0.9)), false, 'a small zoom keeps the picture');
  assert.equal(c.due(2000, true, 200 * (1 + COPY_RESCALE * 1.1)), true, 'a zoom past a sixth draws it at its new size');
  assert.equal(c.captures, 2);
  c.dispose();
});

test('the pictures are the lobule\'s own size on the screen, within their bounds, and their lines are as wide as the lobule in focus\'s', () => {
  const c = new LobuleCopies(), got: { dpr: number; res: number; n: number }[] = [];
  const paint = (t: { width: number }, _c: unknown, _p: unknown, dpr: number, res: number) => { got.push({ dpr, res, n: t.width }); };
  c.want(unitShape('portal'));
  // (an iPhone 18 Pro at the lobule's framing: about 170 CSS px to a radius at 3 device px each)
  c.capture({} as never, new Matrix4(), 170, 3, 0, paint as never);
  const a = got[0]!;
  assert.ok(a.n >= COPY_MIN_PX && a.n <= COPY_MAX_PX && a.n % 64 === 0);
  assert.ok(Math.abs(a.n - 2 * PLATE_BOX * 170 * 3) <= 64, 'device px to device px');
  assert.ok(Math.abs(a.res * a.dpr - a.n) < 1e-6);
  assert.ok(Math.abs((a.n / (2 * PLATE_BOX)) / a.dpr - 170) < 1e-6);
  assert.ok(c.bytes > 0 && c.bytes < 2 * COPY_MAX_PX * COPY_MAX_PX * 4 * 1.34, 'two pictures with their mips');
  c.dispose();
});

test('the copies draw over the blurred field and under everything of the lobule in focus, tested against its depth, on its ground fade', () => {
  const c = new LobuleCopies();
  assert.ok(ORDER.lobuleCopies > ORDER.lobuleField && ORDER.lobuleCopies < ORDER.lobuleCellPlate && ORDER.lobuleCopies < ORDER.lobuleMarks);
  assert.equal(c.mesh.renderOrder, ORDER.lobuleCopies);
  assert.equal(c.mat.depthTest, true); assert.equal(c.mat.depthWrite, false);
  assert.equal((c.mat.userData as { fadeKind?: string }).fadeKind, 'ground');
  c.dispose();
});

test('the Lobule asks for the unit it shows (Portal, Acinus); Classic and the Voronoi cells keep the blurred field and ask for none', () => {
  const v = new LobuleView({} as never, { canvas: () => null });
  v.setVisible(true);
  const want = () => { v.update(0); return (v.copies as unknown as { b: { id: string } | null }).b?.id ?? null; };
  assert.equal(want(), null, 'free play\'s plain lobule: its neighbours are the blurred field, as before');
  for (const u of ['portal', 'acinus'] as const) { v.setUnit(u); assert.equal(want(), u, `${u}: its own`); }
  v.setUnit('classic'); assert.equal(want(), null, 'Classic: none');
  v.setUnit('voronoi'); assert.equal(want(), null, 'the Voronoi lobule keeps the blurred cells');
  // (leaving the Voronoi cell, the copies wait for the warp to be back to the hexagon: the lattice they lie on is not the cells')
  let t = 16; for (; t < 1000; t += 16) v.update(t);
  assert.equal(v.warpNow, 1, 'the cell is warped in');
  v.setUnit('portal'); v.update(t += 16);
  assert.equal((v.copies as unknown as { b: unknown }).b, null, 'still warped: none yet');
  for (; t < 3000; t += 16) v.update(t);
  assert.equal(v.copies.state().in, 'portal', 'the lattice is back: the copies come in');
  const pos = new Vector3(); v.copies.mesh.getWorldPosition(pos);
  assert.ok(v.group.children.includes(v.copies.mesh), 'on the Lobule\'s own root, so on its one fade');
  v.dispose();
});
