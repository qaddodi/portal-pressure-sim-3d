// Mohammad, 9 Dec 2026: the schistosomiasis liver looked nodular (its outline lumpy like a cirrhotic edge, over a face with no nodules). Root cause: the baked organs are one set for the page, so the page's figure and the
// split orbit's second figure were handed the SAME liver geometry; each layer's LiverShape wrote its own patient's scarring into that one buffer, and the figure that wrote last set the shape of both. A split slide with a cirrhotic
// patient beside a non-cirrhotic one (schistosomiasis, PSVD, PVT, Budd-Chiari, healthy) drew the cirrhotic edge on both. These pin that a layer's liver shape is its own, for every preset, whichever figure steps first.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import type { BufferGeometry } from 'three';
const { setOrganData, setBakedOrgans, bakedOrgans } = await import('../src/scene/organs/meshes.ts');
const f = readFileSync(new URL('../public/anatomy/organs.bin', import.meta.url));
setOrganData(f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength) as ArrayBuffer);
const { decodeOrgans } = await import('../src/scene/organs/baked.ts');
const bb = gunzipSync(readFileSync(new URL('../public/anatomy/organs-baked.bin', import.meta.url)));
setBakedOrgans(decodeOrgans(bb.buffer.slice(bb.byteOffset, bb.byteOffset + bb.byteLength) as ArrayBuffer)!);
const { OrganLayer } = await import('../src/scene/organs/layer.ts');
const { createShared } = await import('../src/scene/materials/cel.ts');
const { bodyTargets } = await import('../src/scene/disease/targets.ts');
const { LiverShape, ownLiverGeometry } = await import('../src/scene/organs/liver-shape.ts');
const { PRESETS, defaultParams } = await import('../src/engine/hales/portal/scenario.js');
const { planeMap } = await import('../src/scene/organs/placed-map.ts');

const targetsFor = (cirrhosis: number) => bodyTargets({ P: new Float32Array(64) }, { cirrhosis }, null);
const liverOf = (l: InstanceType<typeof OrganLayer>): BufferGeometry => l.liverParts!.geometry;
const pos = (g: BufferGeometry) => g.getAttribute('position').array as Float32Array;
/** A layer on the baked organs with its liver at cirrhosis `c`, settled (the scarred liver's ease waits for its texture, which is laid a few ms a step). */
function settle(l: InstanceType<typeof OrganLayer>, c: number): void {
  l.setBody(targetsFor(c), true);
  // (the texture is laid 3 ms of wall time a frame (NOD_STEP_MS), so a frame count that fits one machine is short on a slower one: 322 to 421 frames here, a cap of 400 failed the nightly; step until it is laid, the cap only stops an endless loop)
  for (let i = 0, now = 0; i < 20000; i++) { now += 16; l.update(now); if (l.liverShown.cirrhosis === c) break; }
  assert.equal(l.liverShown.cirrhosis, c, 'the liver reached its cirrhosis');
}
/** The shape one patient's liver must have: a LiverShape of its own on a private copy of the baked liver. */
function expected(c: number): Float32Array {
  const g = ownLiverGeometry(bakedOrgans()!.organs.find(([id]) => id === 'liver')![1]);
  new LiverShape(g.getAttribute('position') as never, g.getAttribute('hullN').array, planeMap('liver')).apply(c);
  return Float32Array.from(pos(g));
}
const maxDiff = (a: ArrayLike<number>, b: ArrayLike<number>) => { let w = 0; for (let i = 0; i < a.length; i++) w = Math.max(w, Math.abs(a[i]! - b[i]!)); return w; };

test('two figures on the baked organs own their liver: separate position and normal buffers (the smoothed normals too: a graft turns them on its cut), the triangles and the rest shared', () => {
  const a = new OrganLayer(createShared()), b = new OrganLayer(createShared());
  a.build(); b.build();
  const ga = liverOf(a), gb = liverOf(b), file = bakedOrgans()!.organs.find(([id]) => id === 'liver')![1];
  assert.notEqual(ga, gb); assert.notEqual(ga, file);
  const own = ['position', 'normal', 'hullN', 'shadeN'];
  for (const n of own.filter((x) => file.getAttribute(x))) { assert.notEqual(ga.getAttribute(n), gb.getAttribute(n), `${n} is each figure's own`); assert.notEqual(ga.getAttribute(n), file.getAttribute(n)); }
  assert.equal(ga.index, file.index, 'the triangles are the file\'s, not a copy');
  for (const n of Object.keys(file.attributes)) if (!own.includes(n)) assert.equal(ga.getAttribute(n), file.getAttribute(n), `${n}: what no figure changes stays one buffer`);
  assert.deepEqual(Array.from(pos(ga)), Array.from(pos(file)), 'and the copy starts as the file\'s liver');
});

test('every preset: its liver is the shape of its own cirrhosis whichever figure steps first, beside a fully cirrhotic one', () => {
  const cirr = 1, scarred = expected(cirr);
  for (const p of PRESETS as { id: string }[]) {
    const c = Math.min(1, (p as unknown as { apply: (q: unknown) => { cirrhosis: number } }).apply(defaultParams()).cirrhosis ?? 0), want = expected(c);
    for (const first of ['other', 'own'] as const) {
      const own = new OrganLayer(createShared()), other = new OrganLayer(createShared());
      own.build(); other.build();
      if (first === 'other') { settle(other, cirr); settle(own, c); } else { settle(own, c); settle(other, cirr); }
      assert.ok(maxDiff(pos(liverOf(own)), want) < 1e-5, `${p.id} (cirrhosis ${c}) draws its own liver when the ${first} figure steps first`);
      assert.ok(maxDiff(pos(liverOf(other)), scarred) < 1e-5, `the cirrhotic figure beside ${p.id} keeps its scars`);
    }
  }
});

test('a liver with no cirrhosis has its outline as the file gives it: no preset without cirrhosis is ever nodular', () => {
  const rest = pos(bakedOrgans()!.organs.find(([id]) => id === 'liver')![1]);
  const smooth = Float32Array.from(rest);
  const own = new OrganLayer(createShared()), other = new OrganLayer(createShared());
  own.build(); other.build(); settle(other, 1); settle(own, 0);
  assert.ok(maxDiff(pos(liverOf(own)), smooth) < 1e-5);
});
