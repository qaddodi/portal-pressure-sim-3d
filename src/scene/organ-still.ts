// THE ORGANS HELD STILL while only the flow marks move (Mohammad, 22 Dec: the iPhone ran hot; the idle figure was drawn whole many times a second to move dots in its vessels).
// The organ pass's picture is kept: a frame lays it back and draws again only the parts of it that changed (organ-parts.ts), or the whole pass when that is much of it or the camera moved.
import { DataTexture, Mesh, NoBlending, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector4, WebGLRenderTarget } from 'three';
import type { Camera, Material, Object3D, Texture, WebGLRenderer } from 'three';
import { ORGANS_OVER_LAYER, PASSES } from './compositor.ts';
import { PARTS, type MovingSheet, type Sight, changedIn, drawParts, partsOf, sightOf } from './organ-parts.ts';
import { drawUnresolved, resolveNow } from './post-aa.ts';
import type { Region } from './twin/region.ts';

const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
// (the target's own texels, unconverted: the same bytes go back; `open` is left as cleared, for the parts drawn again)
const FRAG = `uniform sampler2D map; uniform vec4 open[${PARTS}]; varying vec2 vUv;
void main() {
  gl_FragColor = texture2D(map, vUv);
  for (int i = 0; i < ${PARTS}; i++) { vec2 d = gl_FragCoord.xy - open[i].xy; if (d.x > 0.0 && d.y > 0.0 && d.x < open[i].z && d.y < open[i].w) discard; }
}`;
/** The program the shader test compiles (tests/glsl-compile.test.ts). */
export const GL_PROGRAMS = [{ name: 'organs kept', vs: VERT, fs: FRAG }] as const;
type Gl = Pick<WebGLRenderer, 'render' | 'setRenderTarget' | 'autoClear'>;
/** What moves over the organs (the liver's weeping, the pool): left out of the picture kept, and drawn on it each frame. */
export interface Over {
  readonly meshes: readonly Object3D[];
  /** Draws the organs without it. */ under(organs: () => void): void;
  /** Draws it over what stands, nothing cleared. */ top(): void;
}
const shown = (o: Object3D): boolean => { for (let p: Object3D | null = o; p; p = p.parent) if (!p.visible) return false; return true; };
/** Whether another part of the organ pass is drawn after `from`: its place over the moving ones cannot be kept in a picture under them. */
function covered(scene: Object3D, over: readonly Object3D[], from: number): boolean {
  let found = false;
  scene.traverseVisible((o) => {
    const m = (o as Mesh).material as Material | undefined;
    if (!found && m && !over.includes(o) && o.layers.isEnabled(PASSES.organs.layer) && m.visible && m.transparent && o.renderOrder >= from) found = true;
  });
  return found;
}
/** `meshes` (what is drawn over every organ and may move alone) as the organ picture's top layer: null when none shows, false when it cannot be split off. */
export function organsOverOf(gl: Pick<WebGLRenderer, 'render' | 'autoClear'>, into: WebGLRenderTarget | null, cam: Camera, scene: Scene, meshes: readonly Object3D[]): Over | null | false {
  const on = meshes.filter(shown);
  if (!on.length) return null;
  if (covered(scene, on, Math.min(...on.map((o) => o.renderOrder)))) return false;
  return {
    meshes: on,
    under: (organs) => {
      for (const o of on) o.layers.disable(PASSES.organs.layer);
      organs();
      for (const o of on) o.layers.enable(PASSES.organs.layer);
    },
    top: () => {
      const mask = cam.layers.mask, ac = gl.autoClear;
      for (const o of on) o.layers.enable(ORGANS_OVER_LAYER);
      cam.layers.set(ORGANS_OVER_LAYER); gl.autoClear = false;
      drawUnresolved(into, () => gl.render(scene, cam));
      for (const o of on) o.layers.disable(ORGANS_OVER_LAYER);
      cam.layers.mask = mask; gl.autoClear = ac;
    },
  };
}
/** What the sampler holds before a picture is kept (a sampler with no value is a bug the uniform check names). */
const NONE = new DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1);
NONE.needsUpdate = true;
/** Still frames in a row before the picture is kept: keeping it costs a copy, wasted where ordinary frames come between the ambient ones. */
export const KEEP_AFTER = 2;
/** A picture laid this often paid for its copy: after the ordinary frame that ends it (a reading, once a second at rest) the next still frame keeps again. */
const KEEP_PAID = 3;
/** A part that stopped changing this many frames ago is taken into the picture: until then a reading every other frame would copy it for one frame's use. */
export const FOLD_AFTER = 3;

export class OrganStill {
  private kept: WebGLRenderTarget | null = null;
  /** what the picture kept was drawn from, and what this frame and the one before are */
  private keptAs: Sight | null = null;
  private now: Sight | null = null;
  private last: Sight | null = null;
  private run = 0;
  private lays = 0;
  private rested = 0;
  private quad: Scene | null = null;
  // (made at once so the warm-up compiles it under the splash with the other pass quads, materials/warm.ts passMaterials)
  private readonly material = new ShaderMaterial({ name: 'organs kept', vertexShader: VERT, fragmentShader: FRAG,
    uniforms: { map: { value: NONE }, open: { value: Array.from({ length: PARTS }, () => new Vector4()) } },
    depthTest: false, depthWrite: false, blending: NoBlending, toneMapped: false });
  readonly materials: readonly ShaderMaterial[] = [this.material];
  private readonly cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  /** ?perf: organ passes drawn whole, frames that laid the kept picture instead, and the parts drawn again on it. */
  readonly stats = { drawn: 0, laid: 0, parts: 0 };

  /** What the organ pass draws this frame, `apart` aside (`extra`: the ground, the organ map it reads), for a target `w` x `h`; `region` is where a bleed's pool runs, `sheet` the ascites' back. */
  see(scene: Scene, cam: Camera, w: number, h: number, extra: ArrayLike<number>, apart: readonly Object3D[], region: Region | null, sheet: MovingSheet | null = null): void {
    // (walked whole: compositor.ts LayerIndex lists only the mask passes' own layers)
    const mask = 1 << PASSES.organs.layer, objects: Object3D[] = [];
    scene.traverseVisible((o) => { if ((o.layers.mask & mask) !== 0 && !apart.includes(o)) objects.push(o); });
    this.now = sightOf(cam, w, h, extra, objects, region, sheet);
  }

  /** `map` over the whole target but `open`. */
  private sheet(map: Texture, open: readonly Region[] = []): Scene {
    if (!this.quad) {
      const mesh = new Mesh(new PlaneGeometry(2, 2), this.material);
      mesh.frustumCulled = false;
      this.quad = new Scene();
      this.quad.add(mesh);
    }
    this.material.uniforms.map!.value = map;
    (this.material.uniforms.open!.value as Vector4[]).forEach((v, i) => { const r = open[i]; v.set(r?.x ?? 0, r?.y ?? 0, r?.w ?? 0, r?.h ?? 0); });
    return this.quad;
  }
  private lay(gl: Pick<WebGLRenderer, 'render'>, map: Texture): void { gl.render(this.sheet(map), this.cam); }
  /** The picture in `into` (resolved) into the one kept, and laid back as every later frame will lay it. */
  private keep(gl: Gl, into: WebGLRenderTarget, as: Sight): void {
    if (!this.kept || this.kept.width !== into.width || this.kept.height !== into.height) {
      this.kept?.dispose();
      this.kept = new WebGLRenderTarget(into.width, into.height, { depthBuffer: false, stencilBuffer: false, generateMipmaps: false });
    }
    gl.setRenderTarget(this.kept);
    this.lay(gl, into.texture);
    gl.setRenderTarget(into);
    drawUnresolved(into, () => this.lay(gl, this.kept!.texture));
    this.keptAs = as; this.rested = 0;
  }

  /** The organ pass into `into` (set as the target by the caller, auto clear on), by `cam`: `may` says a picture may stand (the plain body, `see` called this frame), */
  /** `organs` draws the pass, `over` what moves on top of it. */
  draw(gl: Gl, into: WebGLRenderTarget | null, may: boolean, cam: Camera, organs: () => void, over: Over | null = null): void {
    const now = may && into ? this.now : null, last = this.last;
    this.last = now; this.now = null;
    const moved = now && changedIn(last, now);
    this.run = moved && partsOf(last!, now!, moved, cam) ? this.run + 1 : 0;
    if (this.run < (this.lays >= KEEP_PAID ? 1 : KEEP_AFTER) || !now || !into) {
      this.keptAs = null;
      this.stats.drawn++;
      drawUnresolved(into, organs);
      return;
    }
    const stale = changedIn(this.keptAs, now), parts = stale && partsOf(this.keptAs!, now, stale, cam);
    if (!parts || !this.kept) {
      this.stats.drawn++; this.lays = 0;
      // (drawn with its resolve this once, copied, and laid back)
      if (over) over.under(organs); else organs();
      this.keep(gl, into, now);
      over?.top();
      return;
    }
    this.stats.laid++; this.lays++; this.stats.parts += parts.length;
    this.rested = stale!.some((i) => !moved!.includes(i)) ? this.rested + 1 : 0;
    const fold = this.rested >= FOLD_AFTER;
    // (the same draws under a scissor: the same pixels. One render for all of it: a phone's chip and the page pay for each)
    drawUnresolved(into, () => drawParts(gl, cam, now, parts, this.sheet(this.kept!.texture, parts).children[0]!, fold ? [] : over?.meshes ?? []));
    gl.setRenderTarget(into);   // (the target's own scissor again)
    if (fold) { gl.autoClear = false; resolveNow(gl, into, cam); gl.autoClear = true; this.keep(gl, into, now); over?.top(); }
  }

  dispose(): void {
    this.kept?.dispose(); this.kept = null; this.keptAs = this.now = this.last = null;
    this.material.dispose(); (this.quad?.children[0] as Mesh | undefined)?.geometry.dispose(); this.quad = null;
  }
}
