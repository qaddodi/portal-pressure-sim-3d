// THE ORGANS HELD STILL while only the flow marks move (Mohammad, 22 Dec: the iPhone ran hot; the idle figure was drawn whole many times a second to move dots in its vessels).
// The organ pass's picture is kept, and such a frame lays it back and draws the vessels over it. Any other frame draws the organs as ever and drops the kept picture.
import { DataTexture, Mesh, NoBlending, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, WebGLRenderTarget, type Camera, type Texture, type WebGLRenderer } from 'three';
import { drawUnresolved } from './post-aa.ts';

const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
// (the target's own texels, unconverted: the same bytes go back)
const FRAG = 'uniform sampler2D map; varying vec2 vUv; void main() { gl_FragColor = texture2D(map, vUv); }';
/** The program the shader test compiles (tests/glsl-compile.test.ts). */
export const GL_PROGRAMS = [{ name: 'organs kept', vs: VERT, fs: FRAG }] as const;
/** What the sampler holds before a picture is kept (a sampler with no value is a bug the uniform check names). */
const NONE = new DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1);
NONE.needsUpdate = true;
/** Still frames in a row before the picture is kept: keeping it costs a copy, wasted where ordinary frames come between the ambient ones. */
export const KEEP_AFTER = 2;

export class OrganStill {
  private kept: WebGLRenderTarget | null = null;
  private key = '';
  private run = 0;
  private quad: Scene | null = null;
  // (made at once so the warm-up compiles it under the splash with the other pass quads, materials/warm.ts passMaterials)
  private readonly material = new ShaderMaterial({ name: 'organs kept', uniforms: { map: { value: NONE } }, vertexShader: VERT, fragmentShader: FRAG,
    depthTest: false, depthWrite: false, blending: NoBlending, toneMapped: false });
  readonly materials: readonly ShaderMaterial[] = [this.material];
  private readonly cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  /** ?perf: organ passes drawn and frames that laid the kept picture instead. */
  readonly stats = { drawn: 0, laid: 0 };

  private lay(gl: Pick<WebGLRenderer, 'render'>, map: Texture): void {
    if (!this.quad) {
      const mesh = new Mesh(new PlaneGeometry(2, 2), this.material);
      this.quad = new Scene();
      this.quad.add(mesh);
    }
    this.material.uniforms.map!.value = map;
    gl.render(this.quad, this.cam);
  }

  /** The organ pass into `into` (set as the target by the caller, auto clear on): `still` says only the flow marks moved since the last frame, */
  /** `key` what else the picture depends on (size, camera, ground), `organs` draws it. */
  draw(gl: Pick<WebGLRenderer, 'render' | 'setRenderTarget'>, into: WebGLRenderTarget | null, still: boolean, key: () => string, organs: () => void): void {
    this.run = still && into ? this.run + 1 : 0;
    const k = this.run >= KEEP_AFTER ? key() : '';
    if (k && k === this.key && this.kept) {
      this.stats.laid++;
      drawUnresolved(into, () => this.lay(gl, this.kept!.texture));
      return;
    }
    this.key = k;
    this.stats.drawn++;
    if (!k || !into) { drawUnresolved(into, organs); return; }
    // (drawn with its resolve this once, copied, and laid back as every later frame will lay it)
    organs();
    if (!this.kept || this.kept.width !== into.width || this.kept.height !== into.height) {
      this.kept?.dispose();
      this.kept = new WebGLRenderTarget(into.width, into.height, { depthBuffer: false, stencilBuffer: false, generateMipmaps: false });
    }
    gl.setRenderTarget(this.kept);
    this.lay(gl, into.texture);
    gl.setRenderTarget(into);
    drawUnresolved(into, () => this.lay(gl, this.kept!.texture));
  }

  dispose(): void { this.kept?.dispose(); this.kept = null; this.material.dispose(); (this.quad?.children[0] as Mesh | undefined)?.geometry.dispose(); this.quad = null; this.key = ''; }
}
