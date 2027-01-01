// iPhone ?perf 9 Dec (his self-test and e2e625d7): the disease system was the costliest script work of a frame (median 5.9 ms, 18 to 27 ms frames) and, in node, 56 percent of a frame's whole update while the
// scarred liver eased came from three's computeVertexNormals on the liver, run every frame. The liver now takes the same normals from organs/vertex-normals.ts, read on the typed arrays. These pin
// that it is the SAME numbers (every bit, also for a triangle that names a vertex twice, a degenerate one and a vertex no triangle uses) and that it is the one call the per-frame site makes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BufferGeometry, Float32BufferAttribute, InterleavedBuffer, InterleavedBufferAttribute, Uint16BufferAttribute } from 'three';
import { computeVertexNormals } from '../src/scene/organs/vertex-normals.ts';

const same = (a: ArrayLike<number>, b: ArrayLike<number>, what: string): void => {
  const x = new Uint32Array(new Float32Array(a).buffer), y = new Uint32Array(new Float32Array(b).buffer);
  let bad = -1; for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) { bad = i; break; }
  assert.equal(bad, -1, `${what}: first differing float at ${bad}`);
};
/** A bumpy ball of triangles with the awkward cases in it. */
function mesh(n: number, seed: number): BufferGeometry {
  let s = seed; const rnd = (): number => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const pos: number[] = [], idx: number[] = [];
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const u = (i / n) * 6.28, v = (j / n) * 3.14, r = 1 + 0.2 * rnd(); pos.push(r * Math.sin(v) * Math.cos(u) * 100, r * Math.sin(v) * Math.sin(u) * 100, r * Math.cos(v) * 100); }
  pos.push(5, 5, 5);   // (a vertex no triangle names)
  const w = n + 1;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * w + i, b = a + 1, c = a + w, d = c + 1; idx.push(a, c, b, b, c, d); }
  idx.push(0, 0, 1, 2, 3, 3, 4, 5, 4);   // (corners named twice)
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new Float32BufferAttribute(new Float32Array(pos.length), 3)); g.setIndex(idx);
  return g;
}

test('the same normals as three\'s, bit for bit, on a rough mesh with doubled corners and an unused vertex, again after the positions move', () => {
  for (const seed of [1, 7, 99]) {
    const a = mesh(40, seed), b = mesh(40, seed);
    a.computeVertexNormals(); computeVertexNormals(b);
    same(b.getAttribute('normal').array, a.getAttribute('normal').array, `seed ${seed}`);
    for (let r = 0; r < 3; r++) {   // (the liver's frames: the same buffers, positions moved a little, normals made again over the old ones)
      const pa = a.getAttribute('position').array as Float32Array, pb = b.getAttribute('position').array as Float32Array;
      for (let i = 0; i < pa.length; i++) { const d = Math.sin(i * 12.9898 + r) * 0.7; pa[i] += d; pb[i] += d; }
      a.computeVertexNormals(); computeVertexNormals(b);
      same(b.getAttribute('normal').array, a.getAttribute('normal').array, `seed ${seed} move ${r}`);
    }
  }
});

test('the normal attribute is marked for upload, and what the fast path does not read goes to three\'s own', () => {
  const g = mesh(8, 3), na = g.getAttribute('normal') as Float32BufferAttribute, v0 = na.version; computeVertexNormals(g);
  assert.ok(na.version > v0, 'sent to the GPU');
  const bare = new BufferGeometry(); bare.setAttribute('position', new Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3));   // (no index, no normals yet)
  computeVertexNormals(bare); assert.deepEqual([...bare.getAttribute('normal').array], [0, 0, 1, 0, 0, 1, 0, 0, 1]);
  const il = new BufferGeometry(), buf = new InterleavedBuffer(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), 3);
  il.setAttribute('position', new InterleavedBufferAttribute(buf, 3, 0)); il.setAttribute('normal', new Float32BufferAttribute(new Float32Array(9), 3)); il.setIndex(new Uint16BufferAttribute([0, 1, 2], 1));
  computeVertexNormals(il); assert.deepEqual([...il.getAttribute('normal').array], [0, 0, 1, 0, 0, 1, 0, 0, 1]);
});

test('the liver\'s per-frame site makes its normals this way, and a fast one is the point: the same mesh at the liver\'s size takes under half of three\'s time', () => {
  assert.match(readFileSync(new URL('../src/scene/organs/layer.ts', import.meta.url), 'utf8'), /liverShape\?\.apply\([^;]*\)\) \{ computeVertexNormals\(this\.liverGeometry!\)/);
  const a = mesh(160, 5), b = mesh(160, 5);   // (about 51 000 triangles: the liver is 59 000)
  const time = (fn: () => void): number => { fn(); const t = performance.now(); for (let i = 0; i < 6; i++) fn(); return (performance.now() - t) / 6; };
  const three = time(() => a.computeVertexNormals()), mine = time(() => computeVertexNormals(b));
  console.log(`vertex normals, ${(a.index!.count / 3) | 0} triangles: three ${three.toFixed(2)} ms, here ${mine.toFixed(2)} ms (node)`);
  assert.ok(mine < three / 2, `${mine.toFixed(2)} ms against ${three.toFixed(2)} ms`);
});
