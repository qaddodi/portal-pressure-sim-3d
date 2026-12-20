// The mark on the lobule's selected part (original draws it through the vessel layer's F_SEL flag: the selection's vessels bright, the rest at 0.55). The tap-anything card says what was tapped; this
// shows it: a halo of the part's own shape under it, in the look's highlight colour, that fades in and out and, along a vessel, thins out toward both ends (the same way a vein's highlight in the anatomy does).
// The shapes are pure (lobule radii, y down) so the tests build them in node; the mesh is the only part that needs three.
import { builtInTone, rawColor } from '../materials/cel.ts';
import { ORDER } from '../compositor.ts';
import { BufferGeometry, Color, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, PlaneGeometry, ShaderMaterial, Vector2, Vector4 } from 'three';
import { gate } from '../gate.ts';
import { LOOKS, type LookId } from '../../looks/looks.ts';
import { lookColours } from './lz-colours.ts';
import type { LobuleHit, PickTube } from './pick.ts';
import { UNIT_CLIPS, type LobuleNet, type P2, type UnitShape, type UnitP } from './geometry.ts';
import { PLATE_Z, type LobClipUniforms } from './plate.ts';
import { LOBULE_R, lobuleToScene } from './shots.ts';

/** One polyline of the mark: its width across (lobule radii), whether it closes on itself, and whether it thins toward its ends. */
export interface MarkLine { pts: P2[]; w: number; closed: boolean; fade: boolean }
export interface MarkEnv { net: LobuleNet; tubes: readonly PickTube[]; cvRadius: number; septU: number; radius(t: PickTube, i: number): number }

const circle = (c: P2, r: number, n = 48): P2[] => Array.from({ length: n }, (_, i) => [c[0] + r * Math.cos((i / n) * 2 * Math.PI), c[1] + r * Math.sin((i / n) * 2 * Math.PI)] as P2);
const RING_W = 0.022, PAD = 0.014;

/** What to draw round the hit part, or [] when the part has no shape to mark (nothing hit). */
export function markShapes(hit: LobuleHit | null, e: MarkEnv): MarkLine[] {
  if (!hit) return [];
  const tr = hit.tri != null ? e.net.triads[hit.tri] : undefined;
  const tube = hit.tube != null ? e.tubes.find((t) => t.id === hit.tube) : undefined;
  const lines: MarkLine[] = [];
  const along = (t: PickTube) => {
    let r = 0; for (let i = 0; i < t.pts.length; i += 4) r = Math.max(r, e.radius(t, i));
    lines.push({ pts: t.pts.map((p) => [p[0], p[1]] as P2), w: 2 * (r + PAD), closed: false, fade: true });
  };
  switch (hit.part) {
    case 'cv': lines.push({ pts: circle([0, 0], e.cvRadius + PAD), w: RING_W, closed: true, fade: false }); break;
    case 'triad': if (tr) lines.push({ pts: circle([tr.x, tr.y], e.net.rt * 1.1), w: RING_W, closed: true, fade: false }); break;
    case 'ha': case 'bd': case 'lv': {
      if (tube) { along(tube); break; }
      if (tr) lines.push({ pts: circle(tr[hit.part], 0.05), w: RING_W, closed: true, fade: false });
      break;
    }
    case 'septum': {
      const C = e.net.corners;
      lines.push({ pts: C.map((p) => [p[0], p[1]] as P2), w: RING_W, closed: true, fade: false });
      if (e.septU > 0.18) for (const s of e.net.septa) lines.push({ pts: s.map((p) => [p[0], p[1]] as P2), w: 2 * PAD, closed: false, fade: true });
      break;
    }
    case 'hep': {
      // the zone's band: its outer and inner hexagon (hexFrac 1 is the corners; zone 1 runs .66 to 1, zone 2 .36 to .66, zone 3 the centre to .36)
      const z = hit.zone ?? 1, hi = [1, 0.66, 0.36][z - 1]!, lo = [0.66, 0.36, 0][z - 1]!;
      for (const q of lo > 0 ? [hi, lo] : [hi]) lines.push({ pts: e.net.corners.map((p) => [p[0] * q, p[1] * q] as P2), w: RING_W, closed: true, fade: false });
      break;
    }
    default: if (tube) along(tube);   // a sinusoid, a vessel of the net, a canal: its own course
  }
  return lines;
}

/** Across a halo ribbon: the position (-1 to 1 of the half width) and the alpha, bright at the middle and thinning to nothing at both edges. */
const ACROSS: readonly (readonly [number, number])[] = [[-1, 0], [-0.75, 0.16], [-0.5, 0.42], [-0.25, 0.7], [0, 0.85], [0.25, 0.7], [0.5, 0.42], [0.75, 0.16], [1, 0]];

/** The halo as triangles: for each line a ribbon of its width, with an alpha per vertex (1, or thinning to 0.18 at the two ends of a vessel). */
export function ribbon(lines: readonly MarkLine[], z: number): { pos: number[]; col: (number)[]; idx: number[] } {
  const pos: number[] = [], col: number[] = [], idx: number[] = [];
  for (const L of lines) {
    const n = L.pts.length;
    if (n < 2) continue;
    const base = pos.length / 3, h = L.w / 2;
    for (let i = 0; i < n; i++) {
      const a = L.pts[L.closed ? (i + n - 1) % n : Math.max(0, i - 1)]!, b = L.pts[L.closed ? (i + 1) % n : Math.min(n - 1, i + 1)]!;
      let dx = b[0] - a[0], dy = b[1] - a[1]; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
      const p = L.pts[i]!, u = n > 1 ? i / (n - 1) : 0;
      const al = L.fade ? 0.18 + 0.82 * Math.min(1, 5 * Math.min(u, 1 - u)) : 1;
      // across the ribbon: the part's own line clear, then a glow thinning to nothing at the edge (a halo, not an outline)
      for (let j = 0; j < ACROSS.length; j++) {
        const [s, a] = ACROSS[j]!;
        const q = lobuleToScene(p[0] - dy * h * s, p[1] + dx * h * s, z);   // (y is down in the lobule's plane; lobuleToScene flips it)
        pos.push(q[0], q[1], q[2]);
        col.push(1, 1, 1, a * al);
      }
    }
    const m = L.closed ? n : n - 1;
    const C = ACROSS.length;
    for (let i = 0; i < m; i++) for (let j = 0; j < C - 1; j++) { const a = base + C * i + j, b = base + C * ((i + 1) % n) + j; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  }
  return { pos, col, idx };
}

export const MARK_FADE_MS = 180;

/** The mark in the lobule's group: set it with a hit, step it on the clock (it eases in and out), colour it with the look. */
export class LobuleMark {
  readonly mesh: Mesh;
  private amount = 0;
  private want = 0;
  private shown = false;
  private readonly mat = new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, opacity: 0 });
  constructor(parent: Group) {
    // (empty, but with the layout it is filled with: a position of three and a colour of FOUR. three keys a program on whether the geometry has a position and on whether its colours carry an
    //  alpha, so an empty one with neither was warmed under the splash as another program, and the halo's real one linked at the first tap, "late programs ... lobule · 1 new: program", 5 Dec ?perf)
    const empty = new BufferGeometry();
    empty.setAttribute('position', new Float32BufferAttribute(new Float32Array(0), 3));
    empty.setAttribute('color', new Float32BufferAttribute(new Float32Array(0), 4));
    this.mesh = new Mesh(empty, this.mat);
    this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.name = 'lobule/mark'; this.mesh.renderOrder = ORDER.lobuleMark;
    parent.add(this.mesh);
  }
  setColour(hex: string): void { builtInTone(hex, this.mat.color); }
  /** The part to mark, or null to let it go. The new shape appears at once under the fading alpha (a new part fades in from nothing). */
  set(hit: LobuleHit | null, e: MarkEnv): void {
    const lines = markShapes(hit, e);
    this.want = lines.length ? 1 : 0;
    if (!lines.length) return;
    const r = ribbon(lines, PLATE_Z + 0.02 * LOBULE_R);
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(r.pos, 3));
    g.setAttribute('color', new Float32BufferAttribute(r.col, 4));
    g.setIndex(r.idx);
    this.mesh.geometry.dispose(); this.mesh.geometry = g;
    this.amount = this.shown ? this.amount : 0;
  }
  /** Steps the fade; true while it moves. */
  step(dtMs: number): boolean {
    const k = Math.min(1, dtMs / MARK_FADE_MS);
    if (this.amount !== this.want) this.amount = Math.abs(this.want - this.amount) <= k ? this.want : this.amount + Math.sign(this.want - this.amount) * k;
    this.mat.opacity = this.amount; this.shown = this.amount > 0; this.mesh.visible = this.amount > 0.001;
    return this.amount !== this.want;
  }
  dispose(): void { this.mesh.geometry.dispose(); this.mat.dispose(); }
}

// ── The lobule unit's ink ──────────────────────────────────────────────────────────────────────────────────────
// The lobule unit's ink on the figure (geometry.ts units; docs/approved/lobule-units.md): the unit's outline in the labels' ink, a ring on
// each of its central veins, and for the acinus its three zones as a wash of the zone colours, deepest along the tracts' axis (zone 1) and at the veins (zone 3), blended as a gradient.
// One flat quad on the plate, under the lobule's own group so it rides every pan, zoom and tilt the lobule does, and one fragment shader that draws everything in plate units with
// the line held at a fixed width on the screen. A change of unit is a crossfade of the old outline into the new one while the camera glides to it (never a snap); it comes in and goes
// with the lobule's own dissolve. Nothing is drawn while it is not shown.

/** Corners an outline may have (the Voronoi cells have 5 to 8), and veins ringed at most (the portal lobule's three). */
export const UNIT_MAX_CORNERS = 8, UNIT_MAX_VEINS = 3;
/** The quad's half side, plate units: every unit's outline lies inside (the portal lobule's far corner is 1.73 out, a Voronoi cell's under 2). */
export const UNIT_HALF = 3;
/** The outline's width and the rings' (CSS px), and the rings' radius (plate units), as the mock draws them. */
export const UNIT_LINE_PX = 2.6, UNIT_RING_PX = 2, UNIT_RING_R = 0.085;
/** The zones' wash at its deepest (the share of the zone's colour over the tissue). */
export const UNIT_TINT = 0.26;
/** How fast the ink comes in, goes and crosses from one unit to the next: the time constant of its ease, ms. */
export const UNIT_EASE_MS = 140;

export const UNIT_VS = /* glsl */ `
uniform float uHalf;
uniform float uScale;   // scene units per plate unit (the lobule's radius)
varying vec2 vP;
void main() {
  vP = vec2(position.x, -position.y) * uHalf;   // (plate units: x right, y DOWN, as geometry.ts units)
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy * uHalf * uScale, 0.0, 1.0);
}`;

export const UNIT_FS = /* glsl */ `
uniform float fade;
uniform float uDpr;
uniform vec2 uPolyA[${UNIT_MAX_CORNERS}];
uniform vec2 uPolyB[${UNIT_MAX_CORNERS}];
uniform float uNA;
uniform float uNB;
uniform vec2 uVeinA[${UNIT_MAX_VEINS}];
uniform vec2 uVeinB[${UNIT_MAX_VEINS}];
uniform float uVA;
uniform float uVB;
uniform vec4 uZoneA;   // the acinus's axis (two points) for A; uZoneR.x its reach, 0: no zones
uniform vec4 uZoneB;
uniform vec2 uZoneR;
uniform float uKA;     // how much of A shows (0..1)
uniform float uKB;
uniform vec3 uInk;
uniform vec3 uZ1;
uniform vec3 uZ2;
uniform vec3 uZ3;
uniform float uTint;
varying vec2 vP;
float cover(float d, float px) { return 1.0 - smoothstep(-0.5 * px, 0.5 * px, d); }
// the signed distance to a convex outline (negative inside), its corners in either winding
float polyD(vec2 p, vec2 v[${UNIT_MAX_CORNERS}], float n) {
  float d = 1e9; float s = 0.0; float out_ = 0.0;
  for (int i = 0; i < ${UNIT_MAX_CORNERS}; i++) {
    if (float(i) >= n) break;
    vec2 a = v[i];
    vec2 b = v[(float(i + 1) < n) ? i + 1 : 0];   // (WebGL2's GLSL takes an index worked out at run time)
    vec2 e = b - a, w = p - a;
    vec2 q = w - e * clamp(dot(w, e) / max(dot(e, e), 1e-9), 0.0, 1.0);
    d = min(d, length(q));
    float c = e.x * w.y - e.y * w.x;
    if (s == 0.0) s = sign(c); else if (sign(c) != s && c != 0.0) out_ = 1.0;
  }
  return out_ > 0.5 ? d : -d;
}
float ringsD(vec2 p, vec2 v[${UNIT_MAX_VEINS}], float n) {
  float d = 1e9;
  for (int i = 0; i < ${UNIT_MAX_VEINS}; i++) { if (float(i) >= n) break; d = min(d, abs(length(p - v[i]) - ${UNIT_RING_R.toFixed(3)})); }
  return d;
}
// the zones' colour and wash at a point inside the acinus: depth 0 on the tracts' axis, 1 at the veins; zone 1 to 2 at a third, 2 to 3 at two thirds, each a soft step
vec4 zoneAt(vec2 p, vec4 ax, float reach) {
  vec2 a = ax.xy, b = ax.zw, u = normalize(b - a);
  float t = clamp(abs(dot(p - a, vec2(-u.y, u.x))) / reach, 0.0, 1.0);
  vec3 c = mix(uZ1, uZ2, smoothstep(0.26, 0.40, t));
  c = mix(c, uZ3, smoothstep(0.60, 0.74, t));
  return vec4(c, uTint);
}
vec4 unitAt(vec2 p, float px, vec2 v[${UNIT_MAX_CORNERS}], float n, vec2 rv[${UNIT_MAX_VEINS}], float nv, vec4 ax, float reach) {
  float d = polyD(p, v, n);
  float w = 0.5 * ${UNIT_LINE_PX.toFixed(2)} * uDpr * px, wr = 0.5 * ${UNIT_RING_PX.toFixed(2)} * uDpr * px;
  vec4 col = vec4(0.0);
  if (reach > 0.0) { float inner = cover(d, px); vec4 z = zoneAt(p, ax, reach); col = vec4(z.rgb, z.a * inner); }
  float ink = max(cover(abs(d) - w, px), cover(ringsD(p, rv, nv) - wr, px));
  col.rgb = mix(col.rgb, uInk, ink); col.a = max(col.a, ink);
  return col;
}
void main() {
  vec2 p = vP;
  float px = max(length(fwidth(p)) * 0.7071, 1e-5);   // (plate units per device pixel, found before anything may be discarded)
  vec4 a = uKA > 0.002 ? unitAt(p, px, uPolyA, uNA, uVeinA, uVA, uZoneA, uZoneR.x) * uKA : vec4(0.0);
  vec4 b = uKB > 0.002 ? unitAt(p, px, uPolyB, uNB, uVeinB, uVB, uZoneB, uZoneR.y) * uKB : vec4(0.0);
  // (the two units are laid one over the other, premultiplied, so a crossfade never shows the tissue brighter or darker than either end)
  vec3 rgb = a.rgb * a.a; float al = a.a;
  rgb = b.rgb * b.a + rgb * (1.0 - b.a); al = b.a + al * (1.0 - b.a);
  al *= fade; rgb *= fade;
  if (al < 0.003) discard;
  gl_FragColor = vec4(rgb, al);
}`;

const vecs = (n: number) => Array.from({ length: n }, () => new Vector2());

/** The unit's ink, eased: `show(shape)` crosses to a new unit (null: none), `step` eases on the clock. */
export class UnitInk {
  readonly mesh: Mesh;
  readonly mat: ShaderMaterial;
  /** what each slot holds now (A is the one going out, B the one coming in) */
  private a: UnitShape | null = null;
  private b: UnitShape | null = null;
  private ka = 0;
  private kb = 0;
  /** The lobule's unit clip (geometry.ts UNIT_CLIPS), written here with the ink's own two eased slots, so what lies outside the unit leaves as its outline comes in. */
  private readonly clip: LobClipUniforms | null;
  constructor(R: number, fade: { value: number }, dpr: { value: number }, clip: LobClipUniforms | null = null) {
    this.clip = clip;
    this.mat = new ShaderMaterial({ name: 'lobule unit ink',
      // (depth-tested as the marks plate it lies on: the sinusoid that stands over the lobule at the dive's landing hides it)
      vertexShader: UNIT_VS, fragmentShader: UNIT_FS, transparent: true, depthTest: true, depthWrite: false, toneMapped: false,
      uniforms: {
        uHalf: { value: UNIT_HALF }, uScale: { value: R }, fade, uDpr: dpr,
        uPolyA: { value: vecs(UNIT_MAX_CORNERS) }, uPolyB: { value: vecs(UNIT_MAX_CORNERS) }, uNA: { value: 0 }, uNB: { value: 0 },
        uVeinA: { value: vecs(UNIT_MAX_VEINS) }, uVeinB: { value: vecs(UNIT_MAX_VEINS) }, uVA: { value: 0 }, uVB: { value: 0 },
        uZoneA: { value: new Vector4(0, 0, 1, 0) }, uZoneB: { value: new Vector4(0, 0, 1, 0) }, uZoneR: { value: new Vector2() },
        uKA: { value: 0 }, uKB: { value: 0 }, uInk: { value: new Color() }, uZ1: { value: new Color() }, uZ2: { value: new Color() }, uZ3: { value: new Color() }, uTint: { value: UNIT_TINT },
      },
    });
    this.mesh = new Mesh(new PlaneGeometry(2, 2), this.mat);
    this.mesh.name = 'lobule3d/unit-ink'; this.mesh.frustumCulled = false; this.mesh.renderOrder = ORDER.lobuleUnit; gate(this.mesh, 0);
    this.applyLook('light');
  }
  applyLook(look: LookId): void {
    const u = this.mat.uniforms, L = lookColours(look);
    rawColor(LOOKS[look].text, u.uInk!.value as Color);
    (u.uZ1!.value as Color).setRGB(...L.rgb01('--lz-zone-1')); (u.uZ2!.value as Color).setRGB(...L.rgb01('--lz-zone-2')); (u.uZ3!.value as Color).setRGB(...L.rgb01('--lz-zone-3'));
  }
  /** The unit to show (null: none). A different one crosses over from what shows now. */
  show(s: UnitShape | null): void {
    const same = (x: UnitShape | null, y: UnitShape | null) => x === y
      || (!!x && !!y && x.id === y.id && x.poly.length === y.poly.length && x.poly.every((p, i) => p[0] === y.poly[i]![0] && p[1] === y.poly[i]![1]));
    if (same(this.b, s)) return;
    if (same(this.a, s) && s) { [this.a, this.b, this.ka, this.kb] = [this.b, this.a, this.kb, this.ka]; this.sync(); return; }
    // (what shows most now goes to the outgoing slot; the other is dropped, already nearly gone)
    if (this.kb >= this.ka) { this.a = this.b; this.ka = this.kb; }
    this.b = s; this.kb = 0;
    this.sync();
  }
  /** Eases on the clock (dt ms); true while it moves. */
  step(dt: number, instant = false): boolean {
    const k = instant ? 1 : 1 - Math.exp(-dt / UNIT_EASE_MS);
    const ga = 0, gb = this.b ? 1 : 0;
    const na = Math.abs(ga - this.ka) < 0.004 ? ga : this.ka + (ga - this.ka) * k;
    const nb = Math.abs(gb - this.kb) < 0.004 ? gb : this.kb + (gb - this.kb) * k;
    const moved = na !== this.ka || nb !== this.kb;
    this.ka = na; this.kb = nb;
    if (this.ka === 0) this.a = null;
    this.sync();
    return moved;
  }
  /** How much of each shows, for the tests and the names' own fade: the unit coming in and the one going out. */
  state(): { in: string | null; inK: number; out: string | null; outK: number; visible: boolean } {
    return { in: this.b?.id ?? null, inK: this.kb, out: this.a?.id ?? null, outK: this.ka, visible: this.mesh.visible };
  }
  private sync(): void {
    const u = this.mat.uniforms;
    put(this.a, u.uPolyA!.value as Vector2[], u.uVeinA!.value as Vector2[], u.uZoneA!.value as Vector4, (n, v, r) => { u.uNA!.value = n; u.uVA!.value = v; (u.uZoneR!.value as Vector2).x = r; });
    put(this.b, u.uPolyB!.value as Vector2[], u.uVeinB!.value as Vector2[], u.uZoneB!.value as Vector4, (n, v, r) => { u.uNB!.value = n; u.uVB!.value = v; (u.uZoneR!.value as Vector2).y = r; });
    u.uKA!.value = this.ka; u.uKB!.value = this.kb;
    if (this.clip) {
      const c = this.clip, clips = (s: UnitShape | null) => !!s && UNIT_CLIPS.includes(s.id);
      const n = (s: UnitShape | null) => (clips(s) ? Math.min(6, s!.poly.length) : 0);
      if (clips(this.a)) this.a!.poly.slice(0, 6).forEach((p, i) => c.uClipA.value[i]!.set(p[0], p[1]));
      if (clips(this.b)) this.b!.poly.slice(0, 6).forEach((p, i) => c.uClipB.value[i]!.set(p[0], p[1]));
      c.uClipN.value.set(n(this.a), n(this.b), clips(this.a) ? this.ka : 0, clips(this.b) ? this.kb : 0);
    }
    gate(this.mesh, Math.max(this.ka, this.kb), 0.002);
  }
  dispose(): void { this.mesh.geometry.dispose(); this.mat.dispose(); }
}
function put(s: UnitShape | null, poly: Vector2[], veins: Vector2[], zone: Vector4, n: (corners: number, veins: number, reach: number) => void): void {
  if (!s) { n(0, 0, 0); return; }
  const pts = s.poly.slice(0, UNIT_MAX_CORNERS), vs: readonly UnitP[] = s.veins.slice(0, UNIT_MAX_VEINS);
  pts.forEach((p, i) => poly[i]!.set(p[0], p[1]));
  vs.forEach((p, i) => veins[i]!.set(p[0], p[1]));
  if (s.zones) zone.set(s.zones.a[0], s.zones.a[1], s.zones.b[0], s.zones.b[1]);
  n(pts.length, vs.length, s.zones ? s.zones.reach : 0);
}
