// The organs' second level (review 16 Dec, MESH-01; src/scene/organs/lod.ts): the stomach, the spleen, the left kidney and the right atrium were refined for the 6x zoom and drawn like that at every zoom (a stomach triangle covered a tenth of a pixel
// on a phone at the fit). The bake keeps a coarser copy of each beside the fine one; a frame draws the one that suits how large the figure is drawn. These pin what the swap relies on: the copy is the same surface with fewer triangles, the swap
// keeps every attribute and gives back the very arrays it took, two figures do not share a swap, and the choice does not flap at its threshold.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import type { BufferGeometry } from 'three';
import { budgets } from './budgets.ts';
const B = budgets(import.meta.url);
const { decodeOrgans, LOD_SUFFIX } = await import('../src/scene/organs/baked.ts');
const bb = gunzipSync(readFileSync(new URL('../public/anatomy/organs-baked.bin', import.meta.url)));
const baked = decodeOrgans(bb.buffer.slice(bb.byteOffset, bb.byteOffset + bb.byteLength) as ArrayBuffer)!;
// (the second levels are a file of their own, read after the first picture: the page's layers take them on arrival, organs/meshes.ts onOrganLod; here they are in before the scene is made)
const lb = gunzipSync(readFileSync(new URL('../public/anatomy/organs-lod.bin', import.meta.url)));
const lateFile = decodeOrgans(lb.buffer.slice(lb.byteOffset, lb.byteOffset + lb.byteLength) as ArrayBuffer)!;
Object.assign(baked.lod, lateFile.lod); Object.assign(baked.fine, lateFile.fine);
const { LOD_BY_SIZE } = await import('../src/scene/organs/meshes.ts');
const { OrganLod, shellOf, stateOf, sameKind, levelFor, PPU_MAX, TILT_MAX, HYST } = await import('../src/scene/organs/lod.ts');
const { nearestOnSurface } = await import('../src/scene/organs/lod-resample.ts');
/** A level-1 vertex within this of the finest surface is on it (the figure's units). */
const ON_SURFACE = 1e-3;
const ORGANS = ['stomach', 'spleen', 'kidney-l', 'heart-ra'], GUT = ['duodenum', 'bowel', 'colon'], IDS = [...ORGANS, ...GUT];
/** A gut level-1 vertex within this of level 0 is on the same tube (two thirds of a pixel at a phone's fit, 266 device px a unit): its fewer sides and rings tilt a little on the tight loops. */
const ON_TUBE = 2.5e-3;
const fine = (id: string): BufferGeometry => baked.fine[id] ?? baked.organs.find(([i]) => i === id)![1];
const tris = (g: BufferGeometry): number => g.index!.count / 3;

test('the boot file holds each organ at the level every fit draws it; the late file the other level and the raw stomach (review 19 Dec, A-5)', () => {
  assert.deepEqual(Object.keys(baked.lod).sort(), [...IDS].sort());
  assert.ok(!baked.organs.some(([id]) => id.endsWith(LOD_SUFFIX)), 'no level-1 entry is left among the organs');
  const first = decodeOrgans(bb.buffer.slice(bb.byteOffset, bb.byteOffset + bb.byteLength) as ArrayBuffer)!;
  assert.deepEqual(Object.keys(first.lod).sort(), [...LOD_BY_SIZE].sort(), 'the boot file carries the coarse level of the organs every fit draws coarse');
  assert.deepEqual([...first.coarseFirst].sort(), [...LOD_BY_SIZE].sort());
  assert.deepEqual(Object.keys(first.fine), [], 'and not their fine level');
  for (const id of LOD_BY_SIZE) assert.equal(first.organs.find(([i]) => i === id)![1], first.lod[id], `${id} stands in the organs at its coarse level`);
  assert.deepEqual(first.organs.map(([id]) => id), baked.organs.map(([id]) => id), 'in the organs\' own order');
  assert.deepEqual(Object.keys(lateFile.fine).sort(), [...LOD_BY_SIZE].sort());
  assert.deepEqual(Object.keys(first.raw), [], 'the raw stomach the scope fits to is in the late file');
  assert.ok(lateFile.raw.stomach, 'kept once, beside the fine stomach');
  assert.equal(decodeOrgans(lb.buffer.slice(lb.byteOffset, lb.byteOffset + lb.byteLength) as ArrayBuffer)!.digest, first.digest, 'both files are one bake');
});

test('each second level has fewer triangles, the same attributes and the same kind of surface', () => {
  // (the gut's three tubes are one surface that changes level on one decision, meshes.ts LOD_TOGETHER: its share is the whole gut's)
  for (const ids of [...ORGANS.map((id) => [id]), GUT]) {
    const a = ids.reduce((n, id) => n + tris(fine(id)), 0), b = ids.reduce((n, id) => n + tris(baked.lod[id]!), 0);
    assert.ok(b <= a * B.LEVEL1_TRIANGLE_SHARE_MAX!, `${ids.join('+')}: level 1 has ${b} of ${a}`);
  }
  for (const id of IDS) assert.equal(sameKind(stateOf(fine(id)), stateOf(baked.lod[id]!)), null, id);
});

test('the second level stays on the first one\'s surface (the picture does not change shape)', () => {
  for (const id of IDS) {
    const tube = GUT.includes(id);
    const a = fine(id), b = baked.lod[id]!;
    const pa = a.getAttribute('position').array as Float32Array, pb = b.getAttribute('position').array as Float32Array;
    const hits = nearestOnSurface(pa, a.index!.array as Uint32Array, pb);
    let worst = 0, off = 0;
    for (let i = 0; i < hits.length; i++) {
      const h = hits[i]!;
      const q = [0, 1, 2].map((k) => h.wa * pa[h.a * 3 + k]! + h.wb * pa[h.b * 3 + k]! + h.wc * pa[h.c * 3 + k]!);
      const d = Math.hypot(pb[i * 3]! - q[0]!, pb[i * 3 + 1]! - q[1]!, pb[i * 3 + 2]! - q[2]!);
      worst = Math.max(worst, d); if (d > ON_SURFACE) off++;
    }
    // (the figure's units: the stomach is 1.1 across its radius. The few vertices that are off are the esophagus's open top end, 12 of 22017, where the first level has no face under them)
    assert.ok(worst <= (tube ? ON_TUBE : B.LEVEL1_OFF_SURFACE_MAX!), `${id}: a level-1 vertex is ${worst} from the finest surface`);
    if (!tube) assert.ok(off / hits.length <= B.LEVEL1_OFF_SHARE_MAX!, `${id}: ${off} of ${hits.length} level-1 vertices are off the finest surface`);
  }
});

test('a swap changes index and attributes in place, and swapping back gives the very same arrays', () => {
  const g = shellOf(fine('stomach')), a = stateOf(g), b = stateOf(baked.lod.stomach!);
  const lod = new OrganLod(g, a, b);
  assert.equal(lod.level, 0);
  assert.equal(lod.set(1), true);
  assert.equal(g.index, b.index);
  for (const [k, v] of b.attrs) assert.equal(g.getAttribute(k), v, k);
  assert.equal(lod.set(1), false, 'already there: nothing changes');
  lod.set(0);
  assert.equal(g.index, a.index);
  for (const [k, v] of a.attrs) assert.equal(g.getAttribute(k), v, k);
});

test('two figures\' shells are independent: one at level 1 leaves the other at level 0', () => {
  const base = fine('stomach'), one = shellOf(base), two = shellOf(base);
  new OrganLod(one, stateOf(base), stateOf(baked.lod.stomach!)).set(1);
  assert.equal(one.index, baked.lod.stomach!.index);
  assert.equal(two.index, base.index);
  assert.equal(base.index, fine('stomach').index, 'the baked geometry itself is not touched');
});

test('the level is chosen by size and turn, with a margin so it does not flap at the threshold', () => {
  const near = TILT_MAX * 0.5;
  assert.equal(levelFor({ ppu: PPU_MAX * 0.5, tilt: near }, 0), 1);
  assert.equal(levelFor({ ppu: PPU_MAX * 2, tilt: near }, 1), 0, 'drawn large: finest');
  assert.equal(levelFor({ ppu: PPU_MAX * 0.5, tilt: TILT_MAX * 2 }, 1), 0, 'turned away: finest');
  const edge = { ppu: PPU_MAX * (1 + HYST / 2), tilt: near };
  assert.equal(levelFor(edge, 0), 0, 'a little over the threshold stays at the finest');
  assert.equal(levelFor(edge, 1), 1, 'and a little over keeps the coarse one it has');
});

test('an organ built at its coarse level stays there until the fine one is given, then wears it when asked', () => {
  const coarse = baked.lod.stomach!, g = shellOf(coarse), lod = new OrganLod(g, null, stateOf(g), 1);
  assert.equal(lod.set(0), false, 'no fine level yet: it stays coarse'); assert.equal(lod.level, 1);
  lod.give(0, stateOf(fine('stomach')));
  assert.equal(lod.set(0), true); assert.equal(g.index, fine('stomach').index);
});
