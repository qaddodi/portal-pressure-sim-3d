// THE ORGANS HELD STILL while only the flow marks move (Mohammad, 22 Dec: the iPhone ran hot; the idle figure was drawn whole many times a second to move dots in its vessels).
// The organ pass's picture is kept, and such a frame lays it back and draws the moving things and the vessels over it. Any other frame draws the organs as ever and drops it.
import { DataTexture, Mesh, NoBlending, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, WebGLRenderTarget } from 'three';
import type { Camera, Material, Object3D, Texture, WebGLRenderer } from 'three';
import { ORGANS_OVER_LAYER, PASSES } from './compositor.ts';
import { sceneKey } from './organ-veil/scene-key.ts';
import { drawUnresolved } from './post-aa.ts';

const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
// (the target's own texels, unconverted: the same bytes go back)
const FRAG = 'uniform sampler2D map; varying vec2 vUv; void main() { gl_FragColor = texture2D(map, vUv); }';
/** The program the shader test compiles (tests/glsl-compile.test.ts). */
export const GL_PROGRAMS = [{ name: 'organs kept', vs: VERT, fs: FRAG }] as const;
/** What moves over the organs (the liver's weeping, the pool): left out of the picture kept, and drawn on it each frame. */
export interface Over {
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
/** The uniforms that only step the flow marks, and the pool's wave: vessels under the organs and the pool's back hold still in the kept picture, */
/** as they have at rest since 22 and 23 Dec, and step with each reading. */
const FLOW_UNIFORMS: ReadonlySet<string> = new Set(['time', 'streamTex', 'chainTex', 'uPhase']);
/** Still frames in a row before the picture is kept: keeping it costs a copy, wasted where ordinary frames come between the ambient ones. */
export const KEEP_AFTER = 2;
/** A picture laid this often paid for its copy: after the ordinary frame that ends it (a reading, once a second at rest) the next still frame keeps again. */
const KEEP_PAID = 3;
/** The numbers a key holds (parts/render.ts organKey): compared in place, so a resting frame makes no string. */
const KEY_LEN = 34;
const sameKey = (a: Float64Array, b: Float64Array): boolean => {
  for (let i = 0; i < KEY_LEN; i++) if (a[i] !== b[i]) return false;
  return true;
};

export class OrganStill {
  private kept: WebGLRenderTarget | null = null;
  private key = new Float64Array(KEY_LEN);
  private next = new Float64Array(KEY_LEN);
  private keyed = false;
  private run = 0;
  private lays = 0;
  private quad: Scene | null = null;
  // (made at once so the warm-up compiles it under the splash with the other pass quads, materials/warm.ts passMaterials)
  private readonly material = new ShaderMaterial({ name: 'organs kept', uniforms: { map: { value: NONE } }, vertexShader: VERT, fragmentShader: FRAG,
    depthTest: false, depthWrite: false, blending: NoBlending, toneMapped: false });
  readonly materials: readonly ShaderMaterial[] = [this.material];
  private readonly cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  /** ?perf: organ passes drawn and frames that laid the kept picture instead. */
  readonly stats = { drawn: 0, laid: 0 };

  private content = NaN;
  /** Whether what the organ pass draws, `apart` aside, read by `see` a frame ago, is the same (the flow marks' own steps aside): */
  /** a vessel or a lens can move for seconds after a patient change with every organ standing. */
  unchanged = false;
  see(scene: Scene, cam: Camera, extra: ArrayLike<number>, apart: readonly Object3D[]): void {
    // (walked whole: compositor.ts LayerIndex lists only the mask passes' own layers)
    const mask = 1 << PASSES.organs.layer, objects: Object3D[] = [];
    scene.traverseVisible((o) => { if ((o.layers.mask & mask) !== 0 && !apart.includes(o)) objects.push(o); });
    const k = sceneKey(scene, cam, mask, 1, 1, extra, objects, FLOW_UNIFORMS);
    this.unchanged = k === this.content;
    this.content = k;
  }

  private lay(gl: Pick<WebGLRenderer, 'render'>, map: Texture): void {
    if (!this.quad) {
      const mesh = new Mesh(new PlaneGeometry(2, 2), this.material);
      this.quad = new Scene();
      this.quad.add(mesh);
    }
    this.material.uniforms.map!.value = map;
    gl.render(this.quad, this.cam);
  }

  /** The organ pass into `into` (set as the target by the caller, auto clear on): `still` says nothing of the organs moved since the last frame, */
  /** `key` what else the picture depends on (size, camera, ground), `organs` draws the pass, `over` what of it may have moved. */
  draw(
    gl: Pick<WebGLRenderer, 'render' | 'setRenderTarget'>, into: WebGLRenderTarget | null, still: boolean,
    key: (out: Float64Array) => void, organs: () => void, over: Over | null = null,
  ): void {
    this.run = still && into ? this.run + 1 : 0;
    const keep = this.run >= (this.lays >= KEEP_PAID ? 1 : KEEP_AFTER);
    if (keep) key(this.next);
    if (keep && this.keyed && sameKey(this.next, this.key) && this.kept) {
      this.stats.laid++; this.lays++;
      drawUnresolved(into, () => this.lay(gl, this.kept!.texture));
      over?.top();
      return;
    }
    this.keyed = keep;
    if (keep) [this.key, this.next] = [this.next, this.key];
    this.stats.drawn++;
    if (!keep || !into) { drawUnresolved(into, organs); return; }
    this.lays = 0;
    // (drawn with its resolve this once, copied, and laid back as every later frame will lay it)
    if (over) over.under(organs); else organs();
    if (!this.kept || this.kept.width !== into.width || this.kept.height !== into.height) {
      this.kept?.dispose();
      this.kept = new WebGLRenderTarget(into.width, into.height, { depthBuffer: false, stencilBuffer: false, generateMipmaps: false });
    }
    gl.setRenderTarget(this.kept);
    this.lay(gl, into.texture);
    gl.setRenderTarget(into);
    drawUnresolved(into, () => this.lay(gl, this.kept!.texture));
    over?.top();
  }

  dispose(): void { this.kept?.dispose(); this.kept = null; this.material.dispose(); (this.quad?.children[0] as Mesh | undefined)?.geometry.dispose(); this.quad = null; this.keyed = false; }
}
