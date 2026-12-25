// The scene's matrices are updated once a frame (12-prong review P10-04, 3 Dec): render updated them itself, then each of its two gl.render passes walked the whole scene to update them again,
// because three updates a scene whose matrixWorldAutoUpdate is on. It is off on the figure's scene, and render's own update is the one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Scene } from 'three';

test('a frame of the figure updates the scene\'s matrices once, and neither pass asks three to again', async () => {
  const { CelScene } = await import('../src/scene/scene.ts');
  const s = new CelScene();
  try {
    assert.equal(s.scene.matrixWorldAutoUpdate, false);
    const passes: boolean[] = [];
    const gl = {
      autoClear: true, setClearColor: () => {}, clear: () => {}, clearDepth: () => {}, clearStencil: () => {},
      getContext: () => ({ invalidateFramebuffer: () => {} }),
      render: (sc: Scene) => { if (sc === s.scene) passes.push(sc.matrixWorldAutoUpdate); },   // (the post passes draw quads of their own)
      getDrawingBufferSize: (v: { set(x: number, y: number): void }) => v.set(800, 600), setRenderTarget: () => {}, getRenderTarget: () => null, getClearAlpha: () => 1, getClearColor: (c: unknown) => c,
    } as never;
    s.resize(800, 600);
    s.goTo('play', { x: 300, y: 80, w: 480, h: 420 }, 0);
    s.update(0);
    let updates = 0;
    const real = s.scene.updateMatrixWorld.bind(s.scene);
    s.scene.updateMatrixWorld = (force?: boolean) => { updates++; real(force); };
    s.render(gl);
    assert.ok(passes.length >= 2, `the two passes ran (${passes.length})`);
    assert.deepEqual([...new Set(passes)], [false], 'no pass leaves three to update the scene');
    assert.equal(updates, 1, 'one update a frame');
  } finally { s.dispose(); }
});
