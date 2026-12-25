// The anti-aliasing pass (src/scene/post-aa.ts): the mode the address asks for, the 4x multisampled texture the figure is drawn into (the canvas's own size, made again when it changes), the
// fallbacks (no samples -> FXAA; FXAA refused -> the plain copy; the copy refused -> the canvas made again with its depth and stencil), and the order the scene draws in.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Group, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, Vector4, WebGLRenderTarget, type Camera, type Material, type Object3D } from 'three';
import { PostAA, aaMode, canvasBuffers, AA_FS, COPY_FS, MSAA_SAMPLES, type AaRenderer } from '../src/scene/post-aa.ts';
import { installShaderGuard } from '../src/scene/gl/shader-guard.ts';
import { sceneSource } from './helpers/scene-source.ts';

const gl = (w: number, h: number, maxSamples?: number): AaRenderer => ({ getDrawingBufferSize: (v: Vector2) => v.set(w, h), ...(maxSamples === undefined ? {} : { capabilities: { maxSamples } }) });

/** Tell the shader guard the driver refused `m`'s program (what a bad driver does), as the app's guard hears it. */
function refuse(p: PostAA, m: Material): void {
  const program = {};
  const renderer = { debug: { onShaderError: null as unknown }, properties: { get: (x: Material) => (x === m ? { currentProgram: { program } } : {}) } };
  installShaderGuard(renderer, { traverse() {} } as never, () => undefined, () => p.materials);
  const fn = renderer.debug.onShaderError as (gl: unknown, program: unknown, vs: unknown, fs: unknown) => void;
  const glx = { getShaderInfoLog: () => 'ERROR: 0:1: bad', getProgramInfoLog: () => '' };
  const origError = console.error; console.error = () => undefined;
  try { fn(glx, program, {}, {}); } finally { console.error = origError; }
}

test('the address picks the mode: MSAA by default, FXAA on an iPhone, ?aa= whichever is named', () => {
  assert.equal(aaMode(''), 'msaa');
  assert.equal(aaMode('?x=1'), 'msaa');
  assert.equal(aaMode('?aa=msaa'), 'msaa');
  assert.equal(aaMode('?aa=fxaa'), 'fxaa');
  assert.equal(aaMode('?aa=off'), 'off');
  assert.equal(aaMode('?aa=bogus'), 'msaa');
  const phone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15';
  assert.equal(aaMode('', phone), 'fxaa', 'his iPhone ran far faster without the 4x samples (24 Dec)');
  assert.equal(aaMode('?aa=msaa', phone), 'msaa', 'the way back to 4x, to compare');
  assert.equal(aaMode('', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)'), 'msaa', 'a Mac and an iPad keep 4x');
});

test('the default target is 4x multisampled with a depth buffer and a stencil, the size of the drawing buffer, made again only when that changes', () => {
  assert.equal(MSAA_SAMPLES, 4);
  assert.equal(new PostAA('off').target(gl(100, 50)), null);
  const p = new PostAA('msaa');
  const a = p.target(gl(786, 1704))!;
  assert.equal(a.width, 786); assert.equal(a.height, 1704);
  assert.equal(a.samples, 4, 'four samples, the owner\'s choice (2 Dec 2026)');
  assert.ok(a.depthBuffer && a.stencilBuffer, 'the two passes of the figure need depth and stencil in the target');
  assert.equal(a.storeMultisampledDepthBuffer, false, 'no depth of field: nothing reads the multisampled depth after a resolve (the passes draw unresolved and clear it)');
  assert.equal(a.resolveDepthBuffer, false);
  assert.equal(p.target(gl(786, 1704)), a, 'the same size keeps the texture');
  const b = p.target(gl(1179, 2556))!;
  assert.notEqual(b, a); assert.equal(b.width, 1179); assert.equal(b.samples, 4);
  assert.deepEqual(p.describe(), { aa: 'MSAA 4x', samples: 4, width: 1179, height: 2556 }, '?perf names the samples');
  p.dispose();
});

test('a device that offers fewer samples gets what it offers; one that offers fewer than 2 gets none, and FXAA resolves the target', () => {
  const p = new PostAA('msaa');
  assert.equal(p.target(gl(10, 10, 8))!.samples, 4, 'more than asked: 4');
  assert.equal(p.target(gl(10, 10, 2))!.samples, 2, 'less than asked: what it has');
  assert.equal(p.describe().aa, 'MSAA 2x');
  const none = p.target(gl(10, 10, 0))!;
  assert.equal(none.samples, 0);
  assert.deepEqual(p.describe(), { aa: 'FXAA', samples: 0, width: 10, height: 10 });
  assert.ok(none.depthBuffer && none.stencilBuffer, 'the fallback target keeps depth and stencil too');
  p.dispose();
});

test("?perf's Bench takes only the 4x samples away: the same pass, depth and stencil, resolved by the plain copy and not FXAA", () => {
  const p = new PostAA('msaa');
  p.unsampled = true;
  const rt = p.target(gl(786, 1704))!;
  assert.equal(rt.samples, 0); assert.ok(rt.depthBuffer && rt.stencilBuffer, 'the vessels still overlap as they do');
  assert.deepEqual(p.describe(), { aa: 'none', samples: 0, width: 786, height: 1704 });
  p.unsampled = false;
  assert.equal(p.target(gl(786, 1704))!.samples, 4);
  p.dispose();
  const f = new PostAA('fxaa');
  f.unsampled = true;
  f.target(gl(10, 10));
  assert.equal(f.describe().aa, 'none', 'on an iPhone the step takes the filter away');
  f.dispose();
});

test('?aa=fxaa is the filter on a target with no samples, with the texel size the taps need', () => {
  const p = new PostAA('fxaa');
  const b = p.target(gl(1179, 2556))!;
  assert.equal(b.samples, 0, 'no multisampling in that mode');
  const res = p.material.uniforms.resolution!.value as Vector2;
  assert.ok(Math.abs(res.x - 1 / 1179) < 1e-12 && Math.abs(res.y - 1 / 2556) < 1e-12, 'one texel, so the taps land on neighbours');
  assert.equal(p.describe().aa, 'FXAA');
  p.dispose();
});

test('GFX-10: a refused FXAA program leaves the figure drawing into a target with depth and stencil, resolved by the plain copy', () => {
  const p = new PostAA('fxaa');
  assert.ok(p.target(gl(10, 10)));
  refuse(p, p.material);
  assert.equal(p.on, true, 'the pass is still on');
  const t = p.target(gl(10, 10))!;
  assert.ok(t && t.depthBuffer && t.stencilBuffer, 'the figure still draws into a target that has depth and stencil');
  assert.equal(p.describe().aa, 'none', 'the plain copy now resolves it');
  // the same with the MSAA-less device whose only resolve was FXAA
  const q = new PostAA('msaa');
  q.target(gl(10, 10, 0)); q.fail();
  assert.equal(q.on, true); assert.ok(q.target(gl(10, 10, 0))!.depthBuffer);
});

test('GFX-10: a refused plain copy tells the stage to make the canvas again with depth and stencil, and the target is let go', () => {
  const p = new PostAA('msaa');
  let told = 0; p.onDirect = () => { told++; };
  assert.ok(p.target(gl(10, 10)));
  refuse(p, p.copyMaterial);
  assert.equal(told, 1);
  assert.equal(p.on, false);
  assert.equal(p.target(gl(10, 10)), null);
  assert.deepEqual(canvasBuffers('msaa', false, true), { depth: true, stencil: true }, 'the canvas made again for the direct draw has both');
});

test('the scene draws both passes into the texture, then the canvas takes the resolved picture; the canvas itself is never multisampled', () => {
  const scene = sceneSource();
  const at = (s: string) => scene.indexOf(s, scene.indexOf('render(gl: WebGLRenderer)'));
  assert.ok(at('this.post.target(gl)') > 0 && at('gl.setRenderTarget(into)') > at('this.post.target(gl)'));
  assert.ok(at('gl.setRenderTarget(null)') > at('cam.layers.set(VESSEL_LAYER)'), 'the canvas is back only after the vessels');
  assert.ok(at('this.post.resolve(gl, ') > at('gl.setRenderTarget(null)'));
  const stage = readFileSync('src/scene/Stage.tsx', 'utf8');
  assert.match(stage, /const mode = aaMode\(\);/);
  assert.match(stage, /antialias: false/, 'the samples are the target\'s: a multisampled canvas as well would double the memory and add nothing');
  assert.doesNotMatch(stage, /msaaFor|MSAA_OFF_FROM_DPR/);
  assert.match(stage, /cel\.post\.onDirect = /, 'a refused copy remakes the canvas');
  assert.match(stage, /\.\.\.cel\.post\.materials/, 'the guard knows both programs of the pass');
  assert.match(stage, /warmPrograms\(wgl, cel\.scene, cel\.rig\.camera, cel\.post\.target\(gl\), bootBeat\)/, 'every program of the scene is built into the pass\'s target');
  assert.ok(stage.indexOf('warmPrograms(gl') < stage.indexOf('figureDrawn();'), 'before the first frame, under the splash (L3)');
});

test('the filter leaves a flat pixel after five reads and walks an edge to its ends (the short form beaded thin outlines); the copy is one tap', () => {
  assert.match(AA_FS, /if \(range < max\(EDGE_MIN, lMax \* EDGE_REL\)\)/);
  assert.match(AA_FS, /for \(int i = 0; i < 8; i\+\+\)/);
  assert.equal((COPY_FS.match(/texture2D\(/g) ?? []).length, 1);
});

test('the canvas keeps its depth and stencil whenever a frame can be drawn straight to it (the inspector\'s live switch included), so the pass off never changes the opacity or the order of the vessels', () => {
  assert.deepEqual(canvasBuffers('msaa', false), { depth: false, stencil: false });   // the pass on, no switch: the pass's own target has both
  assert.deepEqual(canvasBuffers('fxaa', false), { depth: false, stencil: false });
  assert.deepEqual(canvasBuffers('msaa', true), { depth: true, stencil: true });      // ?inspect: the panel can turn the pass off on this canvas
  assert.deepEqual(canvasBuffers('off', false), { depth: true, stencil: true });
  const stage = readFileSync(new URL('../src/scene/Stage.tsx', import.meta.url), 'utf8');
  assert.match(stage, /depth: buffers\.depth, stencil: buffers\.stencil/, 'Stage.tsx makes the canvas with canvasBuffers, never with a bare `!post`');
});

test('a draw that is not the last into the figure\'s target makes no resolve, and the target keeps its samples (speed, 10 Dec)', async () => {
  const { drawUnresolved } = await import('../src/scene/post-aa.ts');
  const { WebGLRenderTarget } = await import('three');
  const rt = new WebGLRenderTarget(4, 4, { samples: 4 });
  let during = -1;
  drawUnresolved(rt, () => { during = rt.samples; });
  assert.equal(during, 0, 'three sees no samples at the end of the draw, so it does not resolve');
  assert.equal(rt.samples, 4, 'and the target has them again after');
  assert.throws(() => drawUnresolved(rt, () => { throw new Error('x'); }));
  assert.equal(rt.samples, 4, 'even when the draw throws');
  let ran = false; drawUnresolved(null, () => { ran = true; }); assert.ok(ran, 'no target: the draw runs as it is');
});

test('with the depth of field on, the multisampled depth is stored as it was, and the depth is resolved for the blur to read', async () => {
  const { PostDof } = await import('../src/scene/post-dof.ts');
  const dof = new PostDof(() => true, { coarsePointer: false, hover: true, width: 1440, touchMac: false, reducedMotion: false });
  const p = new PostAA('msaa', dof);
  const t = p.target(gl(2160, 1350))!;
  assert.ok(t.depthTexture, 'the blur reads a depth texture');
  assert.equal(t.resolveDepthBuffer, true);
  assert.equal(t.storeMultisampledDepthBuffer, true);
  p.dispose();
});

test('resolveNow makes the one resolve of a target with samples (an empty scene, whole target) and nothing for one without', async () => {
  const { resolveNow } = await import('../src/scene/post-aa.ts');
  const { WebGLRenderTarget, PerspectiveCamera } = await import('three');
  const cam = new PerspectiveCamera();
  const seen: { objects: number; samples: number }[] = [];
  const rt = new WebGLRenderTarget(4, 4, { samples: 4 });
  const fake = { render: (scene: { children: unknown[] }) => { seen.push({ objects: scene.children.length, samples: rt.samples }); } };
  resolveNow(fake, rt, cam);
  assert.deepEqual(seen, [{ objects: 0, samples: 4 }], 'one render of nothing, with the samples on, so three blits at its end');
  resolveNow(fake, new WebGLRenderTarget(4, 4, { samples: 0 }), cam); resolveNow(fake, null, cam);
  assert.equal(seen.length, 1, 'no samples, no target: no draw');
});

/** A camera at 10 on a target of 200 x 200, and a square of `size` at x with `uniforms`, in the organ pass. */
function organScene() {
  const scene = new Scene(), cam = new PerspectiveCamera(60, 1, 0.1, 100);
  cam.position.z = 10; cam.updateMatrixWorld();
  const add = (name: string, x: number, size: number, uniforms: Record<string, number> = { tint: 0 }) => {
    const names = Object.keys(uniforms), material = new ShaderMaterial({ transparent: true, uniforms: Object.fromEntries(names.map((n) => [n, { value: uniforms[n] }])),
      vertexShader: names.map((n) => `uniform float ${n};`).join(' '), fragmentShader: '' });
    const m = new Mesh(new PlaneGeometry(size, size), material); m.name = name; m.position.x = x; m.geometry.computeBoundingSphere(); scene.add(m);
    return m as typeof m & { material: typeof material };
  };
  return { scene, cam, add, set: (m: { material: ShaderMaterial }, u: string, v: number) => { m.material.uniforms[u]!.value = v; } };
}

/** What a render of `s` draws, in three's group order, each with the scissor its own draw sets ("vein[1,2,3,4]"); the kept picture is "quad". */
function drawnBy(s: Object3D): string[] {
  let test = false; const at = new Vector4();
  const state = { setScissorTest: (on: boolean) => { test = on; }, scissor: (v: Vector4) => { at.copy(v); } };
  const groups = [...s.children].sort((a, b) => ((a as { isGroup?: boolean }).isGroup ? a.renderOrder : 0) - ((b as { isGroup?: boolean }).isGroup ? b.renderOrder : 0));
  return groups.flatMap((g) => ((g as { isGroup?: boolean }).isGroup ? g.children : [g])).map((o) => {
    if (((o as Mesh).material as Material).name === 'organs kept') return 'quad';
    (o.onBeforeRender as (...a: unknown[]) => void)({ state });
    return `${o.name}${test ? `[${at.toArray().join()}]` : ''}`;
  });
}

test('the organs are kept and laid back while they read the same; a changed camera or a frame that may not keep draws them (his iPhone ran hot, 22 Dec)', async () => {
  const { OrganStill, KEEP_AFTER } = await import('../src/scene/organ-still.ts');
  const { scene, cam, add, set } = organScene(), log: string[] = [];
  const liver = add('liver', 0, 1, { time: 0, tint: 0 });
  let target: unknown = null;
  const into = new WebGLRenderTarget(200, 200, { samples: 4 });
  const name = () => (target === into ? 'figure' : 'kept');
  const gl = {
    autoClear: true,
    setRenderTarget: (t: unknown) => { target = t; },
    render: (s: Object3D) => { log.push(`${drawnBy(s).join('+')} into ${name()}${into.samples ? ', resolved' : ''}`); },
  };
  const still = new OrganStill();
  target = into;
  const frame = (may: boolean): string[] => {
    log.length = 0; set(liver, 'time', liver.material.uniforms.time!.value + 1); scene.updateMatrixWorld();
    if (may) still.see(scene, cam, 200, 200, [0], [], null);
    still.draw(gl, into, may, cam, () => log.push(`organs${into.samples ? ', resolved' : ''}`));
    assert.equal(into.samples, 4, 'the samples are put back'); assert.equal(target, into, 'and the target');
    return [...log];
  };
  const KEPT = ['organs, resolved', 'quad into kept, resolved', 'quad into figure'];
  assert.equal(KEEP_AFTER, 2);
  assert.deepEqual(frame(false), ['organs'], 'an ordinary frame: drawn as ever, no resolve');
  assert.deepEqual(frame(true), ['organs'], 'nothing seen before');
  assert.deepEqual(frame(true), ['organs'], 'the first still frame: not yet worth keeping');
  assert.deepEqual(frame(true), KEPT, 'kept, and laid as every later frame lays it');
  assert.deepEqual(frame(true), ['quad into figure'], 'laid: no organ pass, though the flow marks step');
  cam.position.x = 1; cam.updateMatrixWorld();
  assert.deepEqual([frame(true), frame(true), frame(true)], [['organs'], ['organs'], KEPT], 'the camera moved: the old picture is not used');
  assert.deepEqual([frame(false), frame(true)], [['organs'], ['organs']], 'nor after a frame that may not keep');
  assert.deepEqual(still.stats, { drawn: 9, laid: 1, parts: 0 });
  // (a picture that stood for three frames paid for its copy, and it is kept again at once)
  for (let i = 0; i < 5; i++) frame(true);
  liver.scale.x = 2;
  assert.deepEqual([frame(true), frame(true)], [['organs'], KEPT], 'kept on the first still frame');
  still.dispose();
});

test('what moves over the organs is left out of the kept picture and drawn on it in every such frame, unless something else is drawn after it', async () => {
  const { OrganStill, organsOverOf } = await import('../src/scene/organ-still.ts');
  const scene = new Scene(), cam = new PerspectiveCamera(), into = new WebGLRenderTarget(8, 8, { samples: 4 });
  const mesh = (name: string, order: number) => { const m = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ transparent: true })); m.name = name; m.renderOrder = order; scene.add(m); return m; };
  mesh('liver', 4); const drops = mesh('drops', 15.85), pool = mesh('pool', 19);
  const log: string[] = [];
  const gl = {
    autoClear: true,
    setRenderTarget: () => {},
    render(s: Scene, c: Camera) {
      if (s !== scene) { log.push(drawnBy(s).join('+')); return; }
      const seen = s.children.filter((o) => o.visible && o.layers.test(c.layers)).map((o) => o.name);
      log.push(`${seen.join('+')}${this.autoClear ? '' : ' over'}`);
    },
  };
  const still = new OrganStill();
  const frame = (may: boolean): string[] => {
    log.length = 0; scene.updateMatrixWorld();
    if (may) still.see(scene, cam, 8, 8, [0], [drops, pool], null);
    const over = may ? organsOverOf(gl, into, cam, scene, [drops, pool]) : null;
    still.draw(gl, into, may && over !== false, cam, () => gl.render(scene, cam), over || null);
    assert.equal(gl.autoClear, true); assert.equal(cam.layers.mask, 1, 'the camera is put back');
    for (const o of [drops, pool]) assert.equal(o.layers.mask, 1, 'and so are the meshes');
    return [...log];
  };
  assert.deepEqual(frame(true), ['liver+drops+pool']); frame(true);
  assert.deepEqual(frame(true), ['liver', 'quad', 'quad', 'drops+pool over'], 'kept without them, then they are drawn on it');
  drops.position.x = 2;
  assert.deepEqual(frame(true), ['quad+drops+pool'], 'they moved: no organ drawn, and one render for all of it');
  pool.visible = false;
  assert.deepEqual(frame(true), ['quad+drops'], 'a pool that is not shown is not drawn');
  const mark = mesh('mark', 20);
  assert.equal(organsOverOf(gl, into, cam, scene, [drops, pool]), false);
  assert.deepEqual(frame(true), ['liver+drops+mark'], 'something lies over them: the pass is drawn whole');
  mark.visible = false; drops.visible = false;
  assert.equal(organsOverOf(gl, into, cam, scene, [drops, pool]), null, 'nothing to draw over');
  still.dispose();
});

test('a thing that changes on the kept organs has only its part drawn again, with what reaches into it; one that stops is taken into the picture (25 Dec)', async () => {
  const { OrganStill, FOLD_AFTER } = await import('../src/scene/organ-still.ts');
  const { scene, cam, add, set } = organScene(), into = new WebGLRenderTarget(200, 200, { samples: 4 }), log: string[] = [];
  const vein = add('vein', -3, 1), liver = add('liver', -2.5, 1), spleen = add('spleen', 4, 1), group = new Group();
  scene.add(group); group.renderOrder = 7; group.add(liver);
  const gl = { autoClear: true, setRenderTarget: () => {}, render: (s: Scene) => { log.push(drawnBy(s).join('+') || 'resolve'); } };
  const still = new OrganStill();
  const frame = (): string[] => {
    log.length = 0; scene.updateMatrixWorld(); still.see(scene, cam, 200, 200, [0], [], null);
    still.draw(gl, into, true, cam, () => log.push('organs'));
    assert.equal(into.samples, 4); assert.equal(gl.autoClear, true);
    return [...log];
  };
  frame(); frame(); frame();
  assert.deepEqual(frame(), ['quad'], 'at rest');
  set(vein, 'tint', 1);
  const drew = frame(), part = drew[0]!.match(/\[(.*?)\]/)?.[1] ?? '';
  assert.deepEqual(drew, [`quad+vein[${part}]+liver[${part}]`], 'one render: the picture, then the vein and what lies over it, in the order their groups give, not the spleen');
  const [x, y, w, h] = part.split(',').map(Number) as [number, number, number, number], px = (at: number): number => 100 + (at / 10) * Math.sqrt(3) * 100;
  assert.ok(x <= px(-3.5) && x + w >= px(-2.5) && y <= px(-0.5) && y + h >= px(0.5), `the whole vein: ${part}`);
  assert.ok(w * h < 200 * 200 * 0.1, `and not much more: ${part}`);
  for (let i = 1; i < FOLD_AFTER; i++) assert.deepEqual(frame(), drew, 'drawn again while it differs from the picture');
  assert.deepEqual(frame().slice(1), ['resolve', 'quad', 'quad'], 'it stopped: taken into the picture');
  assert.deepEqual(frame(), ['quad'], 'which stands');
  set(spleen, 'tint', 1); set(vein, 'tint', 2);
  const two = frame(), parts = new Set([...two[0]!.matchAll(/\[(.*?)\]/g)].map((m) => m[1]));
  assert.equal(two.length, 1); assert.equal(parts.size, 2, 'two apart: two parts, one render still');
  spleen.visible = false;
  assert.deepEqual(frame(), ['organs'], 'a thing gone is no change of paint: drawn whole');
  still.dispose();
});

test('the part of the picture a change can reach: whole when it is most of it or not known, and a thing with flow marks is never cut', async () => {
  const { sightOf, changedIn, partsOf, regionOf } = await import('../src/scene/organ-parts.ts');
  const { scene, cam, add, set } = organScene(), region = { x: 5, y: 6, w: 20, h: 30 };
  const small = add('small', 0, 1), marked = add('marked', 1, 1, { time: 0 }), stomach = add('stomach', -4, 1, { poolLand: 0, tint: 0 }), huge = add('huge', 0, 20), sheet = add('sheet', 0, 1, { uPhase: 0 });
  sheet.frustumCulled = false; marked.visible = false;
  const see = (sheeted: { o: Object3D; region: { x: number; y: number; w: number; h: number }; faint: boolean } | null = null) => { scene.updateMatrixWorld(); return sightOf(cam, 200, 200, [0], scene.children.filter((o) => o.visible), region, sheeted); };
  const was = see(), after = (f: () => void, one: Parameters<typeof see>[0] = null, two = one) => { const a = see(one); f(); const b = see(two), c = changedIn(a, b); return c && partsOf(a, b, c, cam); };
  assert.deepEqual(changedIn(was, see()), []); assert.equal(changedIn(null, was), null);
  assert.deepEqual(after(() => {}), []);
  assert.deepEqual(after(() => set(small, 'tint', 1)), [regionOf(small, cam, 200, 200)]);
  assert.deepEqual(after(() => set(stomach, 'poolLand', 1)), [region], 'the pool changes its own region of the stomach only');
  assert.deepEqual(after(() => set(stomach, 'tint', 1)), [regionOf(stomach, cam, 200, 200)], 'its paint, all of it');
  assert.equal(after(() => set(huge, 'tint', 1)), null, 'most of the picture');
  assert.equal(after(() => set(sheet, 'uPhase', 1)), null, 'where the sheet reaches is not known');
  const low = { x: 40, y: 40, w: 30, h: 20 }, high = { x: 40, y: 50, w: 30, h: 20 };
  assert.deepEqual(after(() => set(sheet, 'uPhase', 2), { o: sheet, region: low, faint: false }, { o: sheet, region: high, faint: false }), [{ x: 40, y: 40, w: 30, h: 30 }], 'a sheet that says so: where it was and where it is');
  assert.deepEqual(after(() => set(sheet, 'uPhase', 3), { o: sheet, region: low, faint: true }), [], 'and nothing to draw while it is too faint for its wave to be seen');
  assert.equal(after(() => { small.position.x = 0.1; }), null, 'a thing that moved'); assert.equal(after(() => { small.geometry.attributes.position!.needsUpdate = true; }), null, 'or was reshaped');
  marked.visible = true;
  assert.deepEqual(after(() => set(marked, 'time', 3)), [], 'the marks step: the picture stands');
  const [joined] = after(() => set(small, 'tint', 2))!, m = regionOf(marked, cam, 200, 200)!;
  assert.ok(joined!.x <= m.x && joined!.x + joined!.w >= m.x + m.w, 'the marked thing it meets is drawn whole with it');
});

test('after the last resolve the samples and their depth are given up, on a multisampled target only', async () => {
  const { dropSamples } = await import('../src/scene/post-aa.ts');
  const { WebGLRenderTarget } = await import('three');
  const said: unknown[][] = [];
  const c = { DRAW_FRAMEBUFFER: 1, COLOR_ATTACHMENT0: 2, DEPTH_STENCIL_ATTACHMENT: 3, invalidateFramebuffer: (t: number, a: number[]) => { said.push([t, a]); } };
  const gl = { getContext: () => c as unknown as WebGL2RenderingContext };
  dropSamples(gl, null); dropSamples(gl, new WebGLRenderTarget(4, 4));
  assert.deepEqual(said, []);
  dropSamples(gl, new WebGLRenderTarget(4, 4, { samples: 4 }));
  assert.deepEqual(said, [[1, [2, 3]]]);
});
