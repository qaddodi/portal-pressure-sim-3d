// The TIPS and DIPS stent on the figure: the covered Viatorr as a device (bare open cells at the portal end, a graft, nested rings, a gold band and tab), laid on the shunt's own vessel, as wide as its lumen,
// pinched where the engine says (the waist mid stent, the end stenosis at the portal or the hepatic-vein end), and in only while the shunt is as wide as a stent (stentOpen: D >= 3 mm), eased in and out.
// The vessel itself narrows with it (the `narrow` attribute of the vessel's shader), so the lumen's colour shows the pinch exactly where the wires pinch. Rebuilt only when the stent's shape changes
// (an edit, a patient), never per frame; `update` only eases the amount.
import { Color, BufferAttribute, type BufferGeometry, Group, Mesh, type Vector3 } from 'three';
import type { CelShared } from '../../materials/cel.ts';
import type { Palette } from '../../palette.ts';
import { NETWORK_BY_ID, radiusOf, widthPx } from '../../vessels/network.ts';
import { vesselFit, type VesselFit } from './fit.ts';
import type { VesselObject } from '../../vessels/vessel-object.ts';
import { UNITS_PER_SCENE } from '../../figure-frame.ts';
import { DeviceObject } from '../device-object.ts';
import { stentGraftEdge, stentGoldEdge, stentWireEdge } from './stent-look.ts';
import { DEVICE_SIDES, WIRE_SIDES, mergeTubes, mergeTubesSteps } from '../tube-rings.ts';
import { rawColor } from '../../materials/cel.ts';
import { bareHalfWidths, STENT_CHAMPAGNE, STENT_GLASS, STENT_FRONT_ALPHA, STENT_GOLD_ALPHA, stentCircuitLook } from './stent-look.ts';
import { buildStentSteps, RING_STEPS, WIRE_MAX_R, type StentPaths, type StentSpec } from './stent-build.ts';
import { stentCourse, type StentCourse } from './tips-course.ts';
import { EDGES, STENT_SITES } from '../../../engine/hales/portal/topology.js';
import { endOf, endSiteOf, geomOf, kindOf, waistSpan } from '../../../engine/hales/portal/stent-geom.js';
import { STENT_DEPLOY_MS, STENT_RETRACT_MS, stentDeploy } from './stent-deploy.ts';
import { clock } from '../../../clock/frame.ts';
import { stentOpen } from '../../../engine/hales/portal/stent-ease.js';
import { indexOf } from '../../../engine/vessel-data.ts';

const INSET = 2 / UNITS_PER_SCENE;   // the original draws the stent from 2 figure units in to 2 from the end (stage-transitions.js stentMesh)
const FADE_MS = 420;
/** What a frame spends building a stent's new shape (ms): the rest waits for the next frame (StentDevice.runJob). */
const STENT_BUILD_MS = 3;
/** The depth a stent is moved toward the camera, in the shunt tube's radii (the tube is 0.25 figure units wider than the stent): the far wires sit a stent
    radius behind the axis, the front wall a tube radius before it. */
export const STENT_DEPTH_PUSH = 2.1;
export const stentDepthPush = (R: number): number => STENT_DEPTH_PUSH * (R + 0.25 / UNITS_PER_SCENE);
const WIRE_RADIAL = WIRE_SIDES, GRAFT_RADIAL = DEVICE_SIDES, GOLD_RADIAL = WIRE_SIDES;
/** The device's own alpha for the graft: nearly clear (stent-mesh.js graftAlpha, 0.86 lit, a tenth of that in the shade; the tube is lit from every side, so the mean). */
/** (The original graft is white where the light falls, 0.86, and a tenth of that in the shade; here, lit from every side, a milky sleeve over the lumen: the cover reads as a cover.) */
const GRAFT_ALPHA = 0.4;
/** The far wires of the weave, thinner and half seen (the original draws the back half at 0.5 and 0.12 of the front's strength), and the bright core along the near ones (the original glint). */
/** How much of its look a ghost stent keeps. */
const GHOST_SHARE = 0.3;
/** The band and tab, faded with the rest (owner, 21 Nov 2026: option 4, "a bit faded"). */
const GOLD_ALPHA = STENT_GOLD_ALPHA;
const BACK_ALPHA = 0.18, FRONT_ALPHA = STENT_FRONT_ALPHA, GLINT_ALPHA = 0.4, BACK_R = 0.7, GLINT_R = 0.38;

interface Params { stentGeom?: unknown; stenosis?: unknown; thrombus?: unknown; stenosisSite?: unknown }
interface Frame { D: ArrayLike<number> }

const swap = (o: DeviceObject, g: BufferGeometry): void => {
  o.group.traverse((c) => { if ((c as Mesh).isMesh) { const m = c as Mesh; if (m.geometry !== g) { m.geometry.dispose(); m.geometry = g; } } });
};

export class StentDevice {
  readonly group = new Group();
  readonly id: 'TIPS' | 'DIPS';
  readonly graft: DeviceObject; readonly back: DeviceObject; readonly wires: DeviceObject; readonly glint: DeviceObject; readonly gold: DeviceObject;
  readonly objects: DeviceObject[];
  /** how much of the stent is shown now (0 gone, 1 whole) and where it is going */
  amount = 0; goal = 0;
  /** what the last build was made of, for tests and the bracket */
  paths: StentPaths | null = null;
  private key = '';
  /** the shunt's diameter the stent was last built at (mm, quarter steps): the bare stretch's real length in the Circuit is read against it */
  private dq = 8;
  private geom: StentSpec['geom'] | null = null;
  private lastR = 0;
  /** the path the stent is drawn on: the shunt's own course, and for the TIPS on along its vein to the engine's end (tips-course.ts) */
  private readonly course: StentCourse;
  /** the shunt's own length (its tube and the Circuit's lane are this long) */
  private readonly L: number;
  private readonly fitOf: VesselFit;
  private vessel: VesselObject | null = null;
  private lastPalette: Palette | null = null;
  private dirty = false;

  constructor(id: 'TIPS' | 'DIPS', shared: CelShared) {
    this.id = id;
    this.fitOf = vesselFit(id);
    // (the vessel's own drawn course: its depth, not the tier's)
    this.course = stentCourse(id, this.fitOf.pts);
    this.L = this.course.Ls;
    const empty = mergeTubes([], WIRE_RADIAL);
    this.graft = new DeviceObject(empty.clone(), 'graft', shared, { px: 0.8, order: 1, spec: 0, shadow: 1, depthTested: true }, stentGraftEdge);
    this.graft.setGlass(STENT_GLASS.fill, STENT_GLASS.rim);
    this.back = new DeviceObject(empty.clone(), 'stentWire', shared, { px: 0.3, order: 2, depthTested: true }, 'none');
    this.wires = new DeviceObject(empty.clone(), 'stentGlint', shared, { px: 0.4, order: 3, depthTested: true }, stentWireEdge);
    this.glint = new DeviceObject(empty.clone(), 'stentGlint', shared, { px: 0, order: 4, spec: 0, depthTested: true }, 'ink');
    this.gold = new DeviceObject(empty.clone(), 'gold', shared, { px: 0.6, order: 5, depthTested: true }, stentGoldEdge);
    this.objects = [this.graft, this.back, this.wires, this.glint, this.gold];
    for (const o of this.objects) { o.park(); this.group.add(o.group); }
  }

  /** The shunt's vessel: it carries the narrowing. */
  bindVessel(v: VesselObject): void {
    this.vessel = v; this.paintCircuit();
    const g = v.toonMesh.geometry;
    if (!g.getAttribute('narrow')) g.setAttribute('narrow', new BufferAttribute(new Float32Array(g.getAttribute('position').count), 1));
  }

  applyPalette(p: Palette): void { this.lastPalette = p; for (const o of this.objects) o.applyPalette(p); this.paintWire(); this.paintCircuit(); }
  /** The front wires wear the one champagne in every look (stent-look.ts). */
  private paintWire(): void { (this.wires.toon.uniforms.color!.value as Color).copy(rawColor(STENT_CHAMPAGNE)); }
  /** The Circuit draws this stent on the shunt's own tube: it takes the colours and strengths from the same table as the 3D device, so the two views cannot differ. */
  private paintCircuit(): void { if (this.vessel && this.lastPalette) { const l = stentCircuitLook(this.lastPalette); this.vessel.setStentLook(l.wire, l.wireA, l.gold, l.goldA); } }
  setPhone(phone: boolean): void { for (const o of this.objects) o.setPhone(phone); }

  /** The spec the stent is built from, for these params and this live diameter (mm). */
  specFor(params: Params | null, dMm: number): StentSpec {
    const e = (EDGES as { id: string; shunt?: string }[]).find((x) => x.id === this.id)!;
    const kind = kindOf(e) as string, edge = NETWORK_BY_ID.get(this.id)!;
    const geom = geomOf(params, this.id, kind) as StentSpec['geom'];
    const site = (STENT_SITES as Record<string, number>)[endSiteOf(params, this.id) as string] ?? STENT_SITES.distal;
    const R = Math.max(1.2 / UNITS_PER_SCENE, radiusOf(widthPx(edge as never, Math.max(dMm, 1))) - 0.25 / UNITS_PER_SCENE);
    const c = this.course, A = this.armA(), L = c.L, tube = R + 0.25 / UNITS_PER_SCENE;
    return {
      at: (a, out) => c.curve.getPointAt(Math.min(1, Math.max(0, (INSET + a) / L)), out),
      tan: (a, out) => c.curve.getTangentAt(Math.min(1, Math.max(0, (INSET + a) / L)), out),
      A, R, lenCm: 8, geom, s: endOf(params, this.id) as number, site, covered: true,
      // (the shunt's part of a stent carried on past it: what the engine's shape, the bare stretch and the labels' sites are shares of)
      shuntA: Math.max(0.01, this.L - 2 * INSET),
      fit: (a) => {
        const s = INSET + a, own = this.fitOf.at(Math.min(1, Math.max(0, s / c.Ls))), v = c.veinR(s);
        // (in the vein the lumen is the vein's, never wider than the stent: where the shunt's tube ends buried in it, the wider of the two)
        return v === null ? own : Math.max(own, Math.min(1, v / tube));
      },
    };
  }

  /** The stent's length along its path (scene units): 2 units in from the shunt's portal end; at the far end 2 in from the shunt's end, or, carried on along its vein, to where the engine ends it. */
  private armA(): number { return Math.max(0.01, this.course.vein ? this.course.L - INSET : this.course.L - 2 * INSET); }
  /** The shunt's own part of that path: the waist, the end stenosis and the Doppler sites are shares of this one (the probe and the labels sit on the shunt's tube). */
  private ownA(): number { return Math.max(0.01, this.L - 2 * INSET); }

  /** The engine's newest frame and the patient's params: in or out, and the shape. Returns true when something changed that needs a frame. */
  sync(frame: Frame | null, params: Params | null, instant = false): boolean {
    if (!frame) return false;
    const k = indexOf(this.id), D = frame.D[k] ?? 0;
    const goal = stentOpen(frame as never, k) ? 1 : 0;
    let moved = false;
    if (goal !== this.goal) { this.goal = goal; moved = true; }
    if (instant) { this.amount = goal; moved = true; }
    // the shape: rebuilt only when it changes (diameter on the engine's own half-mm step, the waist and the end stenosis)
    const dq = Math.round(D * 4) / 4;
    this.dq = dq;
    const spec = this.specFor(params, dq);
    this.geom = spec.geom; this.lastR = spec.R; this.setDepth(spec.R);   // (the waist's bracket follows the params at once, as the card's picture does)
    const key = [dq.toFixed(2), spec.geom.len, spec.geom.waist, spec.geom.trans, spec.geom.red.toFixed(4), spec.s.toFixed(4), spec.site.toFixed(3)].join('|');
    if (goal && key !== this.key) {
      this.key = key; moved = true;
      // (built in steps over the next frames, swapped in whole when done: built here it was 24 to 30 ms of wires and sleeve inside the engine frame that
      //  brought a TIPS patient, node, "engine: vessel data" 23 to 27 ms in the frame walk. The first frame of the page, under the splash, builds it at once)
      this.job = this.rebuildSteps(spec);
      if (instant) this.runJob(Infinity);
    }
    if (moved) this.dirty = true;
    return moved;
  }

  /** The stent's depth moves toward the camera by a little over two of its tube's radii: its own far wires clear the vessel's front wall, a vessel crossing
      in front still hides it (STENT_DEPTH_PUSH). */
  private setDepth(R: number): void { const v = stentDepthPush(R); for (const o of this.objects) o.setDepthPush(v); }

  /** The stent's build for a new shape, in steps (`runJob`); null when the shown one is current. */
  private job: Generator<void, void, void> | null = null;
  /** Whether a new shape is still being built (it goes on whole when done). */
  get building(): boolean { return this.job !== null; }
  /** Runs the build for about `ms` (at least one step). True while more is left. */
  private runJob(ms: number): boolean {
    const job = this.job;
    if (!job) return false;
    // (real time: `ms` is the build's cost a frame, which page time shrinks at the audit's or the snapshot's speed)
    const end = clock.nowReal() + ms;
    do { if (job.next().done) { if (this.job === job) this.job = null; return false; } } while (clock.nowReal() < end);
    return true;
  }
  /** The same pieces the stent was built from in one go, each a step; the five tubes go on together at the end, so a frame never shows half a stent. */
  private *rebuildSteps(spec: StentSpec): Generator<void, void, void> {
    const p = yield* buildStentSteps(spec);
    yield;
    const wr = Math.min(p.wireR, WIRE_MAX_R), near = p.wires.map((w) => w.slice(0, RING_STEPS + 1)), far = p.wires.map((w) => w.slice(RING_STEPS));
    const wires = yield* mergeTubesSteps(near.map((w) => w.map((r) => ({ ...r, r: wr }))), WIRE_RADIAL);
    yield;
    const back = yield* mergeTubesSteps(far.map((w) => w.map((r) => ({ ...r, r: wr * BACK_R }))), WIRE_RADIAL);
    yield;
    const glint = yield* mergeTubesSteps(near.map((w) => w.map((r) => ({ ...r, r: wr * GLINT_R }))), WIRE_RADIAL);
    yield;
    const graft = yield* mergeTubesSteps([p.graft], GRAFT_RADIAL);
    const gold = yield* mergeTubesSteps([p.band.map((r) => ({ ...r, r: wr * 2.2 })), p.tab.map((r) => ({ ...r, r: wr * 1.8 }))], GOLD_RADIAL);
    yield;
    this.paths = p;
    swap(this.wires, wires); swap(this.back, back); swap(this.glint, glint); swap(this.graft, graft);
    this.graft.setShadowRadius(p.graft.reduce((s, r) => s + r.r, 0) / Math.max(1, p.graft.length));   // (the sleeve's mean radius: the shadow keeps its proportions)
    swap(this.gold, gold);
    this.narrowVessel(spec, p);
    this.apply();
    this.dirty = true;
  }

  /** The vessel narrows with the stent: the shader shrinks the tube by `narrow` at each vertex, by its place along the stent. */
  private narrowVessel(spec: StentSpec, p: StentPaths): void {
    const g = this.vessel?.toonMesh.geometry; if (!g) return;
    const nar = g.getAttribute('narrow') as BufferAttribute | undefined, uv = g.getAttribute('uv') as BufferAttribute;
    if (!nar) return;
    for (let i = 0; i < nar.count; i++) {
      const a = uv.getX(i) * this.L - INSET;
      if (a < 0 || a > (spec.shuntA ?? spec.A)) { nar.setX(i, 0); continue; }
      const f = (a / (spec.shuntA ?? spec.A)) * (p.profile.length - 1), i0 = Math.min(p.profile.length - 2, Math.floor(f)), r = p.profile[i0]! + (p.profile[i0 + 1]! - p.profile[i0]!) * (f - i0);
      nar.setX(i, 1 - r);
    }
    nar.needsUpdate = true;
  }

  /** A slide that asks whether to place the stent draws it as a ghost (capture 52ef8e63, TIPS complete 3): its share of the full look, eased on the stent's own clock. */
  setGhost(on: boolean, instant = false): void { this.ghostGoal = on ? GHOST_SHARE : 1; if (instant) this.ghost = this.ghostGoal; this.dirty = true; }
  private ghost = 1;
  private ghostGoal = 1;
  /** Drawn as a ghost now or going to be (a slide asking whether to place one): the audit's figure claims leave it out (audit/figure-scene.ts). */
  get isGhost(): boolean { return this.ghostGoal < 1; }

  private apply(): void {
    // the stent opens as a front from its portal (distal) end to the hepatic vein (proximal) end (stent-deploy.ts); its strength fades up only over the first of that
    const dep = stentDeploy(this.amount), a = dep.alpha * this.ghost;
    for (const o of this.objects) o.setReveal(dep.front);
    for (const o of this.objects) o.present();   // (the stent's own eased share is the whole fade: a part leaves the list when it reaches nothing)
    const w = this.paths ? 1 : 0;
    this.graft.setAlpha(w * a * GRAFT_ALPHA); this.back.setAlpha(w * a * BACK_ALPHA); this.wires.setAlpha(w * a * FRONT_ALPHA); this.glint.setAlpha(w * a * GLINT_ALPHA); this.gold.setAlpha(w * a * GOLD_ALPHA);
    this.graft.setShadowAlpha(a);   // (the sleeve is nearly clear, its shadow is not: it follows the stent's own share)
    if (this.lastPalette) { for (const o of this.objects) o.applyPalette(this.lastPalette); this.paintWire(); }
    // the Circuit draws the stent on the shunt's own tube (the device is the body's, and fades with it): the same share, so both ease with the stent's own clock
    this.vessel?.setStent(this.paths ? a : 0, INSET / this.L, 1 - INSET / this.L, this.paths && this.paths.bareEnd < this.paths.graftEnd ? bareHalfWidths(this.dq) : 0);
    this.vessel?.setStentReveal(dep.front);   // (the Circuit's stent opens the same way, on the lane's own course)
    if (!this.paths) return;
    // the vessel's own narrowing eases with the stent: it is only there while the stent is
    if (a < 0.999 && this.vessel) { /* the vessel keeps the narrowing while it fades; the stent leaves with the vessel */ }
  }

  /** The waist's bracket (labels/waist-bracket.ts): the scene points where its flat floor starts and ends on the stent's axis (written into `a` and `b`), the stent's radius, and how much shows
   *  (the waist's own ramp times the stent's amount, so it eases with both). Null with no stent built. */
  waistMark(a: Vector3, b: Vector3): { r: number; shown: number } | null {
    const g = this.geom;
    if (!g || !this.paths) return null;
    const sp = waistSpan(g) as { a1: number; b1: number }, A = this.ownA(), c = this.course;
    c.curve.getPointAt(Math.min(1, Math.max(0, (INSET + sp.a1 * A) / c.L)), a);
    c.curve.getPointAt(Math.min(1, Math.max(0, (INSET + sp.b1 * A) / c.L)), b);
    return { r: this.lastR, shown: this.amount * Math.min(1, Math.max(0, ((g.red || 0) - 0.004) / 0.03)) };
  }

  /** The waist's own stretch of the stent's axis (the curve, not the chord between its ends): `out.length` points from where the flat floor starts
   *  to where it ends, equally spaced along the curve (the bracket follows it). */
  waistAxis(out: Vector3[]): boolean {
    const g = this.geom;
    if (!g || !this.paths || out.length < 2) return false;
    const sp = waistSpan(g) as { a1: number; b1: number }, A = this.ownA(), c = this.course, k = out.length - 1;
    for (let i = 0; i <= k; i++) {
      const at = sp.a1 + (sp.b1 - sp.a1) * (i / k);
      c.curve.getPointAt(Math.min(1, Math.max(0, (INSET + at * A) / c.L)), out[i]!);
    }
    return true;
  }

  /** Eases the amount. True while it moves (or draws once more). */
  update(dtMs: number): boolean {
    const building = this.runJob(STENT_BUILD_MS);
    let moving = this.dirty || building; this.dirty = false;
    if (this.ghost !== this.ghostGoal) {
      const k = Math.min(1, dtMs / FADE_MS) * (1 - GHOST_SHARE);
      this.ghost = Math.abs(this.ghostGoal - this.ghost) <= k ? this.ghostGoal : this.ghost + Math.sign(this.ghostGoal - this.ghost) * k;
      this.apply(); moving = true;
    }
    // (a stent coming in waits for its first build: it opens from its portal end once it is there, never a part of it shown late)
    if (this.amount !== this.goal && !(this.goal > 0 && !this.paths)) {
      const k = Math.min(1, dtMs / (this.goal ? STENT_DEPLOY_MS : STENT_RETRACT_MS));
      this.amount = Math.abs(this.goal - this.amount) <= k ? this.goal : this.amount + Math.sign(this.goal - this.amount) * k;
      this.apply(); moving = true;
    }
    return moving;
  }

  dispose(): void { for (const o of this.objects) o.dispose(); }
}
