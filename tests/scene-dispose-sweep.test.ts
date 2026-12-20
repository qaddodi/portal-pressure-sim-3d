// A scene let go lets go of everything it alone holds on the GPU, and nothing another live figure still draws (src/scene/parts/sweep.ts).
// Before (audit 10 Dec): a split orbit's twin left about 170 geometries, materials and textures behind on every slide it was left.
// (a real twin's dispose is checked in tests/split-twin.test.ts, on the twin that file already builds)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BufferGeometry, DataTexture, DepthTexture, Group, Mesh, ShaderMaterial, WebGLRenderTarget } from 'three';
import { heldBy, liveScene, sweepScene } from '../src/scene/parts/sweep.ts';

type Ev = { addEventListener(n: 'dispose', f: () => void): void };
const watch = (xs: Iterable<unknown>, gone: Set<unknown>) => { for (const x of xs) (x as Ev).addEventListener('dispose', () => gone.add(x)); };

test('a scene let go frees what it alone holds, keeps what a live scene draws, and never a render target\'s texture', () => {
  const sharedGeo = new BufferGeometry(), sharedTex = new DataTexture(new Uint8Array(4), 1, 1);
  const rt = new WebGLRenderTarget(1, 1);
  const own = new ShaderMaterial({ uniforms: { a: { value: new DataTexture(new Uint8Array(4), 1, 1) }, b: { value: sharedTex }, c: { value: rt.texture }, d: { value: [new DataTexture(new Uint8Array(4), 1, 1)] } } });
  const a = new Group(); a.add(new Mesh(sharedGeo, own), new Mesh(new BufferGeometry(), [new ShaderMaterial()]));
  const b = new Group(); b.add(new Mesh(sharedGeo, new ShaderMaterial({ uniforms: { t: { value: sharedTex } } })));
  const A = { uploadRoots: [a] }, B = { uploadRoots: [b] };
  liveScene(A); liveScene(B);
  const gone = new Set<unknown>();
  const heldA = heldBy(A.uploadRoots), heldB = heldBy(B.uploadRoots);
  assert.ok(!heldA.has(rt.texture), 'a render target\'s texture is its target\'s');
  watch(heldA, gone); watch(heldB, gone);
  const n = sweepScene(A);
  assert.equal(n, [...heldA].filter((x) => !heldB.has(x)).length);
  for (const x of heldA) assert.equal(gone.has(x), !heldB.has(x));
  for (const x of heldB) assert.ok(!gone.has(x), 'B still draws it');
  assert.equal(sweepScene(B), heldB.size, 'the last scene let go frees all it holds');
});

test('a render target\'s depth texture is its target\'s too: the last scene that reads it never sweeps it', () => {
  const rt = new WebGLRenderTarget(4, 4, { depthTexture: new DepthTexture(4, 4) });
  const a = new Group(); a.add(new Mesh(new BufferGeometry(), new ShaderMaterial({ uniforms: { dep: { value: rt.depthTexture } } })));
  const A = { uploadRoots: [a] };
  liveScene(A);
  assert.ok(!heldBy(A.uploadRoots).has(rt.depthTexture!), 'three flags only the colour texture isRenderTargetTexture');
  let gone = false; rt.depthTexture!.addEventListener('dispose', () => { gone = true; });
  sweepScene(A);
  assert.equal(gone, false);
});
