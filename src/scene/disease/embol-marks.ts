// The ring and X on an embolized vessel (docs/approved/embolized-vessel.md; his pick H1c, 29 Nov 2026): a plain red ring with a small X in it, the ground inside, no casing, no halo, no
// glow. One camera-facing quad per
// collateral that can be embolized, drawn by the GPU in the figure's own units (as the scope ring is: scope-ring.ts), so it keeps its size against the vessel at every zoom and turn. It
// stands at the middle of the vessel's
// course and comes in with the vessel's thinning (embolized.ts EmbolTracks), never as a pop. The ring is RING_K times the vessel's open radius; its line is the larger of 3 px and 0.16 of
// its radius; the X's arms reach RING_X of the radius.
import { FAINT_ONLY_LAYER, ORDER, VESSEL_LAYER } from '../compositor.ts';
import { Color, Group, Mesh, PlaneGeometry, ShaderMaterial, Vector2, Vector3 } from 'three';
import { RING_VS } from './scope-ring.ts';
import type { CelShared } from '../materials/cel.ts';
/** The quad's vertex stage: the scope ring's (a camera-facing quad in the figure's units). */
export const EMBOL_VS = RING_VS;
/** The label-sized mark's vertex stage (the removed spleen's): the quad is laid in the screen, in device pixels,
 *  round the centre's projection, so the mark keeps its size at every zoom, as a label does. */
export const EMBOL_SCREEN_VS = /* glsl */ `
uniform vec3 uC;
uniform float uHalf;
uniform vec2 uRes;
varying vec2 vP;
void main() {
  vP = position.xy * uHalf;   // (device pixels from the centre, x right, y up)
  vec4 c = projectionMatrix * viewMatrix * modelMatrix * vec4(uC, 1.0);
  c.xy += vP * 2.0 / uRes * c.w;
  gl_Position = c;
}`;
import { UNITS_PER_SCENE as U } from '../figure-frame.ts';
import { rawColor } from '../materials/cel.ts';
import { LOOKS, type LookId } from '../../looks/looks.ts';
import { NETWORK } from '../vessels/network.ts';
import { RING_K, RING_X, RING_LINE_K } from '../vessels/embolized.ts';

/** The quad's half side as a multiple of the ring's radius: the ring and its line, with room for the smoothing. */
const HALF_K = 1.4;
/** The removed spleen's mark: its id, and the most its ring's line may be (device pixels). */
export const SPLEEN_MARK = 'spleen';
/** The removed spleen's mark is a label's size: the ring's radius and its line, in CSS pixels
 *  (Mohammad, 8 Dec 2026: "gigantic; make it smaller and shouldn't really be zoomable, it's like a label"). */
export const SPLEEN_RING_CSS = 8, SPLEEN_LINE_CSS = 1.6;
const f1 = (n: number): string => (Number.isInteger(n) ? `${n}.0` : String(n));

export const EMBOL_FS = /* glsl */ `
uniform float uR;
uniform float uFill;    // 1: the ground inside the ring (a vessel's); 0: the ring is open to what lies under it (the removed spleen's, so its thinning fill shows through)
uniform float uCapPx;   // the line's most, in device pixels (a vessel's: none; the spleen's ring is large, so its line stays a ring's line, not a band)
uniform float uAlpha;
uniform vec3 uRed;
uniform vec3 uGround;
varying vec2 vP;
float cover(float d, float px) { return 1.0 - smoothstep(-0.5 * px, 0.5 * px, d); }
float segD(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)); }
void main() {
  vec2 p = vP;
  float px = max(fwidth(p.x), 1e-4);
  float lw = min(max(3.0, (uR / px) * 0.16), uCapPx) * ${f1(RING_LINE_K)} * px;   // the line's width in units: 3 px, or 0.16 of the ring's radius when that is more
  float xs = uR * ${f1(RING_X)};
  float ring = abs(length(p) - uR) - 0.5 * lw;
  float x = min(segD(p, vec2(-xs, -xs), vec2(xs, xs)), segD(p, vec2(-xs, xs), vec2(xs, -xs))) - 0.5 * lw;
  float mark = min(ring, x);
  // paint order: the ground inside the ring, then the ring and the X in the look's red
  vec3 col = uGround;
  float a = cover(length(p) - uR, px) * uFill;
  float m = cover(mark, px);
  col = mix(col, uRed, m); a = max(a, m);
  if (a * uAlpha < 0.003) discard;
  gl_FragColor = vec4(col, a * uAlpha);
}`;

interface Mark { id: string; mesh: Mesh; mat: ShaderMaterial; k: number }
/** Where a vessel's mark stands: the middle of its course, by length (figure units). */
export function midOf(pts: readonly (readonly number[])[]): [number, number, number] {
  let total = 0; const cum = [0];
  for (let i = 1; i < pts.length; i++) { total += Math.hypot(pts[i]![0]! - pts[i - 1]![0]!, pts[i]![1]! - pts[i - 1]![1]!, (pts[i]![2] ?? 0) - (pts[i - 1]![2] ?? 0)); cum.push(total); }
  let i = 1; while (i < pts.length - 1 && cum[i]! < total / 2) i++;
  const w = (total / 2 - cum[i - 1]!) / ((cum[i]! - cum[i - 1]!) || 1), a = pts[i - 1]!, b = pts[i]!;
  return [a[0]! + (b[0]! - a[0]!) * w, a[1]! + (b[1]! - a[1]!) * w, (a[2] ?? 0) + ((b[2] ?? 0) - (a[2] ?? 0)) * w];
}

export class EmbolMarks {
  readonly group = new Group();
  private marks: Mark[] = [];
  private fade = 1;
  private look: LookId = 'light';
  /** the drawing buffer's size in device pixels (the label-sized mark is laid in it) */
  private res: { value: Vector2 } = { value: new Vector2(1, 1) };
  bindShared(shared: CelShared): void { this.res = shared.res; }
  constructor() {
    for (const v of NETWORK) {
      if (v.kind !== 'collateral' || v.feeder || v.pts.length < 2) continue;
      this.add(v.id, midOf(v.pts), v.radius * U * RING_K, 1e9);   // (figure units: the open vessel's radius times the ring's size)
    }
    this.applyLook('light');
  }
  /** One mark: its place (figure units), the ring's radius and the most its line may be, in device pixels. The one builder for a vessel's and the removed spleen's (same shader, same look). */
  private add(id: string, c: readonly number[], r: number, capPx: number, fill = capPx > 1e8, screen = false): Mark {
    const mat = new ShaderMaterial({ name: 'embolized ring', vertexShader: screen ? EMBOL_SCREEN_VS : EMBOL_VS,
      fragmentShader: EMBOL_FS, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
      uniforms: {
        uC: { value: new Vector3(c[0], c[1], c[2]) }, uHalf: { value: r * HALF_K }, uR: { value: r }, uCapPx: { value: capPx }, uFill: { value: fill ? 1 : 0 },
        uAlpha: { value: 0 }, uRed: { value: new Color() }, uGround: { value: new Color() }, ...(screen ? { uRes: this.res } : {}),
      } });
    const mesh = new Mesh(new PlaneGeometry(2, 2), mat);
    mesh.frustumCulled = false; mesh.renderOrder = ORDER.marks;
    this.group.add(mesh);
    mesh.raycast = () => undefined;   // (a mark is never picked: its quad is two units wide at the origin, only its shader's ring is drawn)
    mesh.layers.set(FAINT_ONLY_LAYER);
    const m: Mark = { id, mesh, mat, k: 0 };
    this.marks.push(m);
    return m;
  }
  /** The removed spleen's ring and X (Mohammad, 8 Dec 2026: "when it's removed, I want the same red (X) we use on blood vessels"):
   *  the same mark, on the organ's middle, `k` 0..1 as far as it has gone. `at` is the organ's centre and its ring's radius in
   *  figure units; null while the organ is not built. */
  setSpleen(at: { c: readonly number[] } | null, k: number): void {
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, r = SPLEEN_RING_CSS * dpr, cap = SPLEEN_LINE_CSS * dpr;
    let m = this.marks.find((x) => x.id === SPLEEN_MARK);
    if (!m && at) { m = this.add(SPLEEN_MARK, at.c, r, cap, false, true); this.applyLook(this.look); }
    if (!m) return;
    if (at) (m.mat.uniforms.uC!.value as Vector3).set(at.c[0]!, at.c[1]!, at.c[2]!);
    m.mat.uniforms.uR!.value = r; m.mat.uniforms.uHalf!.value = r * HALF_K; m.mat.uniforms.uCapPx!.value = cap;
    m.k = k; this.sync();
  }
  applyLook(look: LookId): void {
    this.look = look;
    const l = LOOKS[look];
    for (const m of this.marks) { rawColor(l.danger, m.mat.uniforms.uRed!.value as Color); rawColor(l.bg, m.mat.uniforms.uGround!.value as Color); }
  }
  /** The body's dissolve (the dive, the Circuit): 1 whole. */
  setFade(f: number): void { this.fade = f; this.sync(); }
  /** How far each vessel has come to its embolized look (EmbolTracks.k). */
  setReach(src: { k(id: string): number }): void { for (const m of this.marks) if (m.id !== SPLEEN_MARK) m.k = src.k(m.id);
    this.sync(); }
  private sync(): void {
    for (const m of this.marks) {
      const a = m.k * this.fade;
      const vis = a > 0.003;
      // (a mark is on the vessels' pass only while it shows; off it, it stays in the graph on the layer nothing is drawn from, so its program is still held and warmed)
      if (vis !== m.mesh.layers.isEnabled(VESSEL_LAYER)) m.mesh.layers.set(vis ? VESSEL_LAYER : FAINT_ONLY_LAYER);
      if (m.mat.uniforms.uAlpha!.value !== a) m.mat.uniforms.uAlpha!.value = a;
    }
  }
  /** What is drawn, for the tests: each mark's id, alpha and whether it shows. */
  state(): { id: string; alpha: number; visible: boolean }[] {
    return this.marks.map((m) => ({ id: m.id, alpha: m.mat.uniforms.uAlpha!.value as number, visible: m.mesh.layers.isEnabled(VESSEL_LAYER) }));
  }
  dispose(): void { for (const m of this.marks) { m.mesh.geometry.dispose(); m.mat.dispose(); } }
}
