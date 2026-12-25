// The bleeding stream runs INSIDE the stomach, behind its front wall, and is seen through the wall (Mohammad, 4 Dec: "the blood from the varix is actually OUTSIDE the stomach", then "Draw it INSIDE!!!!").
// Root cause: the stream was drawn at the front wall's depth plus a standoff, in front of the wall, so from any turned camera it floated over the stomach. Now its depth is the lumen's middle
// (lumen.ts streamZ; tests/bleed-in-lumen.test.ts pins it between the walls), it is drawn before the stomach's fills so the wall lies over it, and the wall's wash is opened along its screen silhouette.
(globalThis as { location?: unknown }).location = { search: '', pathname: '/', hostname: 'localhost' };
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BoxGeometry, PerspectiveCamera } from 'three';
import { BleedLayer } from '../src/scene/disease/bleed.ts';
import { RUN_POINTS, WINDOW_K, WINDOW_PAD } from '../src/scene/organs/pool-level.ts';
import { OrganLayer } from '../src/scene/organs/layer.ts';
import { ORGAN_FS } from '../src/scene/organs/organ-shader.ts';
import { GUT_RENDER } from '../src/scene/compositor.ts';
import { createShared } from '../src/scene/materials/cel.ts';
import { poolRegion } from '../src/scene/organs/pool-region.ts';
import { x3, y3 } from '../src/scene/figure-frame.ts';
import { shaderText } from './shader-text.ts';

test('the stream is drawn before the stomach, so the wall lies over it (never over the wall)', () => {
  const b = new BleedLayer(createShared());
  b.set({ active: true, site: 'VAR', rate: 90, total: 600 }, 0.05, true, 0.6, 1);
  const meshes = b.group.children.flatMap((g) => g.children);
  assert.ok(meshes.length > 0, 'the stream has meshes');
  for (const m of meshes) assert.ok(m.renderOrder < GUT_RENDER.stomach!.pre!, `renderOrder ${m.renderOrder} comes before the stomach's depth pass ${GUT_RENDER.stomach!.pre}`);
  b.dispose();
});

test('the stream hands the stomach its silhouette: RUN_POINTS rings with a radius, shown while it runs, gone when it does not', () => {
  const b = new BleedLayer(createShared());
  b.set({ active: true, site: 'VAR', rate: 90, total: 600 }, 0.05, true, 0.6, 1);
  assert.equal(b.run.length, RUN_POINTS * 4);
  assert.ok(b.openness > 0.9, 'a running stream is whole');
  let wide = 0;
  for (let i = 0; i < RUN_POINTS; i++) wide = Math.max(wide, b.run[i * 4 + 2]!);
  assert.ok(wide > 2 && wide < 12, `the widest ring is ${wide.toFixed(1)} figure units`);
  b.set({ active: false, site: 'VAR', rate: 90, total: 600 }, 0.05, true, 0.6, 0);
  assert.equal(b.openness, 0, 'no stream, no window');
  b.dispose();
});

test('the stomach opens its wash along the stream on the screen, from any camera: pixels of the figure target, never the wall\'s own coordinates', () => {
  const o = new OrganLayer(createShared(), { stomach: () => new BoxGeometry(0.5, 1.2, 0.3, 3, 30, 1).translate(x3(850), y3(400), 0) });
  const run = new Float32Array(RUN_POINTS * 4);
  for (let i = 0; i < RUN_POINTS; i++) { run[i * 4] = 800 + i * 4; run[i * 4 + 1] = 260 + i * 12; run[i * 4 + 2] = 4; run[i * 4 + 3] = 0.05; }
  const u = o.byId.get('stomach')!.toon.uniforms, shot = (yaw: number): number[] => {
    const cam = new PerspectiveCamera(30, 1.5, 0.1, 100); cam.position.set(Math.sin(yaw) * 3, 0.1, Math.cos(yaw) * 3); cam.lookAt(x3(850), y3(400), 0); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    o.setStreamRun(run, 1); o.writeStreamWindow(cam, 900, 600, 1);
    const p = (u.poolRun!.value as { x: number; y: number; z: number }[])[0]!;
    return [p.x, p.y, p.z, (u.poolWin!.value as { x: number; y: number }).y];
  };
  const a = shot(0), b = shot(0.25);
  assert.ok(a[0]! > 0 && a[0]! < 900 && a[1]! > 0 && a[1]! < 600 && a[2]! > 0, 'a ring lands on the target with a radius in pixels');
  assert.ok(Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!) > 1, 'it follows the camera (turned 14 degrees, it is somewhere else)');
  assert.equal(a[3], 1);
  o.setStreamRun(run, 1); o.writeStreamWindow(new PerspectiveCamera(), 900, 600, 0);
  assert.equal((u.poolWin!.value as { y: number }).y, 0, 'the organs\' own fade takes the window with them');
});

test('the shader opens the wash along the stream on the screen, with the focus reveal\'s pixel mapping', () => {
  const fs = shaderText(ORGAN_FS);
  assert.ok(fs.includes('uniform vec4 poolRun[25];'));
  assert.ok(fs.includes('vec2 pp = gl_FragCoord.xy * frvC.xy * frvC.zw;'));
  assert.ok(fs.includes('lay *= 1.0 - 0.88 * poolWin.y'));
  assert.equal(WINDOW_K, 0.88);
  assert.ok(WINDOW_PAD > 0);
});

test('the mound stands under the stream\'s tip: the landing is laid in the box the stomach is drawn in, never the old figure\'s (16% off: the stream missed its mound)', async () => {
  const { poolUniforms } = await import('../src/scene/organs/pool-level.ts');
  const { fitStream } = await import('../src/scene/disease/stream-fit.ts');
  const { poolSurfaceY } = await import('../src/scene/organs/pool-level.ts');
  const box: [number, number, number, number] = [x3(520), y3(250), 0.5, 0.6];
  for (const site of ['VAR', 'GV'] as const) {
    const q = poolUniforms(box, 0.6, { site, rate: 90, total: 600 });
    const tip = fitStream(site, 90, poolSurfaceY(0.6)).xl;
    assert.ok(Math.abs(box[0] + q.landX * box[2] - x3(tip)) < 1e-9, `${site}: the mound's x is the tip's x in the drawn box`);
  }
});

test('the layer lays the pool by the box it draws the stomach in', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../src/scene/organs/layer.ts', import.meta.url), 'utf8');
  assert.ok(src.includes('poolUniforms([b.x, b.y, b.z, b.w], this.pool.value, this.body.bleed)'));
});

test('the stream\'s last stretch is drawn again in the vessels\' pass, see-through, so a vein crossing the landing shows through the blood (Mohammad\'s pick, 4 Dec)', () => {
  const b = new BleedLayer(createShared());
  b.set({ active: true, site: 'VAR', rate: 90, total: 600 }, 0.05, true, 0.6, 1);
  const ghost = b.group.children.find((c) => (c as { material?: { name?: string } }).material?.name === 'bleed jet ghost') as unknown as { layers: { isEnabled(n: number): boolean }; material: { uniforms: { alpha: { value: number } } } };
  assert.ok(ghost, 'the ghost is there');
  assert.ok(ghost.layers.isEnabled(1), 'in the vessels\' pass');
  assert.ok(ghost.material.uniforms.alpha.value > 0.3 && ghost.material.uniforms.alpha.value < 0.6, 'half see-through while it runs');
  b.set({ active: false, site: 'VAR', rate: 90, total: 600 }, 0.05, true, 0.6, 0);
  assert.equal(ghost.material.uniforms.alpha.value, 0, 'gone when the bleed stops');
  b.dispose();
});

test('the part of the organs a bleed redraws holds the whole stream and the pool from any camera, and is none without a bleed', () => {
  for (const site of ['VAR', 'GV'] as const) for (const fill of [0.05, 0.4, 1]) {
    const o = new OrganLayer(createShared(), { stomach: () => new BoxGeometry(0.5, 1.4, 0.3, 3, 30, 1).translate(x3(850), y3(400), 0) }), b = new BleedLayer(createShared());
    const u = o.byId.get('stomach')!.toon.uniforms, land = u.poolLand!.value as { z: number; w: number };
    const cam = new PerspectiveCamera(30, 1.5, 0.1, 100);
    Object.defineProperty(o, 'poolShown', { value: fill });
    const from = (yaw: number, at = 5): void => { cam.position.set(Math.sin(yaw) * at, 0.1, Math.cos(yaw) * at); cam.lookAt(x3(800), y3(400), 0); cam.updateMatrixWorld(); cam.updateProjectionMatrix(); };
    from(0);
    assert.equal(poolRegion(o, site, cam, 900, 600), null, 'nothing runs');
    land.z = 1;
    for (const yaw of [-0.8, 0, 0.5, 1.2]) {
      from(yaw);
      for (let i = 0; i < 12; i++) {
        b.set({ active: true, site, rate: 90, total: 600 }, 0.09, i === 0, fill, 1);
        assert.equal(b.site, site);
        o.setStreamRun(b.run, b.openness); o.writeStreamWindow(cam, 900, 600, 1); land.w = i;
        const r = poolRegion(o, site, cam, 900, 600)!, win = (u.poolWin!.value as { x: number }).x;
        for (const p of u.poolRun!.value as { x: number; y: number; z: number }[]) {
          const m = p.z + 3 * win, inX = p.x - m >= r.x && p.x + m <= r.x + r.w, inY = p.y - m >= r.y && p.y + m <= r.y + r.h;
          assert.ok(inX && inY, `${site} fill ${fill} yaw ${yaw}: ring ${p.x.toFixed(0)},${p.y.toFixed(0)} in ${JSON.stringify(r)}`);
        }
        assert.ok(r.w * r.h < 900 * 600 * 0.5, 'a part, not the picture');
      }
    }
    from(0, 0.2); assert.deepEqual(poolRegion(o, site, cam, 900, 600), { x: 0, y: 0, w: 900, h: 600 }, 'a camera inside the stomach: the whole target');
    b.dispose();
  }
});
