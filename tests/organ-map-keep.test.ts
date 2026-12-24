// The organ map is kept while nothing it is drawn from moves (review P1, the part that is exact): same key, no draw; a moved camera, a changed organ or a changed size, a draw.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Color, PerspectiveCamera, Scene, Mesh, BoxGeometry, ShaderMaterial, Vector3 } from 'three';
import { OrganMap } from '../src/scene/organ-veil/organ-map.ts';
import { ORGAN_VEIL_U } from '../src/scene/organ-veil/uniforms.ts';
import { VEIL_DECL, SEE_DECL } from '../src/scene/organ-veil/glsl.ts';
import { shaderText } from './shader-text.ts';
import { sceneKey } from '../src/scene/organ-veil/scene-key.ts';
import { ORGAN_MAP_LAYER } from '../src/scene/compositor.ts';
import { organsReady, setOrganData } from '../src/scene/organs/meshes.ts';
import { CelScene } from '../src/scene/scene.ts';
import { bodyTargets } from '../src/scene/disease/targets.ts';
import { fixedSource } from '../src/scene/model-source.ts';
import { presetState } from './b4-presets.ts';
import { slotPending } from '../src/clock/idle.ts';

/** A renderer that only counts: the map's own targets are made by three without a GL context. */
function fakeGl() {
  let rt: unknown = null; const clear = new Color(0x123456); let alpha = 1, renders = 0;
  return {
    gl: {
      getClearColor: (t: Color) => t.copy(clear), getClearAlpha: () => alpha, setClearColor: (c: Color | number, a?: number) => { clear.set(c as never); if (a !== undefined) alpha = a; },
      getRenderTarget: () => rt, setRenderTarget: (r: unknown) => { rt = r; }, autoClear: true, render: () => { renders++; },
    } as never,
    renders: () => renders, setClear: (c: number) => clear.set(c),
  };
}
function sceneWithOrgan() {
  const scene = new Scene(), cam = new PerspectiveCamera(40, 1, 1, 100);
  cam.position.set(0, 0, 10); cam.updateMatrixWorld();
  const m = new ShaderMaterial({ uniforms: { tone: { value: new Color(1, 0, 0) }, time: { value: 0 } }, vertexShader: 'void main(){gl_Position=vec4(0.);}', fragmentShader: 'void main(){gl_FragColor=vec4(1.);}' });
  const organ = new Mesh(new BoxGeometry(1, 1, 1), m); organ.layers.enable(ORGAN_MAP_LAYER); scene.add(organ);
  return { scene, cam, organ, m };
}
const want = { veil: true, see: false };

test('one draw per key is enough: both maps are drawn with the veil and the show-through off, so neither reads the other, and the back mask goes first', () => {
  const seen: Array<[number, number]> = [];
  const f = fakeGl(), map = new OrganMap(), { scene, cam } = sceneWithOrgan();
  const gl = { ...(f.gl as object), render: () => seen.push([ORGAN_VEIL_U.ovlP.value.x, ORGAN_VEIL_U.seeP.value.x]) } as never;
  ORGAN_VEIL_U.ovlP.value.x = 1; ORGAN_VEIL_U.seeP.value.x = 1;   // (what render.ts left from the frame before)
  map.render(gl, cam, scene, 400, 300, { veil: true, see: true });
  assert.ok(seen.length >= 1 && seen.every(([o, s]) => o === 0 && s === 0), `strengths while the maps draw: ${JSON.stringify(seen)}`);
  // (and the vessels' and organs' shaders give nothing back at strength 0)
  assert.match(shaderText(VEIL_DECL), /if \(ovlP\.x <= 0\.0\) return 0\.0;/);
  assert.match(shaderText(SEE_DECL), /if \(seeP\.x <= 0\.0 \|\| seeOn <= 0\.0\) return 0\.0;/);
  map.dispose();
});

test('the map is drawn once at a key, then kept while nothing moves; per-frame uniforms the organ program never reads do not move the key', () => {
  const f = fakeGl(), map = new OrganMap(), { scene, cam, m } = sceneWithOrgan();
  for (let i = 0; i < 10; i++) { m.uniforms.time!.value = i; map.render(f.gl, cam, scene, 400, 300, want); }
  assert.equal(map.stats.drawn, 1, 'one draw, then kept (a second draw at the same key is the regression this pins)');
  assert.equal(map.stats.kept, 9);
  assert.equal(f.renders(), 1, 'veil off, see off: only the colour map is a draw (want.see is false here)');
  map.dispose();
});

// His 24 Dec 3570e22b report, on the variceal bleed talk: the map was drawn again on every bleeding frame for the pool's own creep and ripple.
test('the stomach pool creeping and rippling draws no map; its colour moving the wash still does', () => {
  const f = fakeGl(), map = new OrganMap(), { scene, cam, m } = sceneWithOrgan();
  const u = m.uniforms as Record<string, { value: Vector3 }>;
  for (const n of ['poolA', 'poolLand', 'poolRun', 'poolDelta']) u[n] = { value: new Vector3() };
  for (let i = 0; i < 10; i++) { for (const n of ['poolA', 'poolLand', 'poolRun']) u[n]!.value.x = i; map.render(f.gl, cam, scene, 400, 300, want); }
  assert.equal(map.stats.drawn, 1, 'the pool moving alone keeps the map');
  u.poolDelta!.value.x = 1;
  map.render(f.gl, cam, scene, 400, 300, want);
  assert.equal(map.stats.drawn, 2, 'the pool taking its colour is a change');
  map.dispose();
});

test('a moved camera, a changed organ colour, a moved organ, a new size or the clear colour each draw again', () => {
  const f = fakeGl(), map = new OrganMap(), { scene, cam, organ, m } = sceneWithOrgan();
  const settle = () => { for (let i = 0; i < 4; i++) map.render(f.gl, cam, scene, 400, 300, want); };
  settle();
  const again = (what: string, change: () => void, w = 400) => {
    const before = map.stats.drawn; change();
    map.render(f.gl, cam, scene, w, 300, want);
    assert.equal(map.stats.drawn, before + 1, what); settle();
  };
  again('camera moved', () => { cam.position.x += 0.1; cam.updateMatrixWorld(); });
  again('organ colour changed', () => { (m.uniforms.tone!.value as Color).setRGB(0, 1, 0); });
  again('organ moved', () => { organ.position.add(new Vector3(0.1, 0, 0)); scene.updateMatrixWorld(); });   // (the caller updates the matrices once a frame: render.ts)
  again('size changed', () => undefined, 500);
  again('clear colour changed', () => f.setClear(0x654321));
  map.dispose();
});

test('a program that reads time is not kept: its uniform stays in the key', () => {
  const f = fakeGl(), map = new OrganMap(), { scene, cam, m } = sceneWithOrgan();
  m.fragmentShader = 'uniform float time; void main(){gl_FragColor=vec4(time);}';
  for (let i = 0; i < 6; i++) { m.uniforms.time!.value = i; map.render(f.gl, cam, scene, 400, 300, want); }
  assert.equal(map.stats.drawn, 6);
  map.dispose();
});

test('a key it cannot make (an unknown uniform kind) is NaN: that frame is always drawn', () => {
  const { scene, cam, m } = sceneWithOrgan();
  m.uniforms.odd = { value: { weird: 1 } };
  assert.ok(Number.isNaN(sceneKey(scene, cam, 1 << ORGAN_MAP_LAYER, 10, 10)));
});

test('the maps are drawn again at least every KEEP_MAX frames even when the key never moves', () => {
  const f = fakeGl(), map = new OrganMap(), { scene, cam } = sceneWithOrgan();
  for (let i = 0; i < 200; i++) map.render(f.gl, cam, scene, 400, 300, want);
  // one draw, KEEP_MAX kept frames, one draw, ...: a draw every KEEP_MAX + 1 frames, the first one on frame 0
  assert.equal(map.stats.drawn, Math.ceil(200 / (OrganMap.KEEP_MAX + 1)), `drawn ${map.stats.drawn}`);
  map.dispose();
});

test('the real figure: the key of the organ layers stands still at rest while the engine ticks, and moves when the patient changes', async () => {
  const p = await presetState('cirr-decomp'), p2 = await presetState('healthy').catch(() => null);
  const src = fixedSource({ ...p.frame, running: true } as never, p.params, { P: p.healthyP, Q: p.frame.Q as never });
  const s = new CelScene({ source: src });
  s.disease.organs.setBody(bodyTargets(p.frame, p.params, p.healthyP), true);
  const b = readFileSync(new URL('../public/anatomy/organs.bin', import.meta.url));
  setOrganData(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  await organsReady; await new Promise((r) => setTimeout(r, 0));
  s.dataChanged();
  let now = 1000;
  const step = (n: number, tick: boolean) => { for (let i = 0; i < n; i++) { now += 16; if (tick && i % 2 === 0) { src.set({ ...p.frame, running: true, t: now / 1000 } as never); s.dataChanged(); } s.update(now); } };
  step(400, false);
  // (at rest means the background work that settles the figure is done too: the liver's texture is laid a few rows a turn in the page's one slot, so a fixed count of frames is
  //  enough alone and not beside other tests, where the key read while it was still going moved: 3 of 5 gate runs, 16 Dec. The slot's own count says when it is done.)
  const t0 = performance.now();
  while (slotPending() > 0 && performance.now() - t0 < 120_000) { step(1, false); await new Promise((r) => setTimeout(r, 2)); }
  assert.equal(slotPending(), 0, 'the background work that settles the figure finished');
  step(10, false);
  const cam = s.rig.camera, layers = (1 << ORGAN_MAP_LAYER) | (1 << 4);
  const key = () => { cam.updateMatrixWorld(); s.scene.updateMatrixWorld(true); return sceneKey(s.scene, cam, layers, 800, 600); };
  const k0 = key(); assert.ok(!Number.isNaN(k0), 'the organs can be keyed (every uniform kind is known)');
  step(120, true);
  assert.equal(key(), k0, 'engine ticks, flow marks and the pool ripple do not move the organ key');
  if (p2) {
    src.set({ ...p2.frame, running: true, jump: true } as never, p2.params);
    s.disease.organs.setBody(bodyTargets(p2.frame, p2.params, p2.healthyP), false); s.dataChanged(); step(5, false);
    assert.notEqual(key(), k0, 'a different patient changes the organs, so the key moves');
  }
  s.dispose();
});

test('the organ map is a quarter while the camera moves and half at rest (his yes, 19 Dec), and keeps both sizes so a gesture never allocates', async () => {
  const { MAP_MOTION, mapSide } = await import('../src/scene/organ-veil/organ-map.ts');
  assert.equal(mapSide(1000), 500); MAP_MOTION.moving = true;
  try { assert.equal(mapSide(1000), 250); } finally { MAP_MOTION.moving = false; }
  const m = new OrganMap(), ensure = (w: number, h: number) => (m as unknown as { ensure(w: number, h: number): void }).ensure(w, h);
  try {
    ensure(500, 400); const half = ORGAN_VEIL_U.tOrgCol.value;
    ensure(250, 200); const quarter = ORGAN_VEIL_U.tOrgCol.value;
    ensure(500, 400); assert.equal(ORGAN_VEIL_U.tOrgCol.value, half, 'rest takes back the half map it had');
    ensure(250, 200); assert.equal(ORGAN_VEIL_U.tOrgCol.value, quarter, 'the next move takes back the quarter one');
  } finally { m.dispose(); }
});
