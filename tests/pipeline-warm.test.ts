// iPhone ?perf at 5db72842: the Doppler, EUS-PPG and the endoscope coming in held the vessel pass 154 ms with no program linked, no geometry made and no picture sent: the GPU
// built a pipeline for each draw state it had not drawn. materials/warm.ts PipelineWarmer draws each hidden mesh's state once, in the idle slices, into a 1 x 1 target.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BoxGeometry, BufferGeometry, Group, InstancedMesh, Mesh, MeshBasicMaterial, NormalBlending, AdditiveBlending, PerspectiveCamera, type Object3D } from 'three';
import { DrawAhead, PipelineWarmer, hiddenPipelines, pipelineKey } from '../src/scene/materials/warm.ts';

function rig() {
  const root = new Group(), hidden = new Group(); hidden.visible = false; root.add(hidden);
  const ink = new MeshBasicMaterial({ transparent: true, blending: NormalBlending });
  const glow = new MeshBasicMaterial({ transparent: true, blending: AdditiveBlending, depthWrite: false });
  const a = new Mesh(new BoxGeometry(), ink), b = new Mesh(new BoxGeometry(), ink), c = new Mesh(new BoxGeometry(), glow);
  const inst = new InstancedMesh(new BoxGeometry(), new MeshBasicMaterial({ color: 1 }), 4);
  const shown = new Mesh(new BoxGeometry(), new MeshBasicMaterial({ color: 2 }));
  hidden.add(a, b, c, inst); root.add(shown);
  return { root, a, b, c, inst, shown };
}

test('each hidden draw state is drawn once, with its own material, three vertices, into the 1 x 1 target; the draw range and the target come back', () => {
  const { root, a, c } = rig();
  const log: { mat: unknown; count: number; target: unknown }[] = [];
  let current: unknown = 'canvas';
  const target = { name: 'one by one', disposed: false, dispose() { this.disposed = true; } };
  const gl = {
    getRenderTarget: () => current,
    setRenderTarget: (t: unknown) => { current = t; },
    render: (scene: Object3D) => {
      const m = scene.children[0] as Mesh;
      log.push({ mat: m.material, count: m.geometry.drawRange.count, target: current });
    },
  };
  const w = new PipelineWarmer(gl, new PerspectiveCamera(), target);
  w.add(root); w.add(root);   // (twice: a state already queued is not queued again)
  assert.equal(w.pending, 2, 'two states among the hidden plain meshes; the instanced one and the shown one are left out');
  while (w.step()) { /* (one a slice) */ }
  assert.match(w.what, /^MeshBasicMaterial, \d attributes$/, 'the last step is named for ?perf');
  assert.equal(log.length, 2);
  assert.deepEqual(log.map((l) => l.mat), [a.material, c.material]);
  assert.ok(log.every((l) => l.count === 3 && l.target === target));
  assert.equal(current, 'canvas', 'the target is put back');
  assert.equal(a.geometry.drawRange.count, Infinity, 'the draw range is put back');
  w.dispose();
  assert.ok(target.disposed);
});

test('the key tells draw states apart and leaves equal ones equal', () => {
  const { a, b, c, root } = rig();
  assert.equal(pipelineKey(a), pipelineKey(b));
  assert.notEqual(pipelineKey(a), pipelineKey(c));
  assert.equal(hiddenPipelines(root).length, 2);
});

test('a glow pass\'s meshes are warmed on their own layer into a mask-kind target, and its blur and lay quads into theirs (iPhone ?perf at a9c3f4bb, frame #2844: 415 ms at the first pick)', async () => {
  const { GlowFx } = await import('../src/scene/glow-fx.ts');
  const { GLOW_LAYER, ORGAN_GLOW_LAYER } = await import('../src/scene/glow.ts');
  const { root, a, b, c } = rig();
  a.layers.set(GLOW_LAYER); c.layers.set(ORGAN_GLOW_LAYER);
  const log: unknown[] = []; let current: unknown = 'canvas';
  const gl = { getRenderTarget: () => current, setRenderTarget: (t: unknown) => { current = t; }, render: (scene: Object3D) => { log.push((scene.children[0] as Mesh).material); } };
  const fx = new GlowFx(), ofx = new GlowFx(ORGAN_GLOW_LAYER);
  const w = new PipelineWarmer(gl, new PerspectiveCamera(), fx.maskTarget(), GLOW_LAYER);
  w.add(root);
  assert.equal(w.pending, 1, 'only the mesh on the vessels\' glow layer');
  const o = new PipelineWarmer(gl, new PerspectiveCamera(), ofx.maskTarget(), ORGAN_GLOW_LAYER);
  o.add(root);
  assert.equal(o.pending, 1, 'only the mesh on the organs\' glow layer');
  b.layers.set(GLOW_LAYER);
  const f = new PipelineWarmer(gl, new PerspectiveCamera(), 'figure');
  f.add(root);
  assert.equal(f.pending, 0, 'the figure never draws a mesh on a mask layer alone, so no pipeline is built for it in the figure\'s kind (iPhone ?perf at f34ae760: 158 and 201 ms)');
  a.layers.enable(0);
  const both = new PipelineWarmer(gl, new PerspectiveCamera(), 'figure');
  both.add(root);
  assert.equal(both.pending, 1, 'one that a figure pass draws too is still warmed there');
  a.layers.set(GLOW_LAYER); b.layers.set(0);
  const mt = fx.maskTarget();
  assert.deepEqual([mt.width, mt.height, mt.depthBuffer, mt.stencilBuffer, mt.samples], [1, 1, false, false, 0], 'the mask is a byte target with no depth, stencil or samples, as the real one');
  // the quads: blur then lay, each into a target, the state put back
  const calls: unknown[] = [];
  const gl2 = { getRenderTarget: () => current, setRenderTarget: (t: unknown) => { current = t; calls.push(t); }, render: (s: Object3D) => { calls.push(((s.children[0] as Mesh).material as { name: string }).name); },
    getContext: () => ({}), extensions: { has: () => true }, autoClear: true };
  const figureLike = { fake: true } as never;
  fx.warmQuads(gl2 as never, figureLike);
  assert.ok(calls.includes('glow blur') && calls.includes('glow lay'));
  assert.ok(calls.includes(figureLike), 'the lay is drawn into the figure-like target');
  assert.equal(current, 'canvas'); assert.equal(gl2.autoClear, true);
});

test('the organ map\'s two target kinds are warmed with every organ mesh on its layers, shown ones too, and shader materials with other sources are other programs (iPhone ?perf at 02f5defe #2526: 24 first draws)', async () => {
  const { ShaderMaterial, DepthTexture } = await import('three');
  const { ORGAN_BACK_LAYER, ORGAN_MAP_LAYER } = await import('../src/scene/compositor.ts');
  const { organMapWarmers } = await import('../src/scene/materials/warm.ts');
  const { organMapMaterial, organMapTargets } = await import('../src/scene/organ-veil/organ-map.ts');
  const root = new Group();
  const toon = (fs: string): Mesh => { const m = new Mesh(new BoxGeometry(), new ShaderMaterial({ name: 'cel toon', vertexShader: 'void main(){}', fragmentShader: fs })); m.layers.enable(ORGAN_MAP_LAYER); return m; };
  const heart = toon('void main(){ /* heart */ }'), liver = toon('void main(){ /* liver, longer */ }'), kidney = toon('void main(){ /* heart */ }');
  liver.layers.enable(ORGAN_BACK_LAYER); kidney.layers.enable(ORGAN_BACK_LAYER);
  root.add(heart, liver, kidney);   // (all shown: the figure's own warm draws were into the post target's kind and never drew these into the map's)
  assert.notEqual(pipelineKey(heart), pipelineKey(liver), 'two sources under one name are two programs');
  assert.equal(pipelineKey(heart), pipelineKey(kidney));
  const t = organMapTargets(1, 1);
  assert.ok(t.map.depthTexture instanceof DepthTexture && t.map.stencilBuffer && !t.back.stencilBuffer && !t.back.depthTexture, 'made like the map\'s own targets');
  const drawn: { target: unknown; material: unknown }[] = [];
  let current: unknown = 'canvas';
  const gl = { getRenderTarget: () => current, setRenderTarget: (x: unknown) => { current = x; }, render: (scene: Object3D) => { drawn.push({ target: current, material: (scene.children[0] as Mesh).material }); } };
  const [mapW, backW] = organMapWarmers(gl, new PerspectiveCamera(), [root]) as [PipelineWarmer, PipelineWarmer];
  assert.equal(mapW.pending, 2, 'one draw per program among the three on the map layer');
  assert.equal(backW.pending, 1, 'the back mask draws each with the one white material: one pipeline per vertex layout');
  while (mapW.step()) { /* */ } while (backW.step()) { /* */ }
  assert.ok(drawn.slice(0, 2).every((d) => d.target !== drawn[2]!.target), 'the map kind and the back kind are two targets');
  assert.equal(drawn[2]!.material, organMapMaterial);
  mapW.dispose(); backW.dispose();
});

test('the geometry uploader names the geometry of its last step for ?perf (a 26 ms step at 229357a9 named none)', async () => {
  const { GeometryUploader } = await import('../src/scene/materials/warm.ts');
  const root = new Group(), hidden = new Group(); hidden.visible = false; root.add(hidden);
  const g = new BoxGeometry(); g.name = 'lobule tiles'; hidden.add(new Mesh(g, new MeshBasicMaterial()));
  const gl = { getRenderTarget: () => null, setRenderTarget: () => undefined, render: () => undefined };
  const up = new GeometryUploader(gl, new PerspectiveCamera(), null);
  up.add(root);
  up.step();
  assert.match(up.what, /^lobule tiles, \d+ vertices, 3 attributes$/);
});

test('a chip job issues no draw while the last one is still on the chip, and goes on when its fence signals or never will (iPhone ?perf, 21 Dec: holds up to 343 ms)', async () => {
  const { oneOnTheChip } = await import('../src/scene/materials/warm.ts');
  let signalled = false, made = 0, let_go = 0, drawn = 0;
  const gl = { SYNC_GPU_COMMANDS_COMPLETE: 1, SYNC_STATUS: 2, SIGNALED: 3, fenceSync: () => ({ n: made++ }), getSyncParameter: () => (signalled ? 3 : 0), deleteSync: () => { let_go++; }, flush: () => undefined };
  const step = oneOnTheChip(gl as never, () => ++drawn === 3, 5);
  assert.equal(step(), false); assert.equal(drawn, 1);
  step(); step();
  assert.equal(drawn, 1, 'the first draw is not finished: nothing more is sent');
  signalled = true; step();
  assert.equal(drawn, 2);
  signalled = false; for (let k = 0; k < 4; k++) step();
  assert.equal(drawn, 2);
  assert.equal(step(), true, 'a fence that never signals is let go, and the job finishes');
  assert.equal(made, 2, 'no fence after the last draw'); assert.equal(let_go, 2);
  let n = 0;
  const plain = oneOnTheChip(undefined, () => ++n === 2);
  assert.equal(plain(), false); assert.equal(plain(), true, 'with no context it is the step itself');
});

test('drawing a view ahead draws every mesh under it once, hidden and instanced ones too, and puts everything back (a first dive did it in its own frames, 22 Dec)', () => {
  const geo = new BoxGeometry(), mat = new MeshBasicMaterial({ name: 'ahead' });
  const root = new Group(), hidden = new Mesh(geo, mat), many = new InstancedMesh(geo, mat, 4);
  hidden.visible = false; many.count = 0; root.visible = false; root.add(hidden, many, new Mesh(new BufferGeometry(), mat));
  const cam = new PerspectiveCamera(), mask = cam.layers.mask;
  let current: unknown = 'canvas';
  const drawn: { o: unknown; visible: boolean; count: number | undefined; into: unknown }[] = [];
  const gl = { getRenderTarget: () => current, setRenderTarget: (t: unknown) => { current = t; },
    render: (o: Object3D) => { drawn.push({ o, visible: o.visible, count: (o as InstancedMesh).count, into: current }); } };
  const job = new DrawAhead(gl, cam, null, root);
  assert.equal(job.step(), true); assert.equal(job.step(), false, 'the empty geometry has nothing to send');
  assert.deepEqual(drawn.map((d) => [Object.getPrototypeOf(d.o) === hidden, d.visible, d.count, d.into]), [[true, true, 1, null], [false, true, 1, null]]);
  assert.equal(hidden.visible, false); assert.equal(many.count, 0); assert.equal(current, 'canvas'); assert.equal(cam.layers.mask, mask);
});

test('drawing ahead waits for the chip between draws, so builds never queue up behind one another', () => {
  const geo = new BoxGeometry(), mat = new MeshBasicMaterial();
  const root = new Group(); root.add(new Mesh(geo, mat), new Mesh(geo, mat));
  let drawn = 0, signaled = false, deleted = 0;
  const gl = { getRenderTarget: () => null, setRenderTarget: () => {}, render: () => { drawn++; } };
  const chip = { fenceSync: () => ({}) as WebGLSync, getSyncParameter: () => (signaled ? 1 : 0), deleteSync: () => { deleted++; }, flush: () => {},
    SYNC_GPU_COMMANDS_COMPLETE: 0x9117 as const, SYNC_STATUS: 0x9114 as const, SIGNALED: 1 as unknown as 0x9119 };
  const job = new DrawAhead(gl, new PerspectiveCamera(), null, root, chip);
  assert.equal(job.step(), true); assert.equal(job.waiting, false);
  assert.equal(job.step(), true); assert.equal(drawn, 1, 'held while the first is still on the chip'); assert.equal(job.waiting, true, 'and says so, so the slice ends');
  signaled = true;
  assert.equal(job.step(), false); assert.equal(job.waiting, false); assert.equal(drawn, 2); assert.equal(deleted, 1);
});
