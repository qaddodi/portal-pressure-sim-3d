// Depth of field for the dive into the lobule and the sinusoid (depth upgrade 4; owner, 19 Nov 2026: a deliberate step beyond the base figure, desktop only, behind Settings > Figure depth).
// Inside the liver the camera is a few lobule radii from a thin slab, and a lens would keep that slab sharp and let what stands off it (the field's far side when the
// camera is tilted, a vessel standing up from the plate) fall out of focus. Cheap and bounded, and zero when it is not wanted:
//   - ONLY on a laptop or desktop (dofAllowed: a fine pointer, hover, a window 900 CSS px wide or more, not an iPad in Mac clothes), never with reduced motion, never with the
//     switch off, never in Circuit. A phone or an iPad therefore never makes the depth texture, the half-size target or either program: its frame is exactly the FXAA frame.
//   - its strength is a function of the camera's distance to the place dived to (dofShare), 0 from the distance the body has gone (DIVE_IN) and 1 once the lobule is framed, so
//     the way in and the way out are one picture run both ways and nothing pops. At 0 the pass is not drawn at all.
//   - the scene is drawn into post-aa.ts's texture, which for this switch also carries a depth texture; the pass reads it.
//     PASS 0 (half size, only while a blur is drawn): the picture copied into a half-size texture that keeps its MIP CHAIN. Every tap of the gather reads the mip level its spacing asks for, so each tap is itself
//     an averaged patch of the picture and the ten-odd taps blend into one smooth disc. (Before, the taps were single texels turned by a per-pixel random angle: ten points of a disc, a different ten at every
//     pixel, which is a speckled, grainy blur: Mohammad 20 Nov 2026, iPhone. A fixed pattern would ghost instead of speckle. Pre-filtered taps do neither.)
//     PASS 1 (half size): per pixel the circle of confusion of its four full-size texels (the lobule's plates, the neighbour field and the sinusoid's tissue write no depth, so a
//     pixel with none is taken to lie on the plane through the focus, facing the camera's own +z as those planes do: planeUniform); a pixel in focus costs 5 reads and stops there; a blurred one
//     gathers TAPS golden-angle taps over its disc, each tap weighted by its OWN circle (a tap in focus never reaches into a blurred pixel and a blurred tap never smears
//     over a crisp one: the cel look's ink lines do not bloom). Its alpha carries the smallest circle of the four texels.
//     PASS 2 (full size): the blur blended over the picture by that alpha (a pixel whose texels are in focus has alpha 0 and is not touched at all: `discard`).
//   - between the two passes of scene.ts the depth is not cleared while the pass runs (the vessels' pass draws nothing once the body has gone), so the depth the pass reads is the figure's.
//   - the programs fail soft like FXAA's: a driver that refuses one turns the pass off for good (userData.onFail through the shader guard) and the figure is drawn as it was.
import { type Texture, DepthTexture, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, NoBlending, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, UnsignedInt248Type, DepthStencilFormat, Vector2, Vector3, Vector4, WebGLRenderTarget, type PerspectiveCamera, type WebGLRenderer } from 'three';
import { LOBULE_SCALE, SIN_SCALE } from './lobule/frames.ts';
import { LOBULE_T } from './lobule/shots.ts';
import { useSettings } from '../state/settings.ts';
import { reduced, reducedMql } from '../shared/a11y/motion.ts';

// ---- who gets it ---------------------------------------------------------------------------------------------------------------------------------------------

/** What `dofAllowed` asks of the device. `coarsePointer`: the primary pointer is a finger; `hover`: the primary input can hover; `width`: the window's CSS px; `touchMac`: an iPad that says it is a Mac. */
export interface DofEnv { coarsePointer: boolean; hover: boolean; width: number; reducedMotion: boolean; touchMac: boolean }
/** The narrowest window that counts as a laptop or desktop (CSS px). */
export const DOF_MIN_WIDTH = 900;
/** A laptop or desktop with its motion not reduced: no coarse pointer, a pointer that hovers, a window of DOF_MIN_WIDTH or more, not an iPad (an iPadOS Safari says "Mac" and has touch points). */
export function dofAllowed(e: DofEnv): boolean {
  return !e.reducedMotion && !e.coarsePointer && e.hover && !e.touchMac && e.width >= DOF_MIN_WIDTH;
}
/** The device's answers now (null off the browser, where nothing is drawn). */
export function dofEnv(): DofEnv | null {
  if (typeof window === 'undefined' || typeof matchMedia !== 'function') return null;
  const q = (s: string) => { try { return matchMedia(s).matches; } catch { return false; } };
  const nav = typeof navigator === 'undefined' ? null : navigator;
  return { coarsePointer: q('(pointer: coarse)'), hover: q('(hover: hover)'), width: window.innerWidth, reducedMotion: reduced(), touchMac: !!nav && (nav.maxTouchPoints ?? 0) > 1 && /Mac/i.test(nav.platform ?? '') };
}

// ---- how much, and how far out of focus ---------------------------------------------------------------------------------------------------------------------

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The strength (0 off, 1 whole) with the camera `d` scene units from the place dived to, `rest` the distance the lobule is framed at in this room, `edge` the distance the body is gone at (scene.ts DIVE_IN):
 *  whole from the lobule's framing in, fading out to nothing by `edge`, so it is 0 whenever any of the body is drawn (the body's vessels draw in the second pass, which clears depth). Circuit has none. */
export function dofShare(view: 'body' | 'circuit' | 'lobule' | 'sinusoid', d: number, rest: number, edge: number): number {
  if (view === 'circuit' || !(d > 0) || !(edge > 0)) return 0;
  const near = Math.min(rest * 1.3, edge * 0.5);
  return 1 - smooth(near, edge, d);
}

/** The biggest circle of confusion, as a share of the canvas's height (0.5%: 7 px on a 1350 px figure), and the relative depth it takes to reach it. */
export const DOF_MAX_FRAC = 0.005, DOF_SPAN = 0.35;
/** The half thickness kept sharp either side of the focus (scene units): the lobule's slab with a margin for its vessels, and the sinusoid's own. */
export const DOF_SLAB_LOBULE = 0.75 * LOBULE_T * LOBULE_SCALE, DOF_SLAB_SINUSOID = 1.0 * SIN_SCALE;
/** The focus band's biggest circle, as a share of the picture's height (2%: about 34 px on an iPhone's 1688 px). */
export const DOF_BAND_FRAC = 0.02;
/** The least run (a share of the picture's height) the band takes from sharp to its biggest circle, whatever the world's own run is on screen.
 *  The run is a length in the scene, so a close zoom or a wide screen could push most of it past the picture's edge and leave a wall of blur
 *  at the sharp band's end (Mohammad 2 Dec 2026: "the far away blur in the sinusoid view, the change is abrupt"). */
export const DOF_BAND_RUN_MIN = 0.2;
/** The blur's rise from the sharp band to its biggest circle, over `t` (0 at the band's edge .. 1 at the run's end): an ease in AND out, no slope at the edge,
 *  so the blur grows from nothing. It used to ease OUT, `t * (2 - t)`, which starts at twice the average slope and reads as a line where sharp turns blurred.
 *  The gather's `bandCoc` is this, line for line. */
export const bandEase = (t: number): number => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };
/** How much of the half-size blur is laid over the picture, for the gather's alpha `a` (the circle over the biggest circle, 0 .. 1): from none, so no step where
 *  the blur starts (it used to wait until `a` = 0.1, then rise to whole by 0.5). The half-size copy is a touch softer than the full-size picture even with no
 *  circle at all, so it is eased in from nothing rather than switched on. The mix shader's `smoothstep(DOF_MIX_FROM, DOF_MIX_TO, a)` is `mixWeight`. */
export const DOF_MIX_FROM = 0, DOF_MIX_TO = 0.5;
export const mixWeight = (a: number): number => smooth(DOF_MIX_FROM, DOF_MIX_TO, a);
/** The run (px) the band takes from sharp to whole for a world run of `run` px on a picture `h` px high. */
export const bandRunPx = (run: number, h: number): number => Math.max(run, DOF_BAND_RUN_MIN * h, 1);
/** The whole-screen blur of the Anatomy <-> Lobule move, at its peak (the Sinusoid's focus pull holds more, sinusoid3d FOCUS_PEAK, owner 27 Nov). */
export const DOF_DIVE_PEAK = 0.4;
/** The blur over a lobule the move only passes through (Anatomy <-> Sinusoid), at its peak: stronger than the landing dive's
 *  (Mohammad, 27 Nov: "I feel the blur of the lobule should be more pronounced as it's a bit distracting").
 *  A share of the picture's height like the rest (DOF_BAND_FRAC times this: 0.8 % of the height at 0.4, 1.4 % at 0.7,
 *  about 14 px to 24 px on an iPhone's 1688 px): one rule on every screen. The hold blends from one peak to the other
 *  (diveBlur's `hold`), and the sinusoid's own focus pull takes the picture on from it. */
export const DOF_PASS_PEAK = 0.7;
/** The blur strength (0 none .. DOF_DIVE_PEAK) with the camera `d` from the place dived to, `rest` the distance the lobule is framed at, `gone` where the body has dissolved away and `whole` where all of it is drawn:
 *  none at the body's rest and at the lobule's framing, rising smoothly as the body dissolves and peaking where it is gone, then letting go as the neighbours resolve on the way in to the framing. A function of the
 *  distance alone, so zooming out is the same picture run backward and nothing pops (Mohammad 20 Nov 2026: "I like the blur while zooming into a new view, can you add it as we land or leave the lobule?"). */
/** `hold` (0..1) is how far the letting go is held off, for a move that only passes through the lobule (Anatomy <-> Sinusoid, camera/dive.ts passedThrough): at 1 the blur
 *  stays at its peak from where the body is gone all the way in, so the lobule never comes into focus, and the sinusoid's own focus pull takes it over (scene focusNow). */
export function diveBlur(d: number, rest: number, gone: number, whole: number, hold = 0): number {
  const fit = rest * 1.15;
  if (!(d > 0) || !(rest > 0) || !(gone > fit) || !(whole > gone)) return 0;
  const up = smooth(0, 1, Math.log(whole / d) / Math.log(whole / gone));
  const down = 1 - smooth(0, 1, Math.log(gone / d) / Math.log(gone / fit));
  const h = Math.min(1, Math.max(0, hold));
  // (the peak is the landing dive's, and the pass-through's as the hold takes over: the one blend, so a hold easing in or out is never a step)
  return (DOF_DIVE_PEAK + h * (DOF_PASS_PEAK - DOF_DIVE_PEAK)) * up * (down + h * (1 - down));
}
/** The strength the sinusoid's focus band draws at: its own pull `band`, or the dive's whole-screen blur `whole` when that is stronger (0 where no band is drawn). */
export const bandStrength = (band: number, whole: number): number => (band > 0 ? Math.max(band, whole) : 0);
/** The taps of the gather: each reads a pre-filtered mip level (no noise), so a dozen make a smooth disc. */
export const DOF_TAPS = 12;

/** The circle of confusion in pixels at view distance `z` with the focus at `zf` and `slab` kept sharp either side: 0 in focus and whenever `share` is 0, growing with the depth off the slab relative to the distance (a lens),
 *  to `maxPx`. The shader's `cocAt` is this, line for line. */
export function cocPx(z: number, zf: number, slab: number, share: number, maxPx: number, span = DOF_SPAN): number {
  if (!(z > 0) || !(share > 0)) return 0;
  const rel = Math.max(Math.abs(z - zf) - slab, 0) / z;
  return smooth(0, span, rel) * share * maxPx;
}

const _inv = new Matrix4(), _t = new Vector3(), _n = new Vector3(), _q = new Vector4(), _p = new Vector3(), _a = new Vector2(), _b = new Vector2(), _c = new Vector2();
/** The plane through the focus, facing +z of the scene (the lobule's, the field's and the sinusoid's planes face it), as the shader takes it: view distance t = w / dot(xyz, (1, ndc.x, ndc.y)). Returns the focus distance
 *  (the view distance of the target). A view straight on gives xyz = (k, 0, 0): the same distance across the picture. */
export function planeUniform(cam: PerspectiveCamera, target: ArrayLike<number>, out: Vector4): number {
  _inv.copy(cam.matrixWorld).invert();
  _t.set(target[0]!, target[1]!, target[2]!).applyMatrix4(_inv);
  _n.set(0, 0, 1).transformDirection(_inv);
  const k = (x: number, y: number): number => {
    _q.set(x, y, 1, 1).applyMatrix4(cam.projectionMatrixInverse);
    const iw = 1 / _q.w, qx = _q.x * iw, qy = _q.y * iw, qz = _q.z * iw;   // (the point on the far plane; the ray is it over its depth, so its z is -1)
    return (_n.x * qx + _n.y * qy + _n.z * qz) / -qz;
  };
  const k0 = k(0, 0);
  out.set(k0, k(1, 0) - k0, k(0, 1) - k0, _n.dot(_t));
  return -_t.z;
}

// ---- the shaders ----------------------------------------------------------------------------------------------------------------------------------------------

/** The full-screen quad's vertex shader (the same text as the FXAA pass's: post-aa.ts imports this file, so it is not imported back). */
export const DOF_VS = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

// PASS 1, at half size. `plane`, `focus` (x the focus distance, y the slab kept sharp, z the span, w the biggest circle in full-size px), `gate` (x the strength, y the far clip), `proj` (the projection's
// [2][2] and [3][2]: view distance = proj.y / (ndc z + proj.x)). The picture's own numbers are averaged, as the FXAA pass takes them.
export const DOF_GATHER_FS = /* glsl */ `
uniform sampler2D tSrc;   // the picture at half size with its mip chain (pass 0)
uniform sampler2D tDepth;
uniform vec2 texel;
uniform vec2 proj;
uniform vec4 plane;
uniform vec4 focus;
uniform vec2 gate;
// the focus band (the sinusoid: its own lumen and plates sharp, the neighbours and whatever drifts off it out of focus, Mohammad 20 Nov 2026): band.xy the band's unit normal and band.z its
// centre line's offset, in the full-size picture's pixels; bandK x the half width kept sharp, y the run to whole, z the biggest circle (px), w the strength (0: none)
uniform vec4 band;
uniform vec4 bandK;
// and along it (the scene's two ends: never seen to end, Mohammad 20 Nov "don't let me see the end of the sinusoid"): bandA.xy the line's unit direction, z the offset of its middle, bandA.w unused;
// bandAK x the half length kept sharp, y the run to whole (px; 0: none)
uniform vec4 bandA;
uniform vec2 bandAK;
// how far each pixel's blur has eased from ONE level over the whole screen (0) to its own band shape (1): the dive's focus pull is a uniform blur that lets go everywhere at once, never a window that opens
uniform float bandO;
varying vec2 vUv;
#define TAPS ${DOF_TAPS}
float distAt(vec2 uv) {
  float d = texture2D(tDepth, uv).r;
  if (d >= 0.99999) {
    float k = dot(plane.xyz, vec3(1.0, uv * 2.0 - 1.0));
    float t = plane.w / max(k, 1e-6);
    return (k > 1e-4 && t > 0.0 && t < gate.y) ? t : focus.x;
  }
  return proj.y / (d * 2.0 - 1.0 + proj.x);
}
float cocAt(float z) {
  float rel = max(abs(z - focus.x) - focus.y, 0.0) / max(z, 1e-9);
  return smoothstep(0.0, focus.z, rel) * gate.x * focus.w;
}
float bandCoc(vec2 uv) {
  if (bandK.w <= 0.0) return 0.0;
  vec2 p = uv / texel;
  float d = abs(dot(band.xy, p) - band.z);
  // (eases in and out, bandEase: the blur grows from nothing past the sharp band, no line where it starts)
  float t = clamp((d - bandK.x) / max(bandK.y, 1e-3), 0.0, 1.0), k = t * t * (3.0 - 2.0 * t);
  if (bandAK.y > 0.0) k = max(k, smoothstep(bandAK.x, bandAK.x + bandAK.y, abs(dot(bandA.xy, p) - bandA.z)));
  return mix(1.0, k, bandO) * bandK.z * bandK.w;
}
float cocOf(vec2 uv) { return max(gate.x > 0.0 ? cocAt(distAt(uv)) : 0.0, bandCoc(uv)); }
void main() {
  vec2 h = texel * 0.5;
  float c0 = cocOf(vUv + vec2(-h.x, -h.y));
  float c1 = cocOf(vUv + vec2(h.x, -h.y));
  float c2 = cocOf(vUv + vec2(-h.x, h.y));
  float c3 = cocOf(vUv + vec2(h.x, h.y));
  float cMax = max(max(c0, c1), max(c2, c3));
  float cMin = min(min(c0, c1), min(c2, c3));
  vec3 mid = textureLod(tSrc, vUv, 0.0).rgb;
  if (cMax < 0.25) { gl_FragColor = vec4(mid, 0.0); return; }
  float radius = 0.25 * (c0 + c1 + c2 + c3);
  // the mip level whose texel is about the spacing between neighbouring taps (the disc's area over its taps, in half-size texels, a little over so the patches overlap): no tap is a lone texel
  float lod = log2(max(1.0, 1.1 * radius / sqrt(float(TAPS))));
  vec3 sum = textureLod(tSrc, vUv, lod).rgb;
  float weight = 1.0;
  for (int i = 0; i < TAPS; i++) {
    float f = float(i) + 0.5;
    float ang = f * 2.3999632;
    vec2 off = vec2(cos(ang), sin(ang)) * (sqrt(f / float(TAPS)) * radius);
    vec2 uv = vUv + off * texel;
    float w = clamp(cocOf(uv) - length(off) + 1.0, 0.0, 1.0);
    sum += textureLod(tSrc, uv, lod).rgb * w;
    weight += w;
  }
  gl_FragColor = vec4(sum / weight, clamp(cMin / max(max(focus.w * gate.x, bandK.z * bandK.w), 1e-3), 0.0, 1.0));
}`;

// PASS 0, at half size: the picture copied (a linear read at the half-size pixel's corner is the mean of its four texels), after which the target's mip chain is built.
export const DOF_COPY_FS = /* glsl */ `
uniform sampler2D tFrom;
varying vec2 vUv;
void main() { gl_FragColor = vec4(texture2D(tFrom, vUv).rgb, 1.0); }`;

// PASS 2, at full size, blended over the picture (SRC_ALPHA, ONE_MINUS_SRC_ALPHA): the blur where its texels are all out of focus.
export const DOF_MIX_FS = /* glsl */ `
uniform sampler2D tBlur;
varying vec2 vUv;
void main() {
  vec4 b = texture2D(tBlur, vUv);
  float w = smoothstep(${DOF_MIX_FROM.toFixed(1)}, ${DOF_MIX_TO.toFixed(1)}, b.a);   // (mixWeight: from none, so the blur's start is never a step)
  if (w <= 0.0) discard;
  gl_FragColor = vec4(b.rgb, w);
}`;

// ---- the pass ---------------------------------------------------------------------------------------------------------------------------------------------------

export class PostDof {
  readonly gather: ShaderMaterial;
  readonly mix: ShaderMaterial;
  readonly copy: ShaderMaterial;
  private readonly gatherScene = new Scene();
  private readonly mixScene = new Scene();
  private readonly copyScene = new Scene();
  private readonly cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private half: WebGLRenderTarget | null = null;
  private src: WebGLRenderTarget | null = null;
  private failed = false;
  private env: DofEnv | null;
  private readonly enabled: () => boolean;
  private readonly size = new Vector2();
  private off: (() => void) | null = null;
  /** The strength the last `frame` worked out (0: the pass is not drawn). */
  share = 0;

  constructor(enabled: () => boolean = () => useSettings.getState().dof, env: DofEnv | null = dofEnv()) {
    this.enabled = enabled;
    this.env = env;
    const uniforms = {
      tSrc: { value: null }, tDepth: { value: null }, texel: { value: new Vector2(1, 1) }, proj: { value: new Vector2(-1, -1) },
      plane: { value: new Vector4(1, 0, 0, 1) }, focus: { value: new Vector4(1, 0, DOF_SPAN, 1) }, gate: { value: new Vector2(0, 1) },
      band: { value: new Vector4(0, 1, 0, 0) }, bandK: { value: new Vector4(1, 1, 0, 0) }, bandA: { value: new Vector4(1, 0, 0, 0) }, bandAK: { value: new Vector2(0, 0) }, bandO: { value: 1 },
    };
    this.gather = new ShaderMaterial({ name: 'post dof', vertexShader: DOF_VS, fragmentShader: DOF_GATHER_FS, depthTest: false, depthWrite: false, blending: NoBlending, uniforms });
    this.mix = new ShaderMaterial({ name: 'post dof mix', vertexShader: DOF_VS, fragmentShader: DOF_MIX_FS, depthTest: false, depthWrite: false, transparent: true, uniforms: { tBlur: { value: null } } });
    // a failure the driver reports on either program is told here by the shader guard (scene/gl/shader-guard.ts `extras`)
    this.copy = new ShaderMaterial({ name: 'post dof copy', vertexShader: DOF_VS, fragmentShader: DOF_COPY_FS, depthTest: false, depthWrite: false, blending: NoBlending, uniforms: { tFrom: { value: null } } });
    for (const m of [this.gather, this.mix, this.copy]) m.userData.onFail = () => { this.failed = true; };
    const quad = (m: ShaderMaterial, s: Scene) => { const mesh = new Mesh(new PlaneGeometry(2, 2), m); mesh.frustumCulled = false; s.add(mesh); };
    quad(this.gather, this.gatherScene); quad(this.mix, this.mixScene); quad(this.copy, this.copyScene);
    this.watch();
  }

  /** The materials the shader guard lends to the pass (a refused program turns the blur off). */
  get materials(): readonly ShaderMaterial[] { return [this.gather, this.mix, this.copy]; }
  /** Whether the figure's texture carries a depth texture for this pass: a laptop or desktop with the switch on and the programs not refused. On a phone or an iPad it never is. */
  get wants(): boolean { return !this.failed && this.env !== null && dofAllowed(this.env) && this.enabled(); }

  /** The device's answers change with the window and the system's settings; they are read again then (never per frame). */
  private watch(): void {
    if (this.env === null || typeof window === 'undefined') return;
    const again = () => { this.env = dofEnv(); };
    const mqs = [...['(pointer: coarse)', '(hover: hover)'].map((s) => { try { return matchMedia(s); } catch { return null; } }), reducedMql()];
    window.addEventListener('resize', again);
    for (const m of mqs) m?.addEventListener?.('change', again);
    this.off = () => { window.removeEventListener('resize', again); for (const m of mqs) m?.removeEventListener?.('change', again); };
  }

  /** The focus band's strength this frame (0: none). Unlike the depth's, it is wanted on every device (Mohammad tests on an iPhone) and needs no depth texture: it is only the picture blurred by a
   *  circle that grows with the distance from a line on the screen. */
  bandShare = 0;
  /** How far the band's blur has eased from one level over the whole screen (0) to the resting band (1): the dive's focus pull (SinusoidScene3D focusOpen). */
  bandOpen = 1;
  /** One blur of the same strength over the whole screen (the Anatomy <-> Lobule move, diveBlur): the band's machinery with its shape fully eased out (bandO 0), so nothing of it is a window or a side. `h` the picture's height in px, `k` the strength. Returns it. */
  uniformFrame(h: number, k: number): number {
    this.bandShare = 0;
    if (this.failed || !(k > 0) || this.env?.reducedMotion) return 0;
    const u = this.gather.uniforms;
    (u.bandK!.value as Vector4).set(0, 1, DOF_BAND_FRAC * h, k);
    (u.bandAK!.value as Vector2).set(0, 0);
    u.bandO!.value = 0;
    this.bandShare = k;
    return k;
  }
  /** This frame's focus band: `a`, `b` two points on its centre line and `e0`, `e1` a point where the blur starts and one where it is whole (world points), `w`, `h` the picture's size in px,
   *  `k` the strength; `ends`, when given: the middle of the line and a point on it where the blur along it starts and one where it is whole (the scene's two ends, symmetric about the middle). Returns the strength. */
  bandFrame(cam: PerspectiveCamera, a: Vector3, b: Vector3, e0: Vector3, e1: Vector3, w: number, h: number, k: number, ends?: { mid: Vector3; f0: Vector3; f1: Vector3 }): number {
    this.bandShare = 0;
    if (this.failed || !(k > 0) || this.env?.reducedMotion) return 0;
    const px = (v: Vector3, o: Vector2) => { _p.copy(v).project(cam); return o.set((_p.x * 0.5 + 0.5) * w, (_p.y * 0.5 + 0.5) * h); };
    px(a, _a); px(b, _b);
    const dx = _b.x - _a.x, dy = _b.y - _a.y, l = Math.hypot(dx, dy);
    if (!(l > 1e-6)) return 0;
    const nx = -dy / l, ny = dx / l, c = nx * _a.x + ny * _a.y;
    const d0 = Math.abs(nx * px(e0, _c).x + ny * _c.y - c), d1 = Math.abs(nx * px(e1, _c).x + ny * _c.y - c);
    const u = this.gather.uniforms;
    (u.band!.value as Vector4).set(nx, ny, c, 0);
    (u.bandK!.value as Vector4).set(d0, bandRunPx(d1 - d0, h), DOF_BAND_FRAC * h, k);
    if (ends) {
      const tx = dx / l, ty = dy / l, cm = tx * px(ends.mid, _c).x + ty * _c.y;
      const g0 = Math.abs(tx * px(ends.f0, _c).x + ty * _c.y - cm), g1 = Math.abs(tx * px(ends.f1, _c).x + ty * _c.y - cm);
      (u.bandA!.value as Vector4).set(tx, ty, cm, 0); (u.bandAK!.value as Vector2).set(g0, Math.max(g1 - g0, 1));
    } else (u.bandAK!.value as Vector2).set(0, 0);
    u.bandO!.value = Math.min(1, Math.max(0, this.bandOpen));
    this.bandShare = k;
    return k;
  }

  /** One frame's numbers: the strength, and the focus (the camera's target and the plane through it) into the gather's uniforms. `d` is the camera's distance to the place dived to. Returns the strength; 0 costs nothing. */
  frame(view: 'body' | 'circuit' | 'lobule' | 'sinusoid', cam: PerspectiveCamera, target: ArrayLike<number>, d: number, rest: number, edge: number): number {
    this.share = 0;
    (this.gather.uniforms.gate!.value as Vector2).x = 0;
    if (!this.wants) return 0;
    const s = dofShare(view, d, rest, edge);
    if (s <= 0) return 0;
    const u = this.gather.uniforms;
    const zf = planeUniform(cam, target, u.plane!.value as Vector4);
    const e = cam.projectionMatrix.elements;
    (u.proj!.value as Vector2).set(e[10]!, e[14]!);
    (u.focus!.value as Vector4).set(zf, view === 'sinusoid' ? DOF_SLAB_SINUSOID : DOF_SLAB_LOBULE, DOF_SPAN, 1);
    (u.gate!.value as Vector2).set(s, cam.far);
    this.share = s;
    return s;
  }

  /** The two passes, with the scene already drawn into `into` (which carries a depth texture): the blur at half size, then over the picture. Leaves `into` as the render target; the caller puts the canvas back. */
  run(gl: Pick<WebGLRenderer, 'render' | 'setRenderTarget'>, into: WebGLRenderTarget): void {
    const t = this.blur(gl, into);
    if (!t) return;
    this.mix.uniforms.tBlur!.value = t;
    gl.setRenderTarget(into);
    gl.render(this.mixScene, this.cam);
  }

  /** The blur alone (pass 0 and the gather), with the scene already drawn into `into`: the half-size picture whose alpha is each pixel's circle, for the canvas's copy to lay over the
   *  picture (post-aa.ts COMPOSITE_FS, Mohammad's pick 1A, 10 Dec 2026) in place of the mix into the 4x target. Null when nothing is blurred this frame or a program was refused. */
  blur(gl: Pick<WebGLRenderer, 'render' | 'setRenderTarget'>, into: WebGLRenderTarget): Texture | null {
    if (this.failed || (this.share <= 0 || !into.depthTexture) && this.bandShare <= 0) return null;
    // (the depth's part only with a depth texture; the band's on its own otherwise)
    if (!into.depthTexture) (this.gather.uniforms.gate!.value as Vector2).x = 0;
    if (this.bandShare <= 0) (this.gather.uniforms.bandK!.value as Vector4).w = 0;
    const hw = Math.max(1, Math.ceil(into.width / 2)), hh = Math.max(1, Math.ceil(into.height / 2));
    if (!this.half || this.half.width !== hw || this.half.height !== hh) {
      this.half?.dispose(); this.src?.dispose();
      this.half = new WebGLRenderTarget(hw, hh, { depthBuffer: false, stencilBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter, generateMipmaps: false, samples: 0 });
      this.src = new WebGLRenderTarget(hw, hh, { depthBuffer: false, stencilBuffer: false, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true, samples: 0 });
    }
    // pass 0: the picture at half size, its mip chain built when this render ends
    this.copy.uniforms.tFrom!.value = into.texture;
    gl.setRenderTarget(this.src!);
    gl.render(this.copyScene, this.cam);
    if (this.failed) return null;
    const u = this.gather.uniforms;
    u.tSrc!.value = this.src!.texture; u.tDepth!.value = into.depthTexture;
    (u.texel!.value as Vector2).set(1 / into.width, 1 / into.height);
    (u.focus!.value as Vector4).w = DOF_MAX_FRAC * into.height;
    gl.setRenderTarget(this.half);
    gl.render(this.gatherScene, this.cam);
    if (this.failed) return null;   // (a refused gather: nothing is mixed in, the picture stays as drawn)
    return this.half!.texture;
  }

  /** The depth texture the figure's target carries when the pass wants one (post-aa.ts). */
  makeDepth(w: number, h: number): DepthTexture {
    return new DepthTexture(w, h, UnsignedInt248Type, undefined, undefined, undefined, undefined, undefined, undefined, DepthStencilFormat);
  }

  dispose(): void { this.half?.dispose(); this.half = null; this.src?.dispose(); this.src = null; this.off?.(); this.off = null; }
}
