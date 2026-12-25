// One program per blend-capable material. three.js keys a ShaderMaterial's program on `material.transparent` (its `opaque` parameter, a `#define OPAQUE` in the fragment prefix: true only while transparent is false AND
// blending is NormalBlending), whether or not the shader reads it. Our vessel, veil and junction-skin shaders never do, but a vessel that fades at a free end or a skin whose arm lies behind the organs flips the flag at run
// time, and each flip was a second program the page had to compile (a second or more on a Mac, several on a phone), the first time that state was reached, mid-motion.
// The root fix: a marked material always uses CustomBlending, so `opaque` is constantly false and there is one program whatever the flag says. The flag still sorts the draw (opaque list or transparent list), and the blend
// factors carry the two states: One/Zero while opaque (what NoBlending drew), the premultiply-free "normal" factors while blended. Nothing is compiled twice and nothing needs warming. `setBlendState` is the only way
// to flip a marked material at run time.
import { clock } from '../../clock/frame.ts';
import {
  AddEquation, CustomBlending, DataTexture, Float32BufferAttribute, LinearFilter, LinearMipmapLinearFilter,
  Mesh, MeshBasicMaterial, NearestFilter, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, RGBAFormat, Scene,
  SrcAlphaFactor, UnsignedByteType, ZeroFactor, WebGLRenderTarget,
} from 'three';
import type { BufferGeometry, Camera, CompressedTextureMipmap, Material, Object3D, ShaderMaterial, Texture } from 'three';
import type { MipLevel } from '../lobule/mip-chain.ts';
import { organMapMaterial, organMapTargets } from '../organ-veil/organ-map.ts';
import { targetTexture } from './target-texture.ts';
import { ORGAN_VEIL } from '../organ-veil/config.ts';
import { GLOW_LAYER, ORGAN_BACK_LAYER, ORGAN_GLOW_LAYER, ORGAN_MAP_LAYER } from '../compositor.ts';

/** Puts a material in one blend state: `transparent` (draw order) and the factors that go with it. The program does not change. */
export function setBlendState<T extends Material>(m: T, on: boolean): T {
  if (m.transparent !== on) m.transparent = on;
  const src = on ? SrcAlphaFactor : OneFactor, dst = on ? OneMinusSrcAlphaFactor : ZeroFactor, dstA = on ? OneMinusSrcAlphaFactor : ZeroFactor;
  if (m.blendSrc !== src) m.blendSrc = src;
  if (m.blendDst !== dst) m.blendDst = dst;
  if (m.blendDstAlpha !== dstA) m.blendDstAlpha = dstA;
  return m;
}

/** Marks a material whose `transparent` flag changes while the page runs: it blends through CustomBlending (one program for both states, see above) and is flipped with `setBlendState`. */
export function markBlends<T extends Material>(m: T): T {
  m.userData.blends = true;
  m.blending = CustomBlending; m.blendEquation = AddEquation; m.blendEquationAlpha = null;
  m.blendSrcAlpha = OneFactor;
  return setBlendState(m, m.transparent);
}

/** The part of three's WebGLRenderer the warm-up uses (so a test can hand it a stand-in). */
export interface WarmRenderer {
  compileAsync(scene: Object3D, camera: Camera, target?: Object3D): Promise<unknown>;
  /** three's synchronous compile of `scene`'s materials, with the lights of `targetScene`: the warm-up uses it one material at a time (below); a stand-in without it is
   *  compiled in one go by `compileAsync`. */
  compile?(scene: Object3D, camera: Camera, targetScene?: Object3D | null): void;
  setRenderTarget?(target: unknown): void;
  getRenderTarget?(): unknown;
  /** three's per-object records: a material's programs are read here to finish them (primeFirstUse). A stand-in without it skips that step. */
  properties?: { get(o: object): unknown };
}

/** A slice of the warm-up never runs longer than this before the page gets a turn (timers, the cover's note and its buttons, a tap) on a machine where each program takes a while to link. */
export const WARM_SLICE_MS = 40;

/** The meshes, points, lines and sprites of a scene, one for each material (a program is keyed on the material; whatever an object adds to its key is built by the closing `compileAsync`). */
function materialOwners(scene: Object3D): Object3D[] {
  const seen = new Set<Material>(), out: Object3D[] = [];
  scene.traverse((o) => {
    const m = (o as Mesh).material as Material | Material[] | undefined;
    if (!m) return;
    const list = Array.isArray(m) ? m : [m];
    if (list.some((x) => !seen.has(x))) { out.push(o); for (const x of list) seen.add(x); }
  });
  return out;
}

/** The page gets a turn: a macrotask later. A hidden tab does not wait (its timers are throttled to a second each: the compile there goes straight through). */
const pageTurn = (): Promise<void> => (typeof document !== 'undefined' && document.hidden ? Promise.resolve() : new Promise<void>((done) => { clock.afterReal(done, 0, 'warm-slice'); }));

/** Builds every program of the scene once, in SLICES (independent review F12 and the old computer stuck at 96%): without KHR_parallel_shader_compile (software renderers, old
 *  drivers) every link blocks the page, and the
 *   scene's few hundred programs were one block of seconds, or minutes on a weak machine, in which no timer, no note and no button on the cover could run. Each material is
  *  compiled by its own `compile` call, and after
 *   WARM_SLICE_MS of that the page gets a turn and `beat` says the warm-up is getting somewhere (the cover's wait counts it as progress). `compileAsync` then closes it:
  *  every program is cached by then, so it only waits for
 *  the browser's parallel links and builds what a material alone did not key (an instanced or skinned object). A renderer with no `compile` (a test's stand-in) is compiled in one go, as before. */
/** `target`: the render target the figure is drawn into (the post pass's, PostAA.target), or null when it is drawn straight to the canvas. three keys every program on the OUTPUT COLOUR SPACE
 *  (WebGLPrograms.getParameters: the canvas's, sRGB, with no target; the working space, linear, into a render target), and `compile` reads the target at the moment it is called. Warmed with no target
 *  while every frame draws into one, each program built here was a different program from the one the frame asked for: the whole warm-up was wasted, and the first show of every view (the lobule's 14, the
 *  sinusoid's 8, a collateral's 5 ...) linked its programs inside the frame, seconds each on a phone (iPhone audit, 21 Nov: single frames of 1.6 to 3.6 s). The target is bound only for the synchronous
 *  part of the compile call, then put back before any frame can see it. */
/**
 * Every drawable in `root` whose geometry has no position attribute yet (an empty `new BufferGeometry()` a part fills when it is first shown: the belly's flank line, the probes' beams, the Lobule's
 * mark, the Circuit's resistor ribbons) gets an empty one, so the program the warm-up compiles for it is the one its filled geometry draws with. three keys a program on whether the geometry has a
 * position attribute (hasPositionAttribute): before (3 Dec, iPhone ?perf in a talk), the empty one compiled a program nothing drew with, and the real one linked at its first draw, after the splash
 * ("late programs ... body · 1 new: program", its key differing by the position bit). An empty attribute draws nothing, as no attribute did. Returns how many were given one.
 */
export function primeForCompile(root: Object3D): number {
  let n = 0;
  root.traverse((o) => {
    const g = (o as Mesh).geometry as BufferGeometry | undefined;
    if (!(o as Mesh).material || !g?.isBufferGeometry || g.getAttribute('position')) return;
    g.setAttribute('position', new Float32BufferAttribute(new Float32Array(0), 3)); n++;
  });
  return n;
}

export async function warmPrograms(gl: WarmRenderer, scene: Object3D, camera: Camera, target: unknown = null, beat?: () => void): Promise<number> {
  primeForCompile(scene);
  const bound = <T,>(fn: () => T): T => {
    const prev = target && gl.getRenderTarget ? gl.getRenderTarget() : null;
    if (target && gl.setRenderTarget) gl.setRenderTarget(target);
    try { return fn(); } finally { if (target && gl.setRenderTarget) gl.setRenderTarget(prev); }
  };
  if (gl.compile) {
    let from = clock.now();
    for (const o of materialOwners(scene)) {
      try { bound(() => gl.compile!(o, camera, scene)); } catch { /* (the closing compileAsync builds it, or says why it cannot) */ }
      if (clock.now() - from > WARM_SLICE_MS) { await pageTurn(); beat?.(); from = clock.now(); }
    }
  }
  const closing = bound(() => gl.compileAsync(scene, camera));
  await linking(drawnPrograms(gl, scene, true), beat, closing);
  await primeFirstUse(drawnPrograms(gl, scene), beat);
  return 1;
}

// ---- a program's first use -------------------------------------------------------------------------------------------------------------------------------------------------------------
// `compile` and `compileAsync` LINK a program but do not finish it: three reads its link status, its logs and the place of every uniform and attribute (WebGLProgram onFirstUse: getProgramParameter,
// getActiveUniform and getUniformLocation for each uniform, getActiveAttrib and getAttribLocation for each attribute) at the first DRAW that uses it. Each of those is a call that waits for the
// GPU's answer; under WebKit each crosses to the GPU's process and back, and the first waits for the link itself. iPhone ?perf at e6d2d56e: the first frame under the splash took 1723 ms of
// render, "waited on cpu", with every program already compiled; headless, that frame made 2336 such calls for its 23 programs (936 uniforms) and the warm-up none. The warm-up now finishes the
// programs the first frame draws, a slice at a time under the splash (the cover's wait counts each slice), and the rest are finished after it, one a slice in the quiet background (ProgramPrimer,
// Stage.tsx), so no view's first frame waits for them either. Nothing drawn changes: these are the same calls, made earlier.

/** The part of three's WebGLProgram the first use is read through (each call is cached by three after the first). */
export interface ProgramUse { getUniforms(): unknown; getAttributes(): unknown }
const isProgram = (p: unknown): p is ProgramUse =>
  !!p && typeof (p as ProgramUse).getUniforms === 'function' && typeof (p as ProgramUse).getAttributes === 'function';
/** The programs three holds for one material (one per key it was compiled with). */
function programsOfMaterial(gl: Pick<WarmRenderer, 'properties'>, m: Material, out: Set<ProgramUse>): void {
  const rec = gl.properties?.get(m) as { programs?: Map<unknown, unknown>; currentProgram?: unknown } | undefined;
  if (!rec) return;
  if (isProgram(rec.currentProgram)) out.add(rec.currentProgram);
  for (const p of rec.programs?.values() ?? []) if (isProgram(p)) out.add(p);
}
/** The programs of everything shown under `root` (each object and every parent visible): what its first frame draws with; `all`: the hidden ones too. */
export function drawnPrograms(gl: Pick<WarmRenderer, 'properties'>, root: Object3D, all = false): ProgramUse[] {
  const out = new Set<ProgramUse>();
  if (!gl.properties) return [];
  const walk = (o: Object3D): void => {
    if (!o.visible && !all) return;
    const m = (o as Mesh).material as Material | Material[] | undefined;
    if (m) for (const x of Array.isArray(m) ? m : [m]) programsOfMaterial(gl, x, out);
    for (const c of o.children) walk(c);
  };
  walk(root);
  return [...out];
}
/** Waits for the links of `list` (and of `also`), saying `beat` each time more are in: a slow driver still linking is not a stalled start,
 *  and the first frame drawn before its links freezes the cover (iPhone, 23 Dec: the 5 s stall guard fired, then 6.5 s in one frame). */
export async function linking(list: readonly ProgramUse[], beat?: () => void, also?: Promise<unknown>): Promise<void> {
  const ready = (): number => list.filter((p) => { const q = p as { isReady?: () => boolean }; return !q.isReady || q.isReady(); }).length;
  let over = !also, seen = 0;
  const end = (): void => { over = true; };
  void also?.then(end, end);
  for (;;) {
    const n = ready();
    if (n > seen) { seen = n; beat?.(); }
    if (over && n >= list.length) break;
    await new Promise<void>((done) => { clock.afterReal(done, 30, 'warm-link'); });
  }
  await also;
}
/** Finishes each program (three's first-use reads), WARM_SLICE_MS at a time, the page getting a turn and `beat` said between slices. */
export async function primeFirstUse(list: readonly ProgramUse[], beat?: () => void): Promise<number> {
  let from = clock.now(), n = 0;
  for (const p of list) {
    try { p.getUniforms(); p.getAttributes(); n++; } catch { /* (a program the driver refused: its own first draw says why, as before) */ }
    if (clock.now() - from > WARM_SLICE_MS) { await pageTurn(); beat?.(); from = clock.now(); }
  }
  return n;
}
/** The programs not yet finished, finished one a step in the background after the first picture (the renderer's own list, so a program built later is taken too). */
export class ProgramPrimer {
  private readonly done = new WeakSet<object>();
  private readonly list: () => readonly unknown[] | null | undefined;
  /** `list`: the renderer's programs (three's `info.programs`). */
  constructor(list: () => readonly unknown[] | null | undefined) { this.list = list; }
  /** Finishes one program; true while more are left. */
  step(): boolean {
    const all = this.list() ?? [];
    let i = 0;
    for (; i < all.length; i++) { const p = all[i]; if (isProgram(p) && !this.done.has(p)) break; }
    if (i >= all.length) return false;
    const p = all[i] as ProgramUse;
    this.done.add(p);
    try { p.getUniforms(); p.getAttributes(); } catch { /* (left to its own first draw) */ }
    for (let k = i + 1; k < all.length; k++) { const q = all[k]; if (isProgram(q) && !this.done.has(q)) return true; }
    return false;
  }
}

// ---- the passes' programs ------------------------------------------------------------------------------------------------------------------------------------------------------------
// The depth-of-field quads, the glow's blur and lay, the anti-aliasing quad and the uploader's plain material are drawn outside the scene graph (their own one-quad scenes), so `compile(scene)` never saw them and each
// linked its program at its first use: three DoF programs in the first dive (140 to 200 ms on a Mac, the audit's first Lobule frame), two glow programs at the first highlight pick. Their owners hand their
// materials over (`materials`); one hidden quad scene per colour space is compiled with the rest, under the splash (Stage.tsx). A pass added later fails tests/program-warm.test.ts until it is listed.

/** The plain material the geometry uploader draws every hidden geometry with: one, made once, so the warm-up can compile its program (it lived in the uploader's private scene, which no warm-up saw). */
export const uploaderMaterial = new MeshBasicMaterial();

/** A hidden scene with one full-screen quad per material: what `compile` needs to build a pass's program. */
export function passWarmScene(materials: readonly Material[]): Scene {
  const scene = new Scene(), geometry = new PlaneGeometry(2, 2);
  scene.name = 'pass-warm';
  for (const m of materials) { const q = new Mesh(geometry, m); q.name = `pass/${m.name || m.type}`; q.frustumCulled = false; scene.add(q); }
  return scene;
}

/** Every material a pass draws, by the colour space it is drawn into: `target` (a render target: the DoF's three, the glow's two and the uploader's) and `canvas` (the anti-aliasing pass's two programs (the copy and FXAA), drawn to the canvas). The one list Stage.tsx compiles. */
type HasMaterials = { materials: readonly Material[] };
export function passMaterials(post: HasMaterials & { dof: HasMaterials }, glow: HasMaterials, still: HasMaterials): { target: Material[]; canvas: Material[] } {
  return { target: [...post.dof.materials, ...glow.materials, ...still.materials, uploaderMaterial, organMapMaterial], canvas: [...post.materials] };
}

// ---- the geometries' first upload ---------------------------------------------------------------------------------------------------------------------------------------------------
// `compile` builds PROGRAMS for every material, visible or not, but a geometry's buffers (positions, normals, the shape's dH/dD columns, indices: about 800 000 triangles for the sinusoid, the Circuit's tubes and skins)
// are sent to the GPU by the first draw that includes them. The micro views and the Circuit are hidden until chosen, so that first draw was the first frame of the view: 180 to 390 ms on an iPhone (audit 21 Nov:
// 'render: pass 1' and 'vessel layer' laps, the entries' stalls). `GeometryUploader` draws each hidden geometry once, one per call, with a plain material into a 1 x 1 target, in the idle slices after the build:
// three keys the upload on the geometry itself, so the view's own first frame finds every buffer on the card.

/** The part of the renderer the upload uses (so a test can hand it a stand-in). */
export interface UploadRenderer {
  render(scene: Object3D, camera: Camera): void;
  getRenderTarget(): unknown;
  setRenderTarget(target: unknown): void;
}

/** The geometries of `root` that no frame has drawn: a mesh under a hidden object (visible false somewhere up its chain), each once. */
export function hiddenGeometries(root: Object3D, seen: WeakSet<BufferGeometry> = new WeakSet()): BufferGeometry[] {
  const out: BufferGeometry[] = [];
  const walk = (o: Object3D, shown: boolean): void => {
    const here = shown && o.visible;
    const m = o as Mesh;
    if (m.isMesh && !here && m.geometry && !seen.has(m.geometry)) { seen.add(m.geometry); out.push(m.geometry); }
    for (const c of o.children) walk(c, here);
  };
  walk(root, true);
  return out;
}

/** Every geometry under `root` that is not in `seen` yet, drawn or not (a scene made but never drawn: the split orbit's twin). */
export function allGeometries(root: Object3D, seen: WeakSet<BufferGeometry> = new WeakSet()): BufferGeometry[] {
  const out: BufferGeometry[] = [];
  root.traverse((o) => { const m = o as Mesh; if (m.isMesh && m.geometry && !seen.has(m.geometry)) { seen.add(m.geometry); out.push(m.geometry); } });
  return out;
}

export class GeometryUploader {
  private queue: BufferGeometry[] = [];
  private readonly done = new WeakSet<BufferGeometry>();
  private readonly scene = new Scene();
  private readonly mesh = new Mesh(undefined, uploaderMaterial);
  private readonly gl: UploadRenderer;
  private readonly camera: Camera;
  private readonly target: unknown;
  constructor(gl: UploadRenderer, camera: Camera, target: unknown) {
    this.gl = gl; this.camera = camera; this.target = target;
    this.mesh.frustumCulled = false;
    this.scene.add(this.mesh);
  }
  /** Adds the not-yet-drawn geometries under `root` to the queue. */
  add(root: Object3D, every = false): void { this.queue.push(...(every ? allGeometries(root, this.done) : hiddenGeometries(root, this.done))); }
  get pending(): number { return this.queue.length; }
  /** The geometry the last step sent, in words for ?perf's slow background steps ("26 ms" named no geometry). */
  what = '';
  /** Uploads one geometry; true while more are queued. */
  step(): boolean {
    const g = this.queue.shift();
    if (!g) return false;
    this.what = `${g.name || g.type}, ${g.getAttribute('position')?.count ?? 0} vertices, ${Object.keys(g.attributes).length} attributes`;
    this.mesh.geometry = g;
    const prev = this.gl.getRenderTarget();
    // (the buffers go to the card in the render call's own update pass, whatever is drawn. With the draw range empty
    //  not one triangle is processed: a hidden geometry of millions of vertices costs its upload and no vertex work.
    //  Drawn whole, 324 geometries (66 MB) went through the vertex stage back to back in the idle slices,
    //  and the next real frame waited behind that queue: the stall a few seconds after launch)
    const range = g.drawRange.count;
    g.drawRange.count = 0;
    this.gl.setRenderTarget(this.target);
    try { this.gl.render(this.scene, this.camera); } finally { this.gl.setRenderTarget(prev); g.drawRange.count = range; }
    return this.queue.length > 0;
  }
  dispose(): void { this.queue = []; }   // (the material is shared with the warm-up and stays)
}

// ---- the drawing pipelines' first build ------------------------------------------------------------------------------------------------------------------------------------------------
// A program is compiled under the splash and a geometry's buffers are sent in the idle slices (above), but a GPU that builds a whole pipeline for each program AND its draw state (Metal,
// under the iPhone's WebGL: the blending, the depth and stencil tests, the vertex layout, the target's format and samples) builds it at the first DRAW of that combination. iPhone ?perf
// at 5db72842: the Doppler probe, the EUS and the endoscope coming in drew 13 meshes no frame had drawn (cel ink and toon, transparent), and the vessel pass took 154 ms with no program
// linked (late programs 0), no geometry made (node: the 13 were in the scene, hidden, their buffers already sent) and no picture sent. `PipelineWarmer` draws each hidden mesh's
// combination once, with its own material and three of its vertices, into a 1 x 1 target made like the figure's (samples, depth, stencil), one per idle slice: the pipeline is built
// there, and the mesh's first real frame finds it. Nothing is drawn on screen; the 1 x 1 target is thrown away.

/** The warmers for the organ map's two target kinds (half size, no samples, a depth texture; a byte target with a plain white material): the figure's own warm draws are into the post target's kind,
 *  so the first map of a view (iPhone ?perf at 02f5defe frame #2526: 2 targets and 24 first draws, 73 ms) built these pipelines in its own frame. None when the veil is off. */
export function organMapWarmers(gl: UploadRenderer, camera: Camera, roots: readonly Object3D[]): PipelineWarmer[] {
  if (!ORGAN_VEIL.on) return [];
  const t = organMapTargets(1, 1);
  const out = [new PipelineWarmer(gl, camera, t.map, ORGAN_MAP_LAYER, { every: true }), new PipelineWarmer(gl, camera, t.back, ORGAN_BACK_LAYER, { every: true, material: organMapMaterial })];
  for (const w of out) for (const r of roots) w.add(r);
  return out;
}
const sources = new Map<string, string>();
/** A shader material's two sources as one short key: the organs' toon materials share a name and defines and each is its own program (three keys programs on the source text). */
function sourceKey(vs?: string, fs?: string): string {
  if (!vs && !fs) return '';
  const text = (vs ?? '') + '\u0000' + (fs ?? '');
  let k = sources.get(text);
  if (k === undefined) {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    k = `${text.length}:${(h >>> 0).toString(36)}`; sources.set(text, k);
  }
  return k;
}
/** What a mesh's draw pipeline is keyed on, as far as three shows it: the program (material kind, name, defines), the draw state and the vertex layout. */
export function pipelineKey(m: Mesh, material: Material = m.material as Material): string {
  const x = material as Material & { defines?: Record<string, unknown>; vertexColors?: boolean; vertexShader?: string; fragmentShader?: string }, g = m.geometry;
  const attrs = Object.keys(g.attributes).sort().map((k) => `${k}${(g.attributes[k] as { itemSize: number }).itemSize}`).join(',');
  return [x.type, x.name, sourceKey(x.vertexShader, x.fragmentShader), JSON.stringify(x.defines ?? {}),
    x.vertexColors, x.blending, x.blendSrc, x.blendDst, x.blendEquation, x.transparent, x.premultipliedAlpha,
    x.depthTest, x.depthWrite, x.depthFunc, x.colorWrite, x.stencilWrite, x.stencilFunc, x.stencilZPass, x.stencilFail, x.stencilZFail, x.stencilWriteMask, x.side,
    attrs, g.index ? 'indexed' : 'arrays'].join('|');
}
// (a mesh on a mask pass's layer alone is never drawn into the figure's target: a pipeline built for it there is a freeze for nothing, iPhone ?perf at f34ae760)
const MASK_ONLY = (1 << GLOW_LAYER) | (1 << ORGAN_GLOW_LAYER);
const inPass = (m: Mesh, layer: number | null): boolean => layer !== null ? m.layers.isEnabled(layer) : (m.layers.mask & MASK_ONLY) === 0 || (m.layers.mask & ~MASK_ONLY) !== 0;
/** The meshes of `root` no frame has drawn (under a hidden object), one per pipeline key not seen yet; instanced, skinned and morphing meshes are left out (a stand-in would key another program). */
export function hiddenPipelines(root: Object3D, seen: Set<string> = new Set(), layer: number | null = null, via: { every?: boolean; material?: Material } = {}): Mesh[] {
  const out: Mesh[] = [];
  const walk = (o: Object3D, shown: boolean): void => {
    const here = shown && o.visible, m = o as Mesh & { isInstancedMesh?: boolean; isSkinnedMesh?: boolean };
    if (m.isMesh && (!here || via.every)
      && inPass(m, layer) && m.geometry?.getAttribute('position') && !Array.isArray(m.material) && m.material && !m.isInstancedMesh && !m.isSkinnedMesh
      && !Object.keys(m.geometry.morphAttributes ?? {}).length) {
      const k = pipelineKey(m, via.material);
      if (!seen.has(k)) { seen.add(k); out.push(m); }
    }
    for (const c of o.children) walk(c, here);
  };
  walk(root, true);
  return out;
}
export class PipelineWarmer {
  private queue: Mesh[] = [];
  private readonly seen = new Set<string>();
  private readonly scene = new Scene();
  private readonly proxy = new Mesh();
  private readonly gl: UploadRenderer;
  private readonly camera: Camera;
  private readonly target: unknown;
  /** `layer`: only the meshes on this camera layer (a glow mask pass's own meshes, drawn into a target of the mask's kind); null: every hidden mesh. */
  private readonly layer: number | null;
  /** `via.every`: the shown meshes too (a target of a kind no frame has drawn them into); `via.material`: every mesh drawn with this one material, as a pass that overrides it does. */
  private readonly via: { every?: boolean; material?: Material };
  constructor(gl: UploadRenderer, camera: Camera, target: unknown, layer: number | null = null, via: { every?: boolean; material?: Material } = {}) {
    this.gl = gl; this.camera = camera; this.target = target; this.layer = layer; this.via = via;
    this.proxy.frustumCulled = false; this.proxy.layers.enableAll();
    this.scene.add(this.proxy);
  }
  add(root: Object3D): void { this.queue.push(...hiddenPipelines(root, this.seen, this.layer, this.via)); }
  get pending(): number { return this.queue.length; }
  /** What the last step drew, in words for ?perf's slow background steps ("ShaderMaterial vessel toon, PV_TRUNK, 4 attributes"): a step of 145 ms at 2bf4d9eb said only the slot. */
  what = '';
  /** Draws one combination; true while more are queued. */
  step(): boolean {
    const m = this.queue.shift();
    if (!m) return false;
    const x = m.material as Material;
    this.what = `${x.type}${x.name ? ' ' + x.name : ''}${m.name ? ', ' + m.name : ''}, ${Object.keys(m.geometry.attributes).length} attributes`;
    const g = m.geometry, p = this.proxy, range = g.drawRange.count, start = g.drawRange.start;
    p.geometry = g; p.material = this.via.material ?? m.material; p.renderOrder = m.renderOrder;
    // (three vertices: a draw the driver must build the pipeline for, and no vertex work to speak of)
    g.drawRange.start = 0; g.drawRange.count = 3;
    const prev = this.gl.getRenderTarget();
    this.gl.setRenderTarget(this.target);
    try { this.gl.render(this.scene, this.camera); } finally { this.gl.setRenderTarget(prev); g.drawRange.start = start; g.drawRange.count = range; }
    return this.queue.length > 0;
  }
  /** Lets go of the queue and the 1 x 1 target (the meshes' own geometries and materials stay theirs). */
  dispose(): void {
    this.queue = []; this.scene.remove(this.proxy);
    const t = this.target as { dispose?: () => void; depthTexture?: { dispose(): void } | null } | null;
    t?.depthTexture?.dispose(); t?.dispose?.();
  }
}

// (a view's first dive sent its buffers and pictures and built its pipelines in the dive's own frames: Mohammad, 22 Dec, "the screen goes black until it loads")
/** Every mesh, line and point set under `root`, shown or not, drawn once as it is (instanced too) into a 1 x 1 target of the figure's kind, one a step: on the chip before a frame asks. */
export class DrawAhead {
  private readonly queue: Mesh[] = [];
  private readonly gl: UploadRenderer;
  private readonly camera: Camera;
  private readonly target: { dispose?: () => void } | null;
  /** What the last step drew, for ?perf's slow background steps. */
  what = '';
  private readonly chip: FenceGl | undefined;
  private fence: WebGLSync | null = null;
  private since = 0;
  /** The last step only found the chip still busy with the draw before. */
  waiting = false;
  constructor(gl: UploadRenderer, camera: Camera, target: { dispose?: () => void } | null, root: Object3D, chip?: FenceGl) {
    this.gl = gl; this.camera = camera; this.target = target; this.chip = chip;
    root.traverse((o) => {
      const m = o as Mesh & { isLine?: boolean; isPoints?: boolean };
      if ((m.isMesh || m.isLine || m.isPoints) && (m.geometry?.getAttribute('position')?.count ?? 0) > 0) this.queue.push(m);
    });
  }
  /** Draws one; false when all are drawn. */
  step(): boolean {
    if (this.fence) {
      // (one unfinished draw at a time, as oneOnTheChip; a lost context is let go by the clock)
      this.waiting = this.chip!.getSyncParameter(this.fence, this.chip!.SYNC_STATUS) !== this.chip!.SIGNALED && clock.now() - this.since < 1000;
      if (this.waiting) return true;
      this.chip!.deleteSync(this.fence); this.fence = null;
    }
    const m = this.queue.shift() as (Mesh & { isInstancedMesh?: boolean; count?: number }) | undefined;
    if (m) {
      this.what = `${(m.material as Material).name || m.name || (m.material as Material).type}`;
      const layers = this.camera.layers.mask, prev = this.gl.getRenderTarget();
      // (a view of the mesh, shown, never culled and alone, so the mesh is not touched; an instanced one with nothing in it yet is given one, or it builds nothing)
      const shown = Object.create(m, { visible: { value: true }, frustumCulled: { value: false }, children: { value: [] },
        ...(m.isInstancedMesh && !m.count ? { count: { value: 1 } } : {}) }) as Scene;
      this.camera.layers.enableAll();
      this.gl.setRenderTarget(this.target);
      try { this.gl.render(shown, this.camera); }
      catch { /* a draw the driver refuses is left to its own first frame */ }
      finally { this.gl.setRenderTarget(prev); this.camera.layers.mask = layers; }
    }
    if (this.queue.length) {
      if (m && this.chip?.fenceSync) { this.fence = this.chip.fenceSync(this.chip.SYNC_GPU_COMMANDS_COMPLETE, 0); this.chip.flush(); this.since = clock.now(); }
      return true;
    }
    this.target?.dispose?.();
    return false;
  }
}
/** `DrawAhead` for the figure's own target kind (`post`: the post pass's target now, null where the figure draws straight to the canvas). */
export const drawAheadFor = (gl: UploadRenderer, camera: Camera, post: { samples: number } | null, chip?: FenceGl) => (root: Object3D): DrawAhead =>
  new DrawAhead(gl, camera, new WebGLRenderTarget(1, 1, { depthBuffer: true, stencilBuffer: true, generateMipmaps: false, samples: post?.samples ?? 0 }), root, chip);

/** The part of a WebGL2 context the chip pacing reads. */
export type FenceGl = Pick<WebGL2RenderingContext, 'fenceSync' | 'getSyncParameter' | 'deleteSync' | 'flush' | 'SYNC_GPU_COMMANDS_COMPLETE' | 'SYNC_STATUS' | 'SIGNALED'>;

/** A chip job held to one unfinished draw: a step is 1 ms on the page but the chip's pipeline build is not, and queued builds held the page together (iPhone ?perf, 21 Dec). */
export function oneOnTheChip(gl: FenceGl | undefined, step: () => boolean, patience = 300): () => boolean {
  let fence: WebGLSync | null = null, waited = 0;
  return () => {
    if (fence) {
      // (a fence that never signals, a lost context, is let go after `patience` asks)
      if (gl!.getSyncParameter(fence, gl!.SYNC_STATUS) !== gl!.SIGNALED && ++waited < patience) return false;
      gl!.deleteSync(fence); fence = null;
    }
    const done = step();
    if (!done && gl?.fenceSync) { fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); waited = 0; }
    return done;
  };
}

// ---- the textures' first upload ----------------------------------------------------------------------------------------------------------------------------------------------------
// A texture is sent to the GPU by the first draw that samples it, as a geometry is. The Lobule's plate pictures are 2048 px with mipmaps, and its strands 4096 x 2048:
// their first draw was the Lobule's first frame (iPhone ?perf in a talk, 3 Dec: 153 ms "most in render", with no late program). `TextureUploader` sends each texture
// of a hidden view to the GPU on its own, one per idle slice (Stage.tsx, after the geometries), so the view's first frame finds every picture on the card.
// A texture the view swaps in later (a new stain, a new look) is uploaded by its own first draw, as before.

/** The part of the renderer the texture upload uses. With the renderer's state, its properties and a WebGL2 context, a large picture goes in bands (below); without them, whole. */
export interface TextureRenderer {
  initTexture(t: Texture): void;
  properties?: { get(o: object): unknown };
  state?: { bindTexture(type: number, tex: unknown, slot?: number): void; texSubImage2D(...a: unknown[]): void; pixelStorei?(name: number, value: number | boolean): void };
  getContext?(): {
    TEXTURE_2D: number; RGBA: number; UNSIGNED_BYTE: number; generateMipmap(t: number): void; texSubImage2D?: unknown; texStorage2D?: unknown;
    UNPACK_FLIP_Y_WEBGL?: number; UNPACK_PREMULTIPLY_ALPHA_WEBGL?: number; UNPACK_ALIGNMENT?: number;
  };
}
/** The materials under `root`, each once (a material shared by many meshes is read once). */
export function materialsUnder(root: Object3D, seen: Set<Material> = new Set()): Material[] {
  const out: Material[] = [];
  root.traverse((o) => {
    const m = (o as Mesh).material as Material | Material[] | undefined;
    if (!m) return;
    for (const x of Array.isArray(m) ? m : [m]) if (!seen.has(x)) { seen.add(x); out.push(x); }
  });
  return out;
}
/** The textures one material samples (uniform values, three's own map slots), each once over `seen`, the ones with nothing to send left out. */
export function texturesOf(x: Material, seen: WeakSet<Texture>, out: Texture[] = []): Texture[] {
  const take = (v: unknown): void => {
    // (an array of pictures is looked into; an array of numbers or vectors, some thousands long, is not)
    if (Array.isArray(v)) { if ((v[0] as Texture | undefined)?.isTexture) for (const t of v) take(t); return; }
    const t = v as Texture | null;
    // (a target's texture is made by its target's first draw, never sent: target-texture.ts)
    if (!t?.isTexture || seen.has(t) || t.image == null || targetTexture(t)) return;
    seen.add(t); out.push(t);
  };
  const u = (x as ShaderMaterial).uniforms;
  if (u) for (const k of Object.keys(u)) take(u[k]!.value);
  const slots = x as Material & Partial<Record<'map' | 'alphaMap' | 'normalMap' | 'gradientMap' | 'matcap', unknown>>;
  for (const k of ['map', 'alphaMap', 'normalMap', 'gradientMap', 'matcap'] as const) take(slots[k]);
  return out;
}
/** Every texture the materials under `root` sample, each once. */
export function texturesUnder(root: Object3D, seen: WeakSet<Texture> = new WeakSet()): Texture[] {
  const out: Texture[] = [];
  for (const m of materialsUnder(root)) texturesOf(m, seen, out);
  return out;
}

// A large picture in bands (iPhone ?perf, 3 Dec: one step of the slot took 83 ms, a 4096 x 2048 or 2048 px picture sent in one call). The GPU's room for it is made first, empty
// (three's own allocation with the source not ready: texStorage2D and nothing sent), then a band of rows a step, level by level, each band at most `bandTexels`.
// Only a picture held as BYTES goes in bands (a DataTexture: the Lobule's plates, strands and times, as the plate worker makes them, mip-chain.ts PicturePixels): a band is a row range of
// its array, sent as it is. A bitmap is never cut on the page (iPhone ?perf at 00e43f8b, 5 Dec: 170 to 250 ms frames at the start of every stain's upload: WebKit makes each
// createImageBitmap crop a copy of the whole picture on the page's thread, and the strands were cut into 16); a bitmap, a canvas or an image goes whole, in one step, as three sends it.
// A draw that needs the picture before the last band (the view shown early) uploads it whole as before: the texture is left marked for update until the last band is in.
/** The most texels one slice sends: 1024 x 1024 (4 MB). */
export const BAND_TEXELS = 1 << 20;

/** three's record of a texture and of its source (WebGLTextures.js): the GL texture, and the version last sent. */
interface Props { __webglTexture?: unknown; __version?: number }
/** One level of a picture held as bytes (a DataTexture's image, or one of its mipmaps). */
interface Level { width: number; height: number; data: ArrayBufferView | null }
/** One band: rows y to y + h of a level. */
interface Piece { level: number; y: number; h: number }
interface Banded {
  t: Texture; levels: Level[]; level: number; y: number; sent: number; tex: unknown; src: number; ver: number; onUpdate: Texture['onUpdate'];
}

/** The levels a byte picture sends: its own mipmaps when it has them (level 0 first), else its image alone. Null for a picture not held as bytes, or one with a level that has no bytes. */
export function byteLevels(t: Texture): Level[] | null {
  if (!(t as { isDataTexture?: boolean }).isDataTexture) return null;
  const ls = (t.mipmaps.length ? t.mipmaps : [t.image]) as (Level | null)[];
  if (!ls.length || ls.some((l) => !l || !l.data || !ArrayBuffer.isView(l.data) || !(l.width > 0) || !(l.height > 0))) return null;
  return ls as Level[];
}

/**
 * How many materials one step of the texture job reads for pictures. The scene has about 850 (a vessel's toon is its own, with 150 uniforms): read all at once,
 * in the step the micro views were primed in, they were 6 to 8 ms in node (iPhone ?perf, 3 Dec: a 27 ms "lobule plate" step).
 */
export const MATERIALS_A_STEP = 64;

/** The pictures some uploader is sending in bands now: another (the idle slot's, a view's own) leaves them to it, so no picture's room is made twice. */
const banding = new WeakSet<Texture>();

export class TextureUploader {
  private queue: Texture[] = [];
  private readonly done = new WeakSet<Texture>();
  private mats: Material[] = [];
  private readonly matsSeen = new Set<Material>();
  private readonly gl: TextureRenderer;
  private band: Banded | null = null;
  private readonly bandTexels: number;
  /** `bandTexels`: the most texels a step sends of a large picture (BAND_TEXELS in the idle slot; a frame's share is smaller, AHEAD_BAND_TEXELS). */
  constructor(gl: TextureRenderer, bandTexels = BAND_TEXELS) { this.gl = gl; this.bandTexels = bandTexels; }
  /** Adds the textures under `root` not yet queued: their materials are read by the job's first steps, MATERIALS_A_STEP a step. */
  add(root: Object3D): void { this.mats.push(...materialsUnder(root, this.matsSeen)); }
  /** Adds one texture (a picture made for a view on screen: sendAhead). */
  addTexture(t: Texture): void { if (!this.done.has(t) && t.image != null) { this.done.add(t); this.queue.push(t); } }
  get pending(): number { return this.mats.length + this.queue.length + (this.band ? 1 : 0); }
  /** What the last step did, in words (the slot names its slowest step with it in ?perf: a picture sent whole, its kind, size and levels, or a band of one). */
  what = '';
  /** The bytes the last step sent (a band's rows, or a whole picture's level 0 and levels); 0 when it sent none. */
  sentBytes = 0;
  /**
   * Uploads one texture, or one band of a large one (the largest first: they are the ones a first frame would wait for); true while more are queued.
   * `maxBytes`: the most this step may send of a band (a frame's share left, UploadPace); one row at least. A picture that goes whole goes whole.
   */
  step(maxBytes = Infinity): boolean {
    this.sentBytes = 0;
    if (this.mats.length) {
      this.what = 'materials read';
      for (const m of this.mats.splice(0, MATERIALS_A_STEP)) texturesOf(m, this.done, this.queue);
      return this.pending > 0;
    }
    if (this.band) { this.stepBand(maxBytes); return this.pending > 0; }
    if (!this.queue.length) return false;
    let k = 0;
    for (let i = 1; i < this.queue.length; i++) if (texels(this.queue[i]!) > texels(this.queue[k]!)) k = i;
    const [t] = this.queue.splice(k, 1);
    // (a texture disposed meanwhile, or one whose picture went, is left alone; one a draw has already sent is too: taken as new, a large picture was sent a second time
    //  and marked for update, so a draw of it before the last band sent it whole inside that frame, iPhone ?perf at 7ea7faee)
    if (!t || t.image == null || this.sent(t) || banding.has(t)) { this.what = 'nothing to send'; return this.pending > 0; }
    if (this.startBands(t)) this.what = `room for ${pictureWords(t)}`;
    else { this.what = `${pictureWords(t)} whole`; this.gl.initTexture(t); this.sentBytes = pictureBytes(t); }
    return this.pending > 0;
  }
  dispose(): void { this.queue = []; this.mats = []; if (this.band) this.endBands(false); }

  /** Whether three already holds this version of the picture on the GPU (its own books, WebGLTextures.js setTexture2D). */
  private sent(t: Texture): boolean {
    const p = this.gl.properties?.get(t) as Props | undefined;
    return !!p?.__webglTexture && p.__version === t.version;
  }
  /** Makes the picture's room on the GPU, empty, and lists its bands; false: it goes whole. */
  private startBands(t: Texture): boolean {
    const g = this.gl, cx = g.getContext?.();
    if (!g.properties || !g.state || !cx || typeof cx.texStorage2D !== 'function') return false;
    if (t.format !== RGBAFormat || t.type !== UnsignedByteType || t.version === 0) return false;
    // (a picture whose smaller levels the GPU is to make (generateMipmaps, a mipmap filter, no levels of its own) goes whole: bands send only the levels the picture holds, and nothing would
    //  make the rest after the last band, so a minified draw sampled empty levels, black. A worker's picture brings its levels: mip-chain.ts)
    if (!t.mipmaps.length && t.generateMipmaps && t.minFilter !== NearestFilter && t.minFilter !== LinearFilter) return false;
    const levels = byteLevels(t);
    // (a byte picture larger than one band goes in bands: the cell plate's 1024 px distance field, 4 MB, went whole inside the Lobule's first frame, ?perf at 1286beef)
    if (!levels || levels.reduce((n, l) => n + l.width * l.height, 0) <= this.bandTexels) return false;
    const onUpdate = t.onUpdate, src = t.source as { dataReady: boolean };
    // (three's own allocation: the room and the sampling, nothing sent; onUpdate waits for the last band. Nothing that three keys its GL texture on is touched (mipmapsAutoUpdate,
    //  generateMipmaps): to three a changed key is another GL texture, so the next draw's own call would make a new one and its room again, a second texStorage2D)
    t.onUpdate = null; src.dataReady = false;
    try { g.initTexture(t); } finally { src.dataReady = true; t.onUpdate = onUpdate; }
    const tex = (g.properties.get(t) as Props).__webglTexture;
    if (!tex) return false;
    // (marked again: a draw before the last band sends the whole picture, as it always did)
    t.needsUpdate = true;
    this.band = { t, levels, level: 0, y: 0, sent: 0, tex, src: t.source.version, ver: t.version, onUpdate };
    banding.add(t);
    return true;
  }
  /** Sends the next band, a row range of one level's bytes as they stand (at most `bandTexels`, and at most `maxBytes`, one row at least); the bookkeeping after the last. */
  private stepBand(maxBytes: number): void {
    const b = this.band!, g = this.gl, cx = g.getContext!();
    // (the picture was changed, sent whole by a draw, or let go: nothing more to send)
    if (b.t.version !== b.ver || b.t.source.version !== b.src || (g.properties!.get(b.t.source) as Props).__version === b.src || b.t.image == null) { this.endBands(false); return; }
    const L = b.levels[b.level]!, data = L.data;
    if (!data) { this.endBands(false); return; }
    const rows = Math.max(1, Math.min(Math.floor(this.bandTexels / L.width), Math.floor(maxBytes / (L.width * 4)), L.height - b.y));
    const p: Piece = { level: b.level, y: b.y, h: rows };
    this.what = `band ${++b.sent}, rows ${p.y} to ${p.y + p.h} of ${L.height} at level ${p.level}, ${pictureWords(b.t)}`;
    g.state!.bindTexture(cx.TEXTURE_2D, b.tex);
    // (a typed array is read as the unpack state says: whole rows, not flipped and not premultiplied again; the bytes are already the GPU's)
    g.state!.pixelStorei?.(cx.UNPACK_FLIP_Y_WEBGL ?? 0x9240, false);
    g.state!.pixelStorei?.(cx.UNPACK_PREMULTIPLY_ALPHA_WEBGL ?? 0x9241, false);
    g.state!.pixelStorei?.(cx.UNPACK_ALIGNMENT ?? 0x0cf5, b.t.unpackAlignment);
    const bpr = L.width * 4, u8 = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
    g.state!.texSubImage2D(cx.TEXTURE_2D, p.level, 0, p.y, L.width, p.h, cx.RGBA, cx.UNSIGNED_BYTE, u8.subarray(p.y * bpr, (p.y + p.h) * bpr));
    this.sentBytes = p.h * bpr;
    b.y += p.h;
    if (b.y >= L.height) { b.level++; b.y = 0; }
    if (b.level < b.levels.length) return;
    this.endBands(true);
  }
  private endBands(sent: boolean): void {
    const b = this.band!;
    this.band = null; banding.delete(b.t);
    if (!sent) return;
    // (three now takes the picture as sent: its versions are the ones it would have written after a whole upload)
    (this.gl.properties!.get(b.t.source) as Props).__version = b.src;
    (this.gl.properties!.get(b.t) as Props).__version = b.ver;
    b.onUpdate?.(b.t);
  }
}
/** A picture in words for ?perf: its name, its source's kind, its size, and whether its levels are made with it ("lobule plate, bitmap 2048 x 2048, levels"). */
export function pictureWords(t: Texture): string {
  const i = t.image as { width?: number; height?: number; constructor?: { name?: string } } | null;
  const kind = (t as { isDataTexture?: boolean }).isDataTexture ? 'data' : typeof ImageBitmap !== 'undefined' && i instanceof ImageBitmap ? 'bitmap'
    : typeof HTMLCanvasElement !== 'undefined' && i instanceof HTMLCanvasElement ? 'canvas' : typeof OffscreenCanvas !== 'undefined' && i instanceof OffscreenCanvas ? 'offscreen canvas' : 'image';
  const levels = t.mipmaps.length > 1 || (t.generateMipmaps && t.minFilter !== NearestFilter && t.minFilter !== LinearFilter) ? ', levels' : '';
  return `${t.name || 'unnamed'}, ${kind} ${i?.width ?? '?'} x ${i?.height ?? '?'}${levels}`;
}
const texels = (t: Texture): number => { const i = t.image as { width?: number; height?: number } | null; return (i?.width ?? 1) * (i?.height ?? 1); };
/** What a whole upload of the picture sends, in bytes: four a texel, its levels too (a third more when the GPU makes them). */
function pictureBytes(t: Texture): number {
  const n = texels(t) * 4;
  return t.mipmaps.length > 1 || (t.generateMipmaps && t.minFilter !== NearestFilter && t.minFilter !== LinearFilter) ? Math.round(n * 4 / 3) : n;
}

// ---- a picture for a view on screen -------------------------------------------------------------------------------------------------------------------------------------------------
// A new plate for the Lobule on screen (a stain, a fibrosis step, a look: the worker paints it and hands over a 2048 px plate and 4096 x 2048 strands) was sent whole by the first frame
// that drew it, the same stall as the first dive's. The view holds the picture back and sends it a band a frame (sendAhead, one step a frame), then crosses over to it. The idle slot
// cannot carry it: the view on screen keeps the clock moving (its flow), and a quiet slot never comes.
/** The most texels a frame sends of a picture for a view on screen: 512 x 1024 (2 MB). */
export const AHEAD_BAND_TEXELS = 1 << 19;
let aheadGl: TextureRenderer | null = null;
let paceOff: (() => void) | null = null;
/** The page's renderer for work that sends a scene's bytes ahead of its first draw (the split twin, 9 Dec); null where none is bound (node). */
export function warmRenderer(): (UploadRenderer & TextureRenderer) | null { return aheadGl as (UploadRenderer & TextureRenderer) | null; }
/** The page's renderer for sendAhead (Stage, once); the frame's share of bytes (uploadPace) is judged at the start of every frame from then on. */
export function bindAheadRenderer(gl: TextureRenderer | null): void {
  aheadGl = gl;
  paceOff?.(); paceOff = null;
  if (gl) paceOff = clock.on('engine', (f) => uploadPace.begin(f.frame, f.time, f.pace, f.prevMs), -1e6, { name: 'upload-pace' });
}
/**
 * Sends these textures to the GPU a step at a time (a band of a large byte picture, or one small picture, a step); the caller takes a frame's share of steps (lobule3d.ts stepUpload) and
 * shows them once `step` says false. Null where no renderer is bound (node): the first draw sends them, as it always did.
 */
export function sendAhead(ts: readonly Texture[]): TextureUploader | null {
  if (!aheadGl) return null;
  const up = new TextureUploader(aheadGl, AHEAD_BAND_TEXELS);
  for (const t of ts) up.addTexture(t);
  return up;
}

// ---- a frame's share of the bytes sent ---------------------------------------------------------------------------------------------------------------------------------------------
// The page's own time cannot see what an upload costs. texSubImage2D hands the bytes over in a millisecond or two and the GPU's process copies them after the frame, so a frame that
// sent 16 MB inside its 4 ms of page time was followed by a 420 ms gap, and the next by 384 (iPhone ?perf at 1286beef, frames #822 and #823: eight 2 MB bands each). The share is
// counted in BYTES and set by the gap that follows: after a frame that sent, a gap over PACE_SLOW_MS (beyond the cadence the clock chose itself) sets the share to what the GPU carried
// in PACE_TARGET_MS at the rate that gap showed; a quick gap after a share used up lets it grow by half. A Mac soon sends tens of megabytes a frame; a phone settles at what it carries
// without a stall. Every picture sent ahead in a frame draws on the one share.
/** The share a page starts with, its floor and its ceiling (bytes a frame). */
export const PACE_START_BYTES = 2 << 20, PACE_MIN_BYTES = 1 << 18, PACE_MAX_BYTES = 32 << 20;
/**
 * The wait after a frame that sent (ms: its gap to the next, less the frame's own work and the cadence the clock chose itself): over SLOW the share is cut to the rate shown, under FAST
 * (the next display tick) it may grow; TARGET is what a frame's sending may cost the GPU. The frame's own work is not the GPU's: iPhone ?perf at e405279b, a painted-ahead H&E waited
 * 414 ms for its fade (the others 85 to 160) after the share was cut for a gap that was the frame's own labels.
 */
export const PACE_SLOW_MS = 30, PACE_FAST_MS = 17, PACE_TARGET_MS = 12;
export class UploadPace {
  /** The bytes a frame may send now. */
  share = PACE_START_BYTES;
  private frame = -2;
  private at = 0;
  private sent = 0;
  private spent = 0;
  /**
   * A frame begins (its number, its start, the gap the clock chose itself and the frame before's own work, FrameInfo): the frame before's sending is judged by the wait between its
   * work and this frame, when this one is the next.
   */
  begin(frame: number, at: number, pace = 0, prevWork = 0): void {
    if (frame === this.frame) return;
    if (this.sent > 0 && frame === this.frame + 1) {
      const gap = Math.max(0, at - this.at - pace - prevWork);
      if (gap > PACE_SLOW_MS) this.share = Math.min(PACE_MAX_BYTES, Math.max(PACE_MIN_BYTES, Math.round(this.sent * PACE_TARGET_MS / gap)));
      else if (gap < PACE_FAST_MS && this.sent >= this.share * 0.75) this.share = Math.min(PACE_MAX_BYTES, Math.round(this.share * 1.5));
    }
    this.frame = frame; this.at = at; this.sent = 0; this.spent = 0;
  }
  /** What this frame may still send (bytes). */
  get left(): number { return Math.max(0, this.share - this.spent); }
  /** Bytes sent in this frame. */
  spend(bytes: number): void { this.sent += bytes; this.spent += bytes; }
  /** The sending is over: the next gap is the page's own, not the GPU's work (nothing judged). */
  rest(): void { this.sent = 0; }
}
/** The page's one share: every picture sent ahead in a frame draws on it. */
export const uploadPace = new UploadPace();

// ---- a frame's steps of a picture sent ahead (every sender: the Lobule's plates and strands, its zoom window) ----------------------------------------------------------------------
/** The most page time a frame spends sending a new picture to the GPU (ms): as many bands as fit, at least one. One band a frame took 30 steps at the ambient 30 frames a second, a second
 *  and more from the picture ready to the fade (5 Dec ?perf, Mac Safari: ready at 230 ms, fade at 1150). The GPU's own cost is bounded by the frame's share of BYTES (UploadPace, below). */
let uploadFrameMs = 4;
/** Sets the frame's share (the tests ask for the old one-step-a-frame with 0). */
export const setUploadFrameMs = (ms: number): void => { uploadFrameMs = ms; };
/** The most steps one frame takes (a step that sends nothing, reading materials or skipping a picture, still counts). */
const UPLOAD_STEPS_A_FRAME = 64;
/**
 * Takes the upload's steps for this frame: until it is done (false), or the frame's share of bytes (`pace`, from the gaps after the frames that sent) or of page time is spent (true:
 * more to send next frame). One step at least: a picture must go.
 */
export function stepUpload(up: { step(maxBytes?: number): boolean; sentBytes?: number }, now: () => number = () => clock.nowReal(), budgetMs = uploadFrameMs,
  pace: Pick<UploadPace, 'left' | 'spend' | 'rest'> = uploadPace): boolean {
  const t0 = now();
  for (let k = 0; k < UPLOAD_STEPS_A_FRAME; k++) {
    const more = up.step(Math.max(1, pace.left));
    pace.spend(up.sentBytes ?? 0);
    if (!more) { pace.rest(); return false; }
    if (pace.left <= 0 || now() - t0 >= budgetMs) return true;
  }
  return true;
}

/** The share of a picture the person is waiting for (a tapped stain, the figure at rest): no byte share, a longer slice of page time. The gaps after the frames that sent judge the GPU's rate for
 *  figure frames that are moving; here nothing else moves, and the pictures' 4.4 s from ready to fade at iPhone ?perf 229357a9 (Reticulin) was that share held at its floor. */
export const RUSH_FRAME_MS = 14;
export const rushPace: Pick<UploadPace, 'left' | 'spend' | 'rest'> = { left: Number.MAX_SAFE_INTEGER, spend: () => undefined, rest: () => undefined };

// ---- a picture held as bytes, and its texture -----------------------------------------------------------------------------------------------------------------------------------------
// A picture held as BYTES and the texture it goes to the GPU in. Every picture a worker paints for the page comes as bytes (lobule/mip-chain.ts PicturePixels: its rows in the GPU's order,
// premultiplied when asked, with its lower levels made in the worker), never as a bitmap: bytes go to the GPU in bands under the frame's share (materials/warm.ts sendAhead, stepUpload,
// UploadPace), where a bitmap goes whole in one call, its levels made by the GPU in the same breath, and the GPU's copy after the frame is a gap the page cannot see
// (iPhone ?perf at 6572469e, 6 Dec: gaps of 206, 471 and 579 ms in the Lobule with 6 to 12 ms of work each, after its zoom window's two 2560 px bitmaps were sent whole).
/** A picture the worker painted (plate-client.ts PlatePic: its bytes in the GPU's order and its lower levels), or a stand-in with no bytes (a test's): what a picture's texture is made from. */
export type Pic = { width: number; height: number; close(): void; data?: Uint8Array; levels?: MipLevel[] | null };
/** Whether a picture is held as bytes (the worker's), not a bitmap or a stand-in. */
export const hasBytes = (p: Pic): boolean => !!p.data && ArrayBuffer.isView(p.data) && p.data.length > 0;
/** What a kept texture's GPU room fits: the picture's size, and whether it is bytes with levels (three keys its GL texture on how it is filled: one never takes the other's room). */
export const roomOf = (p: Pic): string => `${p.width} x ${p.height}${hasBytes(p) ? (p.levels?.length ? ' bytes, levels' : ' bytes') : ''}`;
/** A texture for a picture held as bytes: no flip and no premultiplying on the way (the bytes are the GPU's already), its levels laid in as they came (never made on the page). */
export function bytesTexture(p: Pic): DataTexture {
  const t = new DataTexture(null, p.width, p.height);
  t.flipY = false; t.premultiplyAlpha = false; t.generateMipmaps = false; t.unpackAlignment = 4;
  t.minFilter = p.levels?.length ? LinearMipmapLinearFilter : LinearFilter; t.magFilter = LinearFilter;
  return t;
}
/** Lays a picture in a texture: bytes as its image and its levels as the mipmaps (level 0 first); a bitmap or a stand-in as the image. */
export function layIn(t: Texture, p: Pic): void {
  t.image = p;
  // (three reads a level as { data, width, height }: the worker's are { data, w, h })
  const lower = hasBytes(p) && p.levels?.length ? p.levels.map((l) => ({ data: l.data, width: l.w, height: l.h })) : null;
  const ms: CompressedTextureMipmap[] = lower ? [{ data: p.data!, width: p.width, height: p.height }, ...lower] : [];
  t.mipmaps = ms;
  t.needsUpdate = true;
}
