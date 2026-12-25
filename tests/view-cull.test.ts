// new-feature: src/scene/micro3d/view-cull.ts
// The Sinusoid draws only what the screen can see (the picture unchanged): runs of triangles and instanced copies outside the camera's window are left out.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BufferAttribute, BufferGeometry, Group, InstancedMesh, MeshBasicMaterial, Matrix4, PerspectiveCamera } from 'three';
import { CHUNK, Copies, Cut, MARGIN, keptWindow, seenWindow } from '../src/scene/micro3d/view-cull.ts';
import { CelScene } from '../src/scene/scene.ts';
import { Sinusoid3D } from '../src/scene/micro3d/sinusoid3d.ts';
import { ORDER } from '../src/scene/compositor.ts';

/** A strip of `n` triangles, the k-th at x = k. */
function strip(n: number): BufferGeometry {
  const p = new Float32Array(n * 9), ix = new Uint32Array(n * 3);
  for (let k = 0; k < n; k++) { p.set([k, 0, 0, k + 0.5, 0, 0, k, 1, 0], k * 9); ix.set([k * 3, k * 3 + 1, k * 3 + 2], k * 3); }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(p, 3)); g.setIndex(new BufferAttribute(ix, 1));
  return g;
}
const drawn = (g: BufferGeometry): number[] => Array.from((g.index!.array as Uint32Array).subarray(0, g.drawRange.count));

test('the runs that touch the window are drawn, whole and in their built order, over the same vertices', () => {
  const g = strip(CHUNK * 6), cut = new Cut(g);
  assert.ok(cut.stale);
  cut.measure();
  const seen = cut.at({ x0: CHUNK + 1, x1: CHUNK + 2, y0: -1, y1: 1 });
  assert.equal(seen.getAttribute('position'), g.getAttribute('position'), 'no vertex is copied');
  assert.deepEqual(drawn(seen), Array.from({ length: CHUNK * 3 }, (_, i) => CHUNK * 3 + i));
  // (two separate stretches of the strip: the second and the fifth run)
  const g2 = strip(CHUNK * 6), ix = g2.index!.array as Uint32Array;
  const swapped = Uint32Array.from(ix);
  swapped.set(ix.subarray(CHUNK * 12, CHUNK * 15), 0); swapped.set(ix.subarray(0, CHUNK * 3), CHUNK * 12);
  ix.set(swapped);
  const cut2 = new Cut(g2);
  cut2.measure();
  assert.deepEqual(drawn(cut2.at({ x0: 1, x1: 2, y0: -1, y1: 1 })), Array.from(swapped.subarray(CHUNK * 12, CHUNK * 15)));
  g2.index!.needsUpdate = true;
  assert.ok(cut2.stale, 'a shape written again is measured again');
});

test('the copies outside the window are left out, and come back without the host writing them again', () => {
  const m = new InstancedMesh(new BufferGeometry(), new MeshBasicMaterial(), 8), at = new Matrix4(), c = new Copies(m);
  for (let i = 0; i < 5; i++) m.setMatrixAt(i, at.makeTranslation(i * 10, 0, 0));
  m.count = 5; m.instanceMatrix.needsUpdate = true;
  const xs = () => Array.from({ length: m.count }, (_, i) => (m.instanceMatrix.array as Float32Array)[i * 16 + 12]);
  c.apply({ x0: 15, x1: 35, y0: -1, y1: 1 });
  assert.deepEqual(xs(), [20, 30]);
  c.apply({ x0: -5, x1: 15, y0: -1, y1: 1 });
  assert.deepEqual(xs(), [0, 10]);
  c.apply(null);
  assert.deepEqual(xs(), [0, 10, 20, 30, 40]);
  // (and only the copies now drawn are sent up)
  c.apply({ x0: 15, x1: 35, y0: -1, y1: 1 });
  assert.deepEqual(m.instanceMatrix.updateRanges, [{ start: 0, count: 2 * 16 }]);
});

test('the window is what the camera sees, and is kept through a small move', () => {
  const cam = new PerspectiveCamera(30, 0.5, 1, 1000);
  cam.position.set(0, 0, 200); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
  const g = new Group(); g.updateMatrixWorld();
  const seen = seenWindow(cam, g)!, half = 214 * Math.tan(Math.PI / 12);
  assert.ok(Math.abs(seen.y1 - half) < 0.5 && Math.abs(seen.x1 - half / 2) < 0.5, JSON.stringify(seen));
  const first = keptWindow(null, seen);
  assert.ok(first.x0 < seen.x0 - MARGIN && first.y1 > seen.y1 + MARGIN);
  assert.equal(keptWindow(first, { ...seen, x0: seen.x0 + 5, x1: seen.x1 + 5 }), first);
  assert.notEqual(keptWindow(first, { ...seen, x0: seen.x0 + 40, x1: seen.x1 + 40 }), first);
  assert.notEqual(keptWindow(first, { x0: -2, x1: 2, y0: -2, y1: 2 }), first, 'a much closer view draws less');
});

test('the Sinusoid: no shaped vertex moves further from where it was built than the window allows for, and the back layers are drawn last', () => {
  const sc = new CelScene(), sin: any = new Sinusoid3D(sc.sinus, sc.shared);
  while (!sin.shapeReady) sin.prepareShapeStep();
  for (const p of sin.shapedParts()) {
    const g = p.geometry, attrs = ['dH', 'dD', 'dH2', 'dH3', 'dH4', 'dH5'].map((n) => g.getAttribute(n) as BufferAttribute | undefined);
    const pos = g.getAttribute('position') as BufferAttribute;
    let worst = 0;
    // (the half width's move runs from -2.5 µm, the venule's narrowing, to 4.5 µm, the widest lumen; Disse's from -4.5 to 2 µm: scene/lobule/model.ts, inlet.ts)
    for (let k = 0; k < pos.count; k++) for (let c = 0; c < 2; c++) for (const sdh of [-2.5, 4.5]) for (const sdd of [-4.5, 2]) {
      let v = attrs[0]!.getComponent(k, c) * sdh + attrs[1]!.getComponent(k, c) * sdd;
      for (let r = 2; r < 6; r++) if (attrs[r]) v += attrs[r]!.getComponent(k, c) * sdh ** r;
      worst = Math.max(worst, Math.abs(v));
    }
    assert.ok(worst < MARGIN - 2, `${p.toonMesh.name}: ${worst.toFixed(2)} µm`);
  }
  // (the ground, the lumen and the lumen beyond were drawn first and then painted over: every pixel was shaded 2.2 times)
  for (const p of [sin.trough, sin.troughFar, sin.ground]) assert.ok(p.toonMesh.renderOrder > sin.cells.toonMesh.renderOrder && p.toonMesh.renderOrder < ORDER.kupffer);
});
