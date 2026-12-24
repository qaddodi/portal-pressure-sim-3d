// Anti-aliasing for the figure (GFX-02; owner's choice, 2 Dec 2026: MSAA with a screen-matched pixel ratio). The figure is drawn into a render target of its own with 4 MULTISAMPLED samples (WebGL2,
// `WebGLRenderTarget({ samples: 4 })`); three resolves it into the target's texture after each draw, and one full-screen pass copies that texture to the canvas.
// Multisampling takes the two geometric edges
// (the vessel's outline, a hull pushed out in screen pixels, and the body's silhouette) and every thin silhouette in the scene WITHOUT touching the inside of a line, which is what the old FXAA pass
// (kept below as the fallback) blurred along with the stair steps. On Apple's tile-based GPUs the resolve happens in tile memory, so the cost is mostly memory, not
// bandwidth. The shaders keep their own
// `fwidth` smoothing; the screen-door dissolve's dither is no longer softened by a filter.
//
// Modes (`?aa=` on the address): msaa (the default), fxaa (the one-pass filter on a target with no samples: the default on an iPhone, and what a device with no
// multisampling gets), off (nothing at all:
// the figure is drawn straight to the canvas). `describe()` says which one is drawing (shown on `?perf`).
//
// How it fails soft (GFX-10): a renderer that offers fewer than 2 samples draws the same target with none and resolves it with FXAA; a driver that refuses the FXAA program
// resolves it with the plain copy;
// a driver that refuses even the copy tells `onDirect`, and the stage makes the canvas again WITH a depth buffer and a stencil, and the figure draws straight to it. At no
// step is the figure drawn to a
// canvas that lacks them (the artery over the portal vein, the IVC through it, the chevrons' outlines doubled).
// The same target carries a depth texture, on a laptop or desktop with Settings > Figure depth > depth of field on, for the dive's depth of field (post-dof.ts, after the scene and before this pass).
import { PostDof, DOF_MIX_FROM, DOF_MIX_TO } from './post-dof.ts';
import { GLOW_LAY_GLSL } from './glow-fx.ts';
import { type Camera, type Texture, LinearFilter, Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, WebGLRenderTarget, type WebGLRenderer } from 'three';

export type AaMode = 'msaa' | 'fxaa' | 'off';

/**
 * Draws `draw` into a multisampled target WITHOUT the resolve three makes at the end of every `render` into one (WebGLRenderer.render: updateMultisampleRenderTarget). The figure is
 * drawn in two passes (and a glow lay) into the same target, and each was resolved: a full blit of the 4x samples, and on a tile-based GPU (the iPhone's) the samples stored out of tile
 * memory and read back for the next pass. Only the LAST draw before the picture is read (the post pass, the depth of field) needs it; the samples stay in the target between draws, so the
 * picture resolved at the end is the same picture. The target must already be set up (`setRenderTarget` has bound it once): three reads `samples` when it builds a target and when it
 * resolves, and nowhere in between.
 */
export function drawUnresolved(rt: WebGLRenderTarget | null, draw: () => void): void {
  const n = rt?.samples ?? 0;
  if (!rt || n <= 0) { draw(); return; }
  rt.samples = 0;
  try { draw(); } finally { rt.samples = n; }
}
const NOTHING = new Scene();
/**
 * The resolve of `rt` on its own, over the whole target: an empty scene drawn into it with its samples back, so three makes the one blit at the end and nothing else. The split orbit's passes
 * (the twin's two, the page's two) draw into regions of the target under a scissor, and a blit takes the scissor with it, so the last of them would resolve only its own half; with the
 * scissor lifted this takes both. The renderer must be on `rt` with auto clear off (parts/render.ts). Nothing when the target has no samples (there is nothing to resolve).
 */
export function resolveNow(gl: Pick<WebGLRenderer, 'render'>, rt: WebGLRenderTarget | null, cam: Camera): void {
  if (rt && rt.samples > 0) gl.render(NOTHING, cam);
}
/** After the frame's last resolve nothing reads the 4x samples, so a tile GPU is told not to store them (three says so only for one headset's browser). */
// Call right after the resolving render: the multisampled framebuffer is still the draw one.
export function dropSamples(gl: Pick<WebGLRenderer, 'getContext'>, rt: WebGLRenderTarget | null): void {
  if (!rt || rt.samples <= 0) return;
  const c = gl.getContext() as WebGL2RenderingContext;
  c.invalidateFramebuffer(c.DRAW_FRAMEBUFFER, [c.COLOR_ATTACHMENT0, c.DEPTH_STENCIL_ATTACHMENT]);
}
/** The samples the figure's target asks for. A device that offers fewer than 2 gets none (and FXAA); one that offers fewer than this gets what it offers. */
export const MSAA_SAMPLES = 4;
/** The anti-aliasing the page asks for: `?aa=msaa`, `fxaa` or `off`; else FXAA on an iPhone, whose figure ran far faster without the 4x samples (his ?perf, 24 Dec), and MSAA elsewhere. */
export function aaMode(search: string = typeof location === 'undefined' ? '' : location.search, ua: string = typeof navigator === 'undefined' ? '' : navigator.userAgent): AaMode {
  const v = new URLSearchParams(search).get('aa');
  if (v === 'msaa' || v === 'fxaa' || v === 'off') return v;
  return /iPhone/.test(ua) ? 'fxaa' : 'msaa';
}

/**
 * The depth and stencil the canvas itself is made with. With the pass on the figure is drawn into the pass's own target (which has both), so the canvas keeps neither
 * (about 12 MB less on a 3x phone). Any page that can ever draw straight to the canvas keeps both: `?aa=off`, a page that has fallen back to it (`direct`: the pass's copy
 * program was refused), and a page with the inspector (`?inspect`), whose "Anti-aliasing pass" switch turns the pass off LIVE, on a canvas made with the pass on: with none,
 * every depth test passed and the stencil was a no-op, so the vessels drew in list order (the artery over the portal vein, the IVC through it) and the chevrons' outlines
 * doubled. The look with the pass off must be the look with it on, edges aside.
 */
export function canvasBuffers(mode: AaMode, inspector: boolean, direct = false): { depth: boolean; stencil: boolean } {
  const need = mode === 'off' || inspector || direct;
  return { depth: need, stencil: need };
}

export const AA_VS = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

// FXAA 3.11 quality (Lottes, NVIDIA): it walks each edge to its ends, so a thin outline keeps its line; the short 2009 form beaded the vessels' outlines (24 Dec, pictured side by side).
export const AA_FS = /* glsl */ `
uniform sampler2D tDiffuse;
uniform vec2 resolution;
varying vec2 vUv;
#define EDGE_MIN 0.0312
#define EDGE_REL 0.125
#define SUBPIX 0.25
float lumaAt(vec2 uv) { return dot(texture2D(tDiffuse, uv).xyz, vec3(0.299, 0.587, 0.114)); }
void main() {
  vec3 rgbM = texture2D(tDiffuse, vUv).xyz;
  float lM = dot(rgbM, vec3(0.299, 0.587, 0.114));
  float lS = lumaAt(vUv + vec2(0.0, -resolution.y)), lN = lumaAt(vUv + vec2(0.0, resolution.y));
  float lW = lumaAt(vUv + vec2(-resolution.x, 0.0)), lE = lumaAt(vUv + vec2(resolution.x, 0.0));
  float lMin = min(lM, min(min(lN, lS), min(lW, lE))), lMax = max(lM, max(max(lN, lS), max(lW, lE)));
  float range = lMax - lMin;
  // (a flat pixel leaves here, after five reads)
  if (range < max(EDGE_MIN, lMax * EDGE_REL)) { gl_FragColor = vec4(rgbM, 1.0); return; }
  float lNW = lumaAt(vUv + resolution * vec2(-1.0, 1.0)), lNE = lumaAt(vUv + resolution);
  float lSW = lumaAt(vUv - resolution), lSE = lumaAt(vUv + resolution * vec2(1.0, -1.0));
  float edgeH = abs(lNW + lSW - 2.0 * lW) + 2.0 * abs(lN + lS - 2.0 * lM) + abs(lNE + lSE - 2.0 * lE);
  float edgeV = abs(lNW + lNE - 2.0 * lN) + 2.0 * abs(lW + lE - 2.0 * lM) + abs(lSW + lSE - 2.0 * lS);
  bool horz = edgeH >= edgeV;
  float across = horz ? resolution.y : resolution.x;
  float l1 = horz ? lS : lW, l2 = horz ? lN : lE;
  bool first = abs(l1 - lM) >= abs(l2 - lM);
  float limit = 0.25 * max(abs(l1 - lM), abs(l2 - lM));
  float lAvg = 0.5 * ((first ? l1 : l2) + lM);
  if (first) across = -across;
  vec2 uv = vUv + (horz ? vec2(0.0, 0.5 * across) : vec2(0.5 * across, 0.0));
  vec2 along = horz ? vec2(resolution.x, 0.0) : vec2(0.0, resolution.y);
  vec2 a = uv - along, b = uv + along;
  float endA = lumaAt(a) - lAvg, endB = lumaAt(b) - lAvg;
  bool hitA = abs(endA) >= limit, hitB = abs(endB) >= limit;
  for (int i = 0; i < 8; i++) {
    if (hitA && hitB) break;
    float q = i < 2 ? 1.0 : (i < 5 ? 2.0 : 4.0);
    if (!hitA) { a -= along * q; endA = lumaAt(a) - lAvg; hitA = abs(endA) >= limit; }
    if (!hitB) { b += along * q; endB = lumaAt(b) - lAvg; hitB = abs(endB) >= limit; }
  }
  float dA = horz ? vUv.x - a.x : vUv.y - a.y, dB = horz ? b.x - vUv.x : b.y - vUv.y;
  bool turns = ((dA < dB ? endA : endB) < 0.0) != (lM < lAvg);
  float shift = turns ? 0.5 - min(dA, dB) / (dA + dB) : 0.0;
  float mean = (2.0 * (lN + lS + lW + lE) + lNW + lNE + lSW + lSE) / 12.0;
  float sub = clamp(abs(mean - lM) / range, 0.0, 1.0);
  sub = (3.0 - 2.0 * sub) * sub * sub;
  shift = max(shift, sub * sub * SUBPIX);
  gl_FragColor = vec4(texture2D(tDiffuse, vUv + (horz ? vec2(0.0, shift * across) : vec2(shift * across, 0.0))).xyz, 1.0);
}
`;

// The plain copy: the resolved texture to the canvas, the picture's own numbers as they are. The pass for MSAA (the samples are already resolved), and FXAA's own fallback.
export const COPY_FS = /* glsl */ `
uniform sampler2D tDiffuse;
varying vec2 vUv;
void main() {
  gl_FragColor = vec4(texture2D(tDiffuse, vUv).xyz, 1.0);
}`;

// The plain copy with the two over-the-figure blends folded in (Mohammad's pick 1A, 10 Dec 2026, re-audit B8; mock /mnt/project-files/look-fixes-reaudit-10dec/1-msaa-glow.png).
// The picked vessel's glow lay (glow-fx.ts LAY_FS) and the depth of field's mix (post-dof.ts DOF_MIX_FS) were drawn INTO the 4x multisampled target: a full-screen blend into every sample,
// which on a tile GPU (the iPhone's) loads the 4x samples back from memory after the glow's and the blur's own targets, and stores and resolves them again. A blend is a straight mix and the
// resolve an average, so blending once over the resolved pixel is the same picture (within 8-bit rounding: at most 1 of 255). Here the copy does both, in the order they were drawn:
// the glow over the figure, then the blur over that. The organ glow is not here: its lay is a quad inside the organs' pass, behind the vessels.
export const COMPOSITE_FS = /* glsl */ `
uniform sampler2D tDiffuse;
uniform sampler2D tGlowBlur;   // the glow's blurred mask (premultiplied colour, weight), glow-fx.ts
uniform sampler2D tGlowMask;   // its sharp mask
uniform sampler2D tDofBlur;    // the depth of field's half-size gather (colour, circle), post-dof.ts
uniform vec2 on;               // x: the glow, y: the blur
varying vec2 vUv;
${GLOW_LAY_GLSL}
void main() {
  vec3 c = texture2D(tDiffuse, vUv).xyz;
  if (on.x > 0.5) {
    vec4 g = texture2D(tGlowBlur, vUv);
    float a = glowLayAlpha(g, texture2D(tGlowMask, vUv).a);
    if (a > 0.0) c = mix(c, clamp(glowLayColour(g), 0.0, 1.0), min(a, 1.0));   // (clamped as the target's 8 bits clamped the lay's colour and the blender its alpha)
  }
  if (on.y > 0.5) {
    vec4 b = texture2D(tDofBlur, vUv);
    float w = smoothstep(${DOF_MIX_FROM.toFixed(1)}, ${DOF_MIX_TO.toFixed(1)}, b.a);
    if (w > 0.0) c = mix(c, b.rgb, w);
  }
  gl_FragColor = vec4(c, 1.0);
}`;

/** What the copy folds in this frame (`PostAA.resolve`): the glow's two textures after its `prepare`, the depth of field's gather after its `blur`. */
export type Folded = { glow?: { blur: Texture; mask: Texture } | null; dof?: Texture | null };

/** What `PostAA.target` asks of the renderer: the size of its drawing buffer and (when it can say) how many samples a multisampled target may have. */
export type AaRenderer = Pick<WebGLRenderer, 'getDrawingBufferSize'> & { capabilities?: { maxSamples?: number } };

export class PostAA {
  private mode: AaMode;
  /** The FXAA program (the fallback resolve). */
  readonly material: ShaderMaterial;
  /** The plain copy program (MSAA's resolve, and FXAA's own fallback). */
  readonly copyMaterial: ShaderMaterial;
  /** The copy with the glow and the blur folded in (COMPOSITE_FS): drawn in place of the copy on a frame that has either. */
  readonly compositeMaterial: ShaderMaterial;
  private compositeFailed = false;
  private readonly quad = new Scene();
  private readonly cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly mesh: Mesh;
  private rt: WebGLRenderTarget | null = null;
  private readonly size = new Vector2();
  private fxaaFailed = false;
  private copyFailed = false;
  /** Whether the target now carries a depth texture (the depth of field reads it: post-dof.ts). */
  private rtDepth = false;
  /** The samples the target has now (0: none). */
  private rtSamples = 0;
  /** Told when even the plain copy was refused: the stage makes the canvas again with a depth buffer and a stencil (Stage.tsx). */
  onDirect: (() => void) | null = null;
  /** Depth of field for the dive (desktop only, its own switch); it has no cost, and the target no depth texture, unless it is wanted. */
  readonly dof: PostDof;

  constructor(mode: AaMode = aaMode(), dof: PostDof = new PostDof()) {
    this.mode = mode;
    this.dof = dof;
    this.material = new ShaderMaterial({
      name: 'post aa', vertexShader: AA_VS, fragmentShader: AA_FS, depthTest: false, depthWrite: false,
      uniforms: { tDiffuse: { value: null }, resolution: { value: new Vector2(1, 1) } },
    });
    this.copyMaterial = new ShaderMaterial({
      name: 'post copy', vertexShader: AA_VS, fragmentShader: COPY_FS, depthTest: false, depthWrite: false,
      uniforms: { tDiffuse: { value: null } },
    });
    this.compositeMaterial = new ShaderMaterial({
      name: 'post composite', vertexShader: AA_VS, fragmentShader: COMPOSITE_FS, depthTest: false, depthWrite: false,
      uniforms: { tDiffuse: { value: null }, tGlowBlur: { value: null }, tGlowMask: { value: null }, tDofBlur: { value: null }, on: { value: new Vector2(0, 0) } },
    });
    // (a refused composite: the glow and the blur are drawn into the target as before, `folds` false)
    this.compositeMaterial.userData.onFail = () => { this.compositeFailed = true; };
    // a failure the driver reports on either program is told here by the shader guard (scene/gl/shader-guard.ts `extras`)
    this.material.userData.onFail = () => { this.fxaaFailed = true; };
    this.copyMaterial.userData.onFail = () => { this.copyFailed = true; this.free(); this.onDirect?.(); };
    this.mesh = new Mesh(new PlaneGeometry(2, 2), this.copyMaterial);
    this.mesh.frustumCulled = false;
    this.quad.add(this.mesh);
  }

  /**
   * Both programs of the pass: the shader guard watches both, and Stage compiles both under the splash (a device with no samples, or a refused program, falls to the
   * other without a compile in the frame).
   */
  get materials(): ShaderMaterial[] { return [this.material, this.copyMaterial, this.compositeMaterial]; }

  /** Whether the next frame goes through the pass (a target, then a resolve onto the canvas). */
  get on(): boolean { return this.mode !== 'off' && !this.copyFailed; }
  /** ?perf's Bench takes edge smoothing away for a step: no samples, no filter; the target keeps its depth and stencil and goes to the canvas by the plain copy. */
  unsampled = false;
  /** The inspector's switch (`?inspect`): the pass on ('msaa') or off, live. 'fxaa' is a side-by-side for the address, so it is not offered here. */
  setMode(m: 'msaa' | 'off'): void { if (this.mode === m) return; this.mode = m; if (!this.on) this.free(); }
  get aaMode(): AaMode { return this.mode; }
  /** The pass's resolve program was refused (FXAA's): the figure keeps drawing into its target and the plain copy takes it to the canvas. */
  fail(): void { this.fxaaFailed = true; }

  /** The samples the target gets on this renderer: MSAA_SAMPLES (or what it offers, if less), 0 when the mode is not msaa or the device offers fewer than 2. */
  samplesFor(gl: AaRenderer): number {
    if (this.mode !== 'msaa' || this.unsampled) return 0;
    const max = gl.capabilities?.maxSamples ?? MSAA_SAMPLES;
    const n = Math.min(MSAA_SAMPLES, Math.floor(max));
    return n >= 2 ? n : 0;
  }
  /** The program that takes the target to the canvas: FXAA when that is the asked mode, or MSAA could not be had (and the driver took the program); the plain copy otherwise. */
  private resolver(samples: number): ShaderMaterial {
    return !this.unsampled && (this.mode === 'fxaa' || (this.mode === 'msaa' && samples === 0)) && !this.fxaaFailed ? this.material : this.copyMaterial;
  }
  /** Whether this frame's copy can take the glow and the blur (`resolve` with `Folded`): the target goes to the canvas by the plain copy (MSAA, or the copy as FXAA's fallback) and the
   *  composite program was not refused. Under FXAA the filter must see the glow and the blur, so they are drawn into the target first, as before. */
  get folds(): boolean { return this.on && !!this.rt && this.resolver(this.rtSamples) === this.copyMaterial && !this.compositeFailed; }
  /** What is drawing the edges now, for `?perf` and the tests: `aa` ('MSAA 4x', 'FXAA', 'none'), the target's size and its samples. */
  describe(): { aa: string; samples: number; width: number; height: number } {
    const samples = this.rtSamples, w = this.rt?.width ?? 0, h = this.rt?.height ?? 0;
    if (!this.on) return { aa: 'none', samples: 0, width: w, height: h };
    if (this.mode === 'msaa' && samples >= 2) return { aa: `MSAA ${samples}x`, samples, width: w, height: h };
    return { aa: this.resolver(samples) === this.material ? 'FXAA' : 'none', samples: 0, width: w, height: h };
  }

  /** The texture the scene is to be drawn into, the size of the canvas's drawing buffer; made again when that size (or its samples, or its depth texture) changes. Null when the pass is not on. */
  target(gl: AaRenderer): WebGLRenderTarget | null {
    if (!this.on) return null;
    gl.getDrawingBufferSize(this.size);
    const w = Math.max(1, Math.floor(this.size.x)), h = Math.max(1, Math.floor(this.size.y));
    const depth = this.dof.wants, samples = this.samplesFor(gl);
    if (!this.rt || this.rt.width !== w || this.rt.height !== h || this.rtDepth !== depth || this.rtSamples !== samples) {
      this.free();
      this.rtDepth = depth; this.rtSamples = samples;
      // (a stencil with the depth: the vessels' outlines mark it so each pass inks a pixel once, vessels/vessel-object.ts hullMat.
      // The passes of the figure draw into this target without a resolve between
      // them (drawUnresolved) and each clears and refills the depth, so the multisampled depth is never read after a resolve. Without the depth of field nobody reads the depth or the stencil
      // after the passes either, so the resolve leaves them out (each resolve is one blit per draw call into the target, and the depth and stencil are the dearer half of it) and the
      // multisampled depth is not stored after it (`storeMultisampledDepthBuffer`: three 0.187 acts on it only where the browser has `invalidateFramebuffer` to use it, today the Oculus one; it is
      // a no-op on Safari. With the depth of field on, the depth texture is what the blur reads: kept as it was.)
      this.rt = new WebGLRenderTarget(w, h, { depthBuffer: true, stencilBuffer: true, minFilter: LinearFilter, magFilter: LinearFilter, generateMipmaps: false, samples,
        resolveDepthBuffer: depth, resolveStencilBuffer: depth, storeMultisampledDepthBuffer: depth,
        depthTexture: depth ? this.dof.makeDepth(w, h) : null });   // (a depth texture in place of the depth buffer only when the depth of field wants it)
      (this.material.uniforms.resolution!.value as Vector2).set(1 / w, 1 / h);
    }
    return this.rt;
  }

  /** The pass: the texture the scene was drawn into, taken onto the canvas. Call with the render target already back on the canvas. */
  resolve(gl: Pick<WebGLRenderer, 'render'>, fold?: Folded): void {
    if (!this.rt) return;
    const glow = fold?.glow ?? null, dof = fold?.dof ?? null;
    const m = (glow || dof) && this.folds ? this.compositeMaterial : this.resolver(this.rtSamples);
    if (m === this.compositeMaterial) {
      const u = m.uniforms;
      u.tGlowBlur!.value = glow?.blur ?? this.rt.texture; u.tGlowMask!.value = glow?.mask ?? this.rt.texture; u.tDofBlur!.value = dof ?? this.rt.texture;
      (u.on!.value as Vector2).set(glow ? 1 : 0, dof ? 1 : 0);
    }
    m.uniforms.tDiffuse!.value = this.rt.texture;
    this.mesh.material = m;
    gl.render(this.quad, this.cam);
  }

  /** ?perf's Bench has the target made again at the next frame, as it is: it tells a slow surface from the cost of its samples. */
  renew(): void { this.free(); }

  private free(): void { this.rt?.depthTexture?.dispose(); this.rt?.dispose(); this.rt = null; this.rtSamples = 0; }
  dispose(): void { this.free(); this.dof.dispose(); }
}
