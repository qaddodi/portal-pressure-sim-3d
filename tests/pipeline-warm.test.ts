// iPhone ?perf at 5db72842: the Doppler, EUS-PPG and the endoscope coming in held the vessel pass 154 ms with no program linked, no geometry made and no picture sent: the GPU
// built a pipeline for each draw state it had not drawn. materials/warm.ts PipelineWarmer draws each hidden mesh's state once, in the idle slices, into a 1 x 1 target.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BoxGeometry, Group, InstancedMesh, Mesh, MeshBasicMaterial, NormalBlending, AdditiveBlending, PerspectiveCamera, type Object3D } from 'three';
import { PipelineWarmer, hiddenPipelines, pipelineKey } from '../src/scene/materials/warm.ts';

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
