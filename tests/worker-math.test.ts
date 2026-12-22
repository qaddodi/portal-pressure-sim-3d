// new-feature: src/scene/math
// The workers' plain maths (src/scene/math) against three.js itself: the same numbers to the last bit, on the courses the app builds and on odd ones.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CatmullRomCurve3 as ThreeCurve, Vector3 as ThreeVec, TubeGeometry, SphereGeometry, type BufferGeometry } from 'three';
import { ConvexHull as ThreeHull } from 'three/examples/jsm/math/ConvexHull.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CatmullRomCurve3, Vector3 } from '../src/scene/math/plain3.ts';
import { ConvexHull } from '../src/scene/math/hull.ts';
import { mergeData, sphereData, tubeData, type MeshData } from '../src/scene/math/mesh-data.ts';
import { closure, workerEntries } from '../scripts/worker-imports.mjs';

/** A repeatable stream of numbers in [0, 1). */
const stream = (seed: number) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

const courses = (): number[][][] => {
  const rnd = stream(7), out: number[][][] = [];
  for (const n of [2, 3, 4, 9, 40]) out.push(Array.from({ length: n }, () => [rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1]));
  out.push([[0, 0, 0], [0, 0, 0], [1, 0, 0], [1, 0, 0], [2, 1, 0]]);    // (doubled points: the curve's own safety checks)
  out.push([[0, 0, 0], [0, 0, 1e-6], [0, 0, 2e-6]]);                      // (a hair of a course)
  return out;
};
const same = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) => assert.deepEqual([a.x, a.y, a.z], [b.x, b.y, b.z]);

test('the plain spline gives three.js its length, points, tangents and Frenet frames, bit for bit', () => {
  for (const pts of courses()) {
    const a = new CatmullRomCurve3(pts.map((p) => new Vector3(p[0], p[1], p[2]))), b = new ThreeCurve(pts.map((p) => new ThreeVec(p[0], p[1], p[2])));
    assert.equal(a.getLength(), b.getLength());
    for (const u of [0, 0.013, 0.25, 0.5, 0.77, 0.999, 1]) { same(a.getPointAt(u), b.getPointAt(u)); same(a.getTangentAt(u), b.getTangentAt(u)); same(a.getPoint(u), b.getPoint(u)); }
    const fa = a.computeFrenetFrames(23), fb = b.computeFrenetFrames(23, false);
    for (let i = 0; i <= 23; i++) { same(fa.tangents[i]!, fb.tangents[i]!); same(fa.normals[i]!, fb.normals[i]!); same(fa.binormals[i]!, fb.binormals[i]!); }
  }
});

/** Every attribute and the index of two meshes, byte for byte (so a -0 against a 0 fails too). */
const sameMesh = (a: MeshData, b: BufferGeometry) => {
  assert.deepEqual(Object.keys(a.attributes).sort(), Object.keys(b.attributes).sort());
  for (const k of Object.keys(a.attributes)) {
    const x = a.attributes[k]!, y = b.attributes[k]!;
    assert.equal(x.itemSize, y.itemSize, k);
    assert.ok(Buffer.from(x.array.buffer).equals(Buffer.from((y.array as Float32Array).buffer)), `${k} bytes ${x.array.length} ${y.array.length} first diff at ${(x.array as Float32Array).findIndex((v, i) => !Object.is(v, (y.array as Float32Array)[i]))}`);
  }
  assert.equal(a.index!.array.constructor, b.index!.array.constructor);
  assert.ok(Buffer.from(a.index!.array.buffer).equals(Buffer.from((b.index!.array as Uint16Array).buffer)), 'index bytes');
};

test('the plain tube, cap and merge are three.js geometry, byte for byte', () => {
  for (const pts of courses()) {
    const a = new CatmullRomCurve3(pts.map((p) => new Vector3(p[0], p[1], p[2]))), b = new ThreeCurve(pts.map((p) => new ThreeVec(p[0], p[1], p[2])));
    // (4,700 rings of 15 are past 65,535 vertices: the index is three's 32 bits there, and 16 below it)
    for (const seg of [16, 150, 4700]) {
      const rings = { centres: new Float64Array((seg + 1) * 3), tangents: [] as Vector3[] };
      const ta = tubeData(a, seg, 0.013, 14, rings), tb = new TubeGeometry(b, seg, 0.013, 14, false);
      sameMesh(ta, tb);
      // (the rings it hands back are the curve's own points and tangents: the tube build reads them instead of asking the curve again)
      for (const k of [0, 1, seg >> 1, seg]) { same({ x: rings.centres[3 * k]!, y: rings.centres[3 * k + 1]!, z: rings.centres[3 * k + 2]! }, a.getPointAt(k / seg)); same(rings.tangents[k]!, a.getTangentAt(k / seg)); }
      const sa = sphereData(0.02, 14, 10).translate(0.3, -0.2, 0.7), sb = new SphereGeometry(0.02, 14, 10).translate(0.3, -0.2, 0.7);
      sameMesh(sa, sb);
      sameMesh(mergeData([ta, sa, sa]), mergeGeometries([tb, sb, sb.clone()], false)!);
    }
  }
});

test('the plain convex hull has three.js faces, in the same order', () => {
  const rnd = stream(11);
  const sets: number[][] = [];
  for (const n of [4, 9, 28, 120]) sets.push(Array.from({ length: n * 3 }, () => rnd() * 2 - 1));
  // (rings of 14 round a bent axis: the skins' own kind of input)
  const rings: number[] = [];
  for (let r = 0; r < 4; r++) for (let j = 0; j < 14; j++) { const t = (j / 14) * 2 * Math.PI; rings.push(r * 0.4 + 0.03 * Math.cos(t), 0.02 * r * r + 0.03 * Math.sin(t), 0.1 * Math.sin(r)); }
  sets.push(rings);
  for (const flat of sets) {
    const n = flat.length / 3, mine = Array.from({ length: n }, (_, i) => new Vector3(flat[3 * i], flat[3 * i + 1], flat[3 * i + 2])), theirs = Array.from({ length: n }, (_, i) => new ThreeVec(flat[3 * i], flat[3 * i + 1], flat[3 * i + 2]));
    const a = new ConvexHull().setFromPoints(mine), b = new ThreeHull().setFromPoints(theirs);
    const ring = (h: { faces: { edge: { head(): { point: unknown }; next: unknown } }[] }, pts: unknown[]) => h.faces.map((f) => { const ids: number[] = []; let e = f.edge as typeof f.edge; do { ids.push(pts.indexOf(e.head().point)); e = e.next as typeof e; } while (e !== f.edge); return ids; });
    assert.deepEqual(ring(a, mine), ring(b as never, theirs));
    assert.ok(a.faces.length > 3);
  }
});

test('no background worker reaches three.js through its value imports (a worker draws nothing, and three is a fifth of its bundle)', () => {
  const workers = workerEntries();
  assert.ok(workers.length >= 8, `found ${workers.length} workers`);
  for (const w of workers) {
    const c = closure(w);
    const bad = c.importers.map((i: { file: string; spec: string }) => `${i.file} imports ${i.spec} (reached by ${c.chain(i.file).slice(-4).join(' > ')})`);
    assert.deepEqual(bad, [], `${w} reaches three: move the drawing part to its own file (see src/scene/lobule/plate-gl.ts) or use src/scene/math/`);
  }
});
