// EUS-guided coils and glue (the original `eusglue`, proc-anim.js ENDO.eusglue; Baveno VIII 5.40): what the echoendoscope leaves in the fundal varix. The scope and its needle are the
// probes' (probes/scope.ts, 'glue' mode); this is the rest of what stage-cath.js and eus-scope.js draw: the coil pushed out of the needle's point that curls on inside the varix and stays
// (eus-scope.js layCoil, run as it is: its wire's centreline is read back from the vertices it lays), the cyanoacrylate cast that sets on the coil and then fills the lumen (an opaque plug in the
// glue's own material, stage-cath.js: first along the coil's span, then out to the spread each way), and the hit's two rings at the needle's point. All of it is laid on C2's own course (the short
// gastric feeder, EUS_GLUE_TARGET) and drawn as cel parts in the device materials, like the vein stent and the bands. It comes and goes with `procFrame('eusglue', t)`: coil, column, flash, opacity.
import { Group, Vector3, type BufferGeometry } from 'three';
import type { CelShared } from '../materials/cel.ts';
import type { Palette } from '../palette.ts';
import { TIER_Z, UNITS_PER_SCENE, xPlane, x3, yPlane, y3 } from '../figure-frame.ts';
import { liveShapeVersion, liveWidest } from '../vessels/live-shape.ts';
import { NETWORK_BY_ID } from '../vessels/network.ts';
import { geo3 } from '../procedures/route-placed.ts';
import { EUS_GLUE_ROUTE, EUS_GLUE_TARGET, GLUE_PATH_HALF, coilReach, layCoil, lumenPath, pointOn } from './probes/kit/eus-scope.js';
import { DeviceObject } from './device-object.ts';
import { inVesselPass } from '../compositor.ts';
import { DEVICE_SIDES, WIRE_SIDES, allocTube, makeRings, showRings, writeRings, type Ring } from './tube-rings.ts';

type P2 = [number, number];
const U = UNITS_PER_SCENE;
// The one coil (glue/embolization audit, 2 Dec 2026). An embolization coil is a platinum wire that curls on inside a vein from the needle's or the catheter's point and stays.
// The EUS-guided coil in the fundal varix and the coil a TIPS leaves in the coronary vein were two routines (the EUS one ran eus-scope.js layCoil; the TIPS one was a flat six-turn
// ellipse of its own), so one device was two shapes. Both are laid by `coilLine` / `writeCoilRings` below (layCoil, the original's own rule, run as it is) on the drawn course of the
// vessel they lie in; the TIPS catheter imports them from here.
/** The coil's samples at most (eus-scope.js COIL_N). */
export const COIL_RINGS = 73;
/** The wire's radius in scene units: the platinum wire's, whatever vessel it lies in. */
export const COIL_WIRE_R = Math.max((0.56 * 1.25) / U, 0.0012);

/** The vessel a coil lies in, as layCoil reads it: its course round the point, the lumen (figure units)
 *  and the side it runs on (+1 with the drawn course, -1 against it; absent: the side with more room). */
export interface CoilVessel { f: number; rad: number; dir?: number; path: { x: Float64Array; y: Float64Array; tx: Float64Array; ty: Float64Array; n: number; at: number; step: number; len: number } }

/** The vessel at share f of a drawn course (figure points, depth in figure units), for a coil of lumen `rad` (figure units). */
export function coilVessel(course: readonly (readonly number[])[], f: number, rad: number, dir?: number): CoilVessel {
  const v: CoilVessel = { f, rad, path: lumenPath(course, f, GLUE_PATH_HALF) as CoilVessel['path'] };
  if (dir) v.dir = dir;
  return v;
}

/** The coil's wire as the original lays it once `k` (0..1) of it is out: its centreline in figure units, or [] when none is drawn (not out yet, or the lumen too narrow). */
export function coilLine(k: number, g: CoilVessel): P2[] {
  const V: number[] = [], draws: { first: number; count: number }[] = [];
  const first = (layCoil as (...a: unknown[]) => number)({ coil: k }, g, () => [0, 0, 0], 0, 1, V, draws, 0);
  if (first < 0 || !draws.length) return [];
  const w = draws[0]!, out: P2[] = [];
  // (each sample is two vertices of six numbers, either side of the centreline: its centre is their middle)
  for (let i = 0; i < w.count / 2; i++) { const a = (w.first + 2 * i) * 6, b = a + 6; out.push([(V[a]! + V[b]!) / 2, (V[a + 1]! + V[b + 1]!) / 2]); }
  return out;
}

/** The depth of a figure point on a course (scene units): the course's own at the nearest sample. */
export function depthOn(P: readonly (readonly number[])[], x: number, y: number, flat: number): number {
  let best = Infinity, z = flat;
  for (const q of P) { const d = (q[0]! - x) ** 2 + (q[1]! - y) ** 2; if (d < best) { best = d; z = (q[2] ?? flat * U) / U; } }
  return z;
}

/** Lays a coil's centreline (figure units) into `rs` as tube rings at the course's own depth; returns how many rings are in use (the first `line.length`). */
export function writeCoilRings(rs: Ring[], line: readonly P2[], course: readonly (readonly number[])[], flatZ: number): number {
  for (let i = 0; i < rs.length; i++) {
    const j = Math.min(i, line.length - 1), q = line[j]!, a = line[Math.max(0, j - 1)]!, b = line[Math.min(line.length - 1, j + 1)]!;
    // (the coil curls inside the vessel, at the vessel's own depth where it lies)
    const zq = depthOn(course, q[0], q[1], flatZ), za = depthOn(course, a[0], a[1], flatZ), zb = depthOn(course, b[0], b[1], flatZ);
    rs[i]!.c.set(x3(q[0]), y3(q[1]), zq);
    (rs[i]!.t as Vector3).set((b[0] - a[0]) / U, -(b[1] - a[1]) / U, zb - za).normalize();
    rs[i]!.r = COIL_WIRE_R;
  }
  return line.length;
}

/** The varices' courses the glue is laid on: the drawn centrelines in 3D (route-placed.ts geo3: figure x and y, and depth in figure units), the fundal varix's as it is DRAWN now (its widest strand, live-shape.ts): its trunk is not drawn,
 *  and the strands are spread off it, so a coil laid on the trunk lay in the air between them (Mohammad, 25 Nov: "it puts a coil in the air... it looks like it's in the stomach, not inside a blood vessel"). */
export const geoNow = (): Record<string, { cur: number[][] }> => {
  const v = liveWidest(EUS_GLUE_TARGET[0] as string), key = `${liveShapeVersion()}`;
  if (!v) return geo3();
  if (liveKept?.key !== key) liveKept = { key, cur: resample(v.pts) };
  return { ...geo3(), [EUS_GLUE_TARGET[0] as string]: { cur: liveKept.cur } };
};
let liveKept: { key: string; cur: number[][] } | null = null;
/** A drawn course (scene points) as figure points about 2 units apart: figure x, y and the depth in figure units. */
function resample(c: readonly (readonly number[])[]): number[][] {
  const cum = [0];
  for (let i = 1; i < c.length; i++) cum.push(cum[i - 1]! + Math.hypot(c[i]![0]! - c[i - 1]![0]!, c[i]![1]! - c[i - 1]![1]!, c[i]![2]! - c[i - 1]![2]!));
  const L = cum[cum.length - 1]!, n = Math.min(600, Math.max(8, Math.ceil((L * U) / 2) + 1)), out: number[][] = [];
  let j = 1;
  for (let i = 0; i < n; i++) {
    const d = (L * i) / (n - 1);
    while (j < c.length - 1 && cum[j]! < d) j++;
    const u = cum[j]! > cum[j - 1]! ? Math.min(1, Math.max(0, (d - cum[j - 1]!) / (cum[j]! - cum[j - 1]!))) : 0, a = c[j - 1]!, b = c[j]!;
    out.push([xPlane(a[0]! + (b[0]! - a[0]!) * u), yPlane(a[1]! + (b[1]! - a[1]!) * u), (a[2]! + (b[2]! - a[2]!) * u) * U]);
  }
  return out;
}
/** How far the glue spreads along the varix each way from the needle's point once it has all gone in, as a share of the vessel's course (stage-cath.js GLUE_SPREAD). */
export const GLUE_SPREAD = 0.3;
/** The cast's rings (the coil's are coil-wire.ts COIL_RINGS). */
export const CAST_RINGS = 40;
const COIL_RADIAL = WIRE_SIDES, CAST_RADIAL = DEVICE_SIDES;
const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
const ease = (t: number): number => { const k = clamp01(t); return k * k * (3 - 2 * k); };

/** The varix the glue goes into, as the original route lays it: C2's course, the needle's point on it, and the stretch of its centreline round the point (lumenPath). */
export interface GlueVarix extends CoilVessel { id: string }
export function glueVarix(rad = 0, geo: Record<string, { cur: number[][] }> = geoNow()): GlueVarix {
  const r: { glue?: GlueVarix & { rad: number } } = {};
  (EUS_GLUE_ROUTE as unknown as { after(r: object, geo: object): void }).after(r, geo);
  const g = r.glue!;
  g.rad = rad || lumenOf(g.id);
  return g;
}
/** The varix's lumen as the figure draws it at the healthy diameter, in figure units. */
const lumenOf = (id: string): number => (NETWORK_BY_ID.get(id)?.radius ?? 0.015) * U;

/** Where the cast lies at a share `col` of the glue in (0..1): from the needle's point it sets on the coil first (its span, a little behind the point), then widens to the spread each way, as shares of the
 *  varix's course (stage-cath.js, the glue's tint). null before any glue. */
export function castRange(col: number, g: Pick<GlueVarix, 'f' | 'rad' | 'path'>, coiled = true): { lo: number; hi: number } | null {
  if (!(col > 0.001)) return null;
  // glue with no coil under it (the scope's own glue, no EUS needle): it spreads from the point to the same reach each way
  if (!coiled) { const w = Math.max(GLUE_SPREAD, 0) * ease(col); return { lo: g.f - w, hi: g.f + w }; }
  const cr = coilReach(g as never, { dir: 1, rho: 0, span: 0 }) as { dir: number; rho: number; span: number }, L = g.path.len || 0;
  const reach = L > 0 && cr.span > 0 ? (cr.span + cr.rho * 0.6 + 1) / L : 0, W = Math.max(GLUE_SPREAD, reach);
  const cd = cr.dir, behind = L > 0 ? (cr.rho * 0.6 + 1) / L : 0;
  const cLo = g.f + Math.min(0, cd) * reach - Math.max(0, cd) * behind, cHi = g.f + Math.max(0, cd) * reach + Math.max(0, -cd) * behind;
  const u1 = ease(col / 0.55), u2 = ease((col - 0.5) / 0.5);
  const lo1 = g.f + (cLo - g.f) * u1, hi1 = g.f + (cHi - g.f) * u1;
  return { lo: lo1 + (g.f - W - lo1) * u2, hi: hi1 + (g.f + W - hi1) * u2 };
}

/** The point 3D of a figure point on the varix's own plane. */
const z0 = (): number => TIER_Z[NETWORK_BY_ID.get(EUS_GLUE_TARGET[0] as string)?.tier ?? 'net'];
/** Where the needle goes in, in the scene (the varix at f of its course). */
export function glueTarget3(out = new Vector3()): Vector3 {
  const P = geoNow()[EUS_GLUE_TARGET[0] as string]!.cur, p = pointOn(P, EUS_GLUE_TARGET[1] as number) as P2;
  return out.set(x3(p[0]), y3(p[1]), depthOn(P, p[0], p[1], z0()));
}

export interface GlueState { coil: number; column: number; flash: number; opacity: number; /** false: glue only, no coil under it (the scope's glue; default true) */ coiled?: boolean }

export class GlueCast {
  readonly group = new Group();
  readonly objects: DeviceObject[] = [];
  readonly coil: DeviceObject; private readonly coilGeo: BufferGeometry; private readonly coilRings = makeRings(COIL_RINGS);
  readonly cast: DeviceObject; private readonly castGeo: BufferGeometry; private readonly castRings = makeRings(CAST_RINGS);
  private varix: GlueVarix;
  private course: { P: number[][]; cum: number[]; L: number };
  private key = '';
  private coilN = 0;
  private z = z0();
  private live = false;
  /** the varix's lumen (figure units) the run was started with: the model closes the varix as the glue goes in, and the coil and the cast stay as they were laid */
  get rad(): number { return this.varix.rad; }

  private seenShape = -1;
  constructor(shared: CelShared) {
    this.group.name = 'eus-glue';
    this.varix = glueVarix();
    this.course = this.lay();
    const mk = (g: BufferGeometry, tone: ConstructorParameters<typeof DeviceObject>[1], order: number, px: number): DeviceObject => {
      const o = new DeviceObject(g, tone, shared, { px, order }, 'ink');
      o.park(); this.group.add(inVesselPass(o.group)); this.objects.push(o); return o;
    };
    this.castGeo = allocTube(CAST_RINGS, CAST_RADIAL); writeRings(this.castGeo, this.castRings, CAST_RADIAL);
    this.cast = mk(this.castGeo, 'glue', 1, 0.6);
    this.coilGeo = allocTube(COIL_RINGS, COIL_RADIAL); writeRings(this.coilGeo, this.coilRings, COIL_RADIAL);
    this.coil = mk(this.coilGeo, 'platinum', 2, 0.7);
  }

  /** The varix's centreline at share f of its course and the unit direction there (scene units). */
  private at(f: number, p: Vector3, t: Vector3): void {
    const { P, cum, L } = this.course, s = clamp01(f) * L;
    let i = 1; while (i < P.length - 1 && cum[i]! < s) i++;
    const a = P[i - 1]!, b = P[i]!, d = cum[i]! - cum[i - 1]!, u = d > 0 ? (s - cum[i - 1]!) / d : 0;
    // (the course's own depth, and its heading in depth too)
    const za = a[2]! / U, zb = b[2]! / U;
    p.set(x3(a[0]! + (b[0]! - a[0]!) * u), y3(a[1]! + (b[1]! - a[1]!) * u), za + (zb - za) * u);
    t.set((b[0]! - a[0]!) / U, -(b[1]! - a[1]!) / U, zb - za).normalize();
  }

  /** The engine's newest frame: the varix is as wide as the model draws it (the caliber the coil must stay inside). Taken only while no glue is in, so the closing varix does not shrink the coil it holds. */
  /** The varix's course laid out as it is drawn now (geoNow), with its length at each sample. */
  private lay(): { P: number[][]; cum: number[]; L: number } {
    const P = geoNow()[this.varix.id]!.cur, cum = [0];
    for (let i = 1; i < P.length; i++) cum.push(cum[i - 1]! + Math.hypot(P[i]![0]! - P[i - 1]![0]!, P[i]![1]! - P[i - 1]![1]!));
    return { P, cum, L: cum[cum.length - 1]! };
  }

  sync(frame: { D: ArrayLike<number> } | null): void {
    if (this.live) return;
    // (the varix is as wide as the strand the coil lies in is DRAWN: its widest strand, not the engine's lumen, which the drawn strands only share between them; and its course as drawn now, which the pressure and the size move)
    const sv = liveShapeVersion();
    if (sv !== this.seenShape) {
      this.seenShape = sv;
      const w = liveWidest(this.varix.id);
      if (w && w.radius > 0) {
        const rad = w.radius * U, was = this.varix.id;
        const g = glueVarix(rad, geoNow()); g.rad = rad;
        if (g.id === was) { this.varix = g; this.course = this.lay(); this.key = ''; }
      }
    }
    void frame;
  }

  /** Lays what the frame says: the coil out so far, the glue in so far, the hit's rings, all at `opacity`. */
  set(s: GlueState): void {
    const op = clamp01(s.opacity), coil = clamp01(s.coil), col = clamp01(s.column), g = this.varix;
    this.live = op > 0.002 && (coil > 0.01 || col > 0.001 || s.flash > 0);
    // the coil: layCoil's own wire, curling on as it is pushed out
    const ck = `${coil.toFixed(3)}|${g.rad.toFixed(2)}`;
    if (op > 0.002 && ck !== this.key) {
      const line = coilLine(coil, g);
      this.coilN = line.length;
      if (line.length > 1) {
        const rs = this.coilRings;
        writeCoilRings(rs, line, this.course.P, this.z);
        writeRings(this.coilGeo, rs, COIL_RADIAL);
        showRings(this.coilGeo, 0, line.length - 1, COIL_RADIAL);
      }
      this.key = ck;
    }
    const coilOn = op > 0.002 && this.coilN > 1;
    this.coil.show(coilOn); if (coilOn) this.coil.setAlpha(op);
    // the cast: an opaque plug as wide as the lumen, its ends soft, from lo to hi along the varix
    const range = op > 0.002 ? castRange(col, g, s.coiled !== false) : null;
    if (range) {
      const rs = this.castRings, p = new Vector3(), t = new Vector3(), lo = Math.max(0, range.lo), hi = Math.min(1, range.hi), span = (hi - lo) * this.course.L, soft = Math.max(2, g.rad * 0.7);
      for (let i = 0; i < CAST_RINGS; i++) {
        this.at(lo + ((hi - lo) * i) / (CAST_RINGS - 1), p, t);
        const dEnd = (Math.min(i, CAST_RINGS - 1 - i) / (CAST_RINGS - 1)) * span, k = ease(dEnd / soft);
        rs[i]!.c.copy(p); rs[i]!.t.copy(t); rs[i]!.r = (g.rad * 0.92 * (0.3 + 0.7 * k)) / U;
      }
      writeRings(this.castGeo, rs, CAST_RADIAL);
    }
    this.cast.show(!!range); if (range) this.cast.setAlpha(op);
    // (the hit is the scope's needle filling with blood: scope.ts flashback; this cast draws no ring)
  }

  /** Take it all away (the slide is left, or the procedure is played again). */
  clear(): void { this.set({ coil: 0, column: 0, flash: 0, opacity: 0 }); this.live = false; }

  applyPalette(p: Palette): void { for (const o of this.objects) o.applyPalette(p); }
  setPhone(phone: boolean): void { for (const o of this.objects) o.setPhone(phone); }
  setFade(f: number): void { for (const o of this.objects) o.setFade(f); }
  dispose(): void { for (const o of this.objects) o.dispose(); this.castGeo.dispose(); this.coilGeo.dispose(); }
}
