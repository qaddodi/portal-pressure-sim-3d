// The lobule's host: its network (built once from the same layout geometry.ts holds), the model's state eased toward the engine's frame, the layers and their fades, the lens's
// ink context, the wedge's wash, what a tap lands on (pick.ts), the halo on a tapped part (mark.ts) and the out-of-focus neighbouring lobules (field.ts). It draws nothing
// of the lobule itself: every vessel, cell and mouth is the 3D lobule's (micro3d/lobule3d.ts), which reads its state from here (Mohammad 20 Nov 2026: "remove the 2D stuff from the code").
//
//   const lobule = new LobuleView(cel.shared, { look });           cel.scene.add(lobule.group);
//   lobule.setVisible(true);                                       // the view is on (nothing is stepped while it is off)
//   lobule.setModel(lobuleModel(frame, healthy));                  // from the engine frame; states ease in, nothing jumps
//   lobule.setLayers({ lymph: true, zones: false });               // the toolbar's Layers
//   lobule.startWash(now) / stopWash();                            // HVPG slide 5: the wedge's amber from the central vein out
//   lobule.update(now) → true while anything moves                 // called by the scene, in the clock's order
import { type Camera, type Group, Matrix4, Plane, type Ray, Vector2, Vector3 } from 'three';
import type { CelShared } from '../materials/cel.ts';
import { highlightColour } from '../palette.ts';
import type { LookId } from '../../looks/looks.ts';
import { FLOW_FADE_MS } from '../flow.ts';
import { weepAmount } from '../disease/dew.ts';
import type { LensId } from '../lenses/model.ts';
import { shownLens } from '../lenses/in-view.ts';
import type { V3 } from './shots.ts';
import { type LobuleHit, type PickTube, lobuleHit } from './pick.ts';
import { buildBile } from './bile.ts';
import { type Course, type LobuleNet, buildLobule } from './geometry.ts';
import { type BloodBeat, type LobuleModel, easeToward, lymphProtein, lymphRate, lymphSeal, smooth } from './model.ts';
import { LOBULE_PALETTES } from './tones.ts';
import { LOBULE_R, lobuleToScene, slabZ } from './shots.ts';
import { LobuleMark } from './mark.ts';
import { lobuleWorld } from './frames.ts';
import type { InkContext } from './ink.ts';
import { washProgress } from './wash.ts';
import { FieldClient, NeighbourField, fieldQuantizer } from './field.ts';
import { focusCorners, hexAbout, lobUnwarp, lobWarp, unitShape, type UnitId, type UnitP, type UnitShape } from './geometry.ts';
import { VORONOI_MS } from './field.ts';
import { DISC_R, DUCT_R, LT_R, RS_N, congShare, inletRadius, lyTaper, sinRadius, twigR } from './widths.ts';
import { endTaper } from './lymph.ts';
import { defaultCanvas, type MakeCanvas } from './plate.ts';
import { lobClipUniforms } from './plate-gl.ts';
import { LobuleFade, LobuleRoot } from './one-fade.ts';
import { type CalloutSpot, calloutSpot, isCalloutName, CV_RING_AIR, TRACT_RING_R } from './callout-spot.ts';
import { stainGoal, type StainKind } from './trichrome.ts';
import { clock } from '../../clock/frame.ts';
import { smoothstep } from '../../shared/motion.ts';

/** Tags hang just over the plate (it is flat: a point any higher would slide against the tissue as the view turns). */
const ANCHOR_Z = 0.05;
const R = LOBULE_R;
/** The Bile layer's widest canaliculus and its canals of Hering (lobule radii). */
const BC_R = 0.0036, BH_R = 0.0075;
/** the three dark shares of a sinusoid kind that congestion widens (zone 3: 1 - smooth(0.24, 0.56, rho), at the middle of each generation): radiusAt's `1 + 1.5 congU z3`. */
/** Ids of the Bile layer's vessels for picking. */
const BILE_ID = 2_000_000;
/** the lymphatic caliber against the healthy flow: 1 at a normal rate. */
const lyWr = (lr: number, k: number) => 1 + k * smooth(1, 4, lr) - 0.12 * (1 - smooth(0.3, 1, lr));

// (zonemarks: the numbers 1 2 3 and their arrows across the lobule, zone-marks.ts; a slide's own, drawn by the captions)
// (units: the unit's outline drawn even for the Classic lobule, a slide's own (geometry.ts units); free play draws it only for a unit that is not the Classic one)
export interface LobuleLayers { lymph: boolean; zones: boolean; bile: boolean; trichrome: boolean; reticulin?: boolean; hne?: boolean; zonemarks?: boolean; units?: boolean }
export interface LobuleViewOptions { look?: LookId; canvas?: MakeCanvas }
/** How long the surround takes to grey (or come back) when the lens changes. */
const GREY_MS = 350;
/** The regular hexagon's corners and the Voronoi cell's they are eased onto (the k-th onto the k-th). */
const HEX6 = hexAbout([0, 0]);
/** (made the first time the Voronoi lobule is drawn: the cells are some 25 ms to make, kept off the boot) */
let focus6: ReturnType<typeof focusCorners> | null = null;

/** The eased scalars the 3D lobule reads (all move toward the model's targets). */
export interface Cur {
  fibSin: number; fibPre: number; fibPost: number; congU: number; septU: number; act: number; lum: number; nrhU: number;
  /** the portal venules' disease, 0..1 (model.ts psvdU): each tract's lumen and wall follow it (tract-venule.ts) */
  psvdU: number;
  flow: number; portal: number; art: number; lymphRate: number; seal: number; prot: number;
  /** how much of the lymph dew shows, 0..1 (disease/dew.ts weepAmount of the liver's overflow) */
  weep: number;
}
/** A drift of the lymph rate (times healthy) too small to widen a duct by a visible amount. */
const LYMPH_HAIR = 0.01;
const REST: Cur = { psvdU: 0, fibSin: 0, fibPre: 0, fibPost: 0, congU: 0, septU: 0, act: 0, lum: 1, nrhU: 0, flow: 1, portal: 1, art: 1, lymphRate: 1, seal: 0, prot: 1, weep: 0 };

export class LobuleView {
  /** The halo and the neighbouring field (the lobule itself is the 3D lobule's group). */
  /** The ONE fade of everything in this group (one-fade.ts): the lobule's tiles, tubes, marks, plate and the neighbours' ground all read it, and `group.setFade` is its only writer. */
  readonly fade = new LobuleFade();
  readonly group = new LobuleRoot(this.fade);
  readonly net: LobuleNet;
  private lens: LensId = 'pressure';
  private ref: ArrayLike<number> | null = null;
  private model: LobuleModel | null = null;
  readonly cur: Cur = { ...REST };
  /** The state the model asks for (what `cur` eases toward): the micro 3D lobule builds its tiles and marks for THIS once, and eases between the two builds, instead of rebuilding for every eased step. */
  get goalState(): Readonly<Cur> { return this.goal; }
  private goal: Cur = { ...REST };
  private layers: LobuleLayers = { lymph: true, zones: false, bile: true, trichrome: false, reticulin: false, hne: false, zonemarks: false };
  /** The stain the figure shows now (stain.ts): the Lobule3D's stepStain sets it, one kind at a time; the neighbouring lobules' tile is painted in it. */
  private stainShown: StainKind | null = null;
  setStainShown(s: StainKind | null): void { if (s !== this.stainShown) { this.stainShown = s; this.dirty = true; } }
  /** The layers' fades, 0..1 (each eases over FLOW_FADE_MS: nothing pops). */
  lyFade = 1;
  bileFade = 0;
  zoneFade = 0;
  /** The Bile layer's vessels (the canaliculi between plates, the canals of Hering) as things a tap can land on. */
  private readonly bilePick: PickTube[] = [];
  /** The surround's grey (a lens other than Pressure greys the neighbouring lobules as it greys the anatomy's liver), eased. */
  private greyK = 0;
  /** The out-of-focus neighbours. */
  readonly field: NeighbourField;
  /** The Voronoi lobule's warp (geometry.ts lobWarp): the six corners the lobule's own are laid onto, eased from the hexagon's to its Voronoi cell's with the field's cells
   *  (VORONOI_MS). One uniform object, shared by every part of the lobule that moves with it (Lobule3D's parts and plates, the field's tract clearing). */
  readonly warp = { value: hexAbout([0, 0]).map(([x, y]) => new Vector2(x, y)) };
  private warpK = 0;
  /** The unit in focus's clip (geometry.ts UNIT_CLIPS): written by the unit's ink as it eases (mark.ts UnitInk), read by every part and plate of the lobule. */
  readonly clip = lobClipUniforms();
  /** The warp's share now, 0 the regular hexagon to 1 the Voronoi cell. */
  get warpNow(): number { return this.warpK; }
  /** The halo on the part the learner tapped (mark.ts). */
  private mark: LobuleMark;
  private readonly fsQ = fieldQuantizer();
  private visible = false;
  private lastNow = -1;
  look: LookId;
  private washAt = -1;
  private washOn = false;
  private washK = 0;
  dirty = true;
  /** A tile painted in the field's worker was laid: the scene asks for a frame (the view is not stepped while nothing moves). */
  onTile: (() => void) | null = null;

  constructor(_shared: CelShared, opts: LobuleViewOptions = {}, net: LobuleNet = buildLobule()) {
    this.net = net;
    this.look = opts.look ?? 'light';
    const mk = opts.canvas ?? defaultCanvas;
    // (the tile is painted in a worker where there is one, field.ts FieldClient: a tile laid from it asks for a frame through the view's own dirty flag and the scene's next update)
    this.field = new NeighbourField((w, h) => { const c = mk(1); if (c) { c.width = w; c.height = h; } return c; }, opts.canvas ? null : new FieldClient(), opts.canvas ? null : new FieldClient());
    this.field.setWarp(this.warp);
    this.field.onTile = () => { this.dirty = true; this.onTile?.(); };
    this.field.mesh.name = 'lobule/field';
    this.group.add(this.field.mesh);
    this.group.add(this.field.voronoi);
    for (const c of buildBile(net)) this.bilePick.push({ id: BILE_ID + this.bilePick.length, kind: c.kind, pts: c.pts, ...(c.tri != null ? { tri: c.tri } : {}) });
    this.mark = new LobuleMark(this.group);
    this.applyLook(this.look);
    this.group.visible = false;
  }

  // ---- looks ----------------------------------------------------------------------------------------------------------------------

  applyLook(look: LookId): void {
    this.look = look; this.mark.setColour(highlightColour(LOBULE_PALETTES[look], 'portal')); this.dirty = true;
  }

  // ---- what the slide and the model say -------------------------------------------------------------------------------------------

  setVisible(v: boolean): void {
    this.visible = v; this.group.visible = v; this.field.setLive(v); this.dirty = true; if (!v) { this.washOn = false; this.washK = 0; }
    if (v) { this.wantTissue(); this.greyK = this.greyGoal(); this.field.setGrey(this.greyK); }
  }
  get isVisible(): boolean { return this.visible; }

  /** Targets from the engine's frame (lobuleModel). They ease in; nothing jumps. */
  setModel(m: LobuleModel, beat?: BloodBeat): void {
    this.model = m;
    const g = this.goal;
    g.fibSin = m.fibSin; g.fibPre = m.fibPre; g.fibPost = m.fibPost; g.congU = m.congU; g.septU = m.septU; g.act = m.act; g.psvdU = m.psvdU ?? 0; g.nrhU = m.nrhU ?? 0;
    g.lum = m.zone.sin ** -0.12;   // (radiusAt: the sinusoid's width is / sin^0.12 and, by zone 3's share of each generation, x (1 + 1.5 congU))
    // (the blood's speed follows the heart: the live beat's flow when there is one, the shown mean's otherwise; the colours, widths and readings above are the steady model's)
    g.flow = beat ? (beat.rev ? -Math.abs(beat.flow) : Math.abs(beat.flow)) : m.rev.sin ? -Math.abs(m.flow) : Math.abs(m.flow);
    g.portal = m.rev.pre ? -Math.abs(m.portal) : Math.abs(m.portal);
    g.art = Math.abs(m.art);
    g.lymphRate = Math.min(6, Math.max(0.2, lymphRate(m)));
    g.seal = lymphSeal(m); g.prot = lymphProtein(m);
    g.weep = weepAmount(m.lyOver ?? 0);
    this.dirty = true;
  }
  /** The state at once, no ease (the view opens on the first frame already as the model has it). */
  snapModel(m: LobuleModel, beat?: BloodBeat): void { this.setModel(m, beat); Object.assign(this.cur, this.goal); this.dirty = true; }

  setLayers(l: Partial<LobuleLayers>): void { this.layers = { ...this.layers, ...l }; this.dirty = true; }
  /** The way the lobule is drawn (geometry.ts units; Show > Lobule drawn as, and the slides of Inside the lobule that compare them). */
  private unit: UnitId = 'classic';
  setUnit(u: UnitId): void { if (u !== this.unit) { this.unit = u; this.dirty = true; } }
  get currentUnit(): UnitId { return this.unit; }
  /** The unit whose outline the figure draws now: the one chosen, unless it is the Classic lobule and no slide asks for its outline (free play draws the plain lobule as ever). */
  get unitDrawn(): UnitShape | null { return this.unit !== 'classic' || this.layers.units ? unitShape(this.unit) : null; }
  get currentLayers(): Readonly<LobuleLayers> { return this.layers; }

  /** The colour lens the vessels wear (the Layers menu's, as the lobule colours its lumen by it): the figure's lens where the lobule defines it, Pressure where it does not (lenses/in-view.ts). */
  setLens(lens: LensId): void { this.asked = lens; const s = shownLens('lobule', lens); if (s === this.lens) return; this.lens = s; this.dirty = true; }
  /** The lens the lobule draws (its own, after in-view.ts); `askedLens` is the figure's, for a view that reads the lobule's model under its own lens (the sinusoid). */
  get currentLens(): LensId { return this.lens; }
  get askedLens(): LensId { return this.asked; }
  private asked: LensId = 'pressure';
  /** Every lens but Pressure (and the neutral one) greys the anatomy's organs; the neighbouring lobules take the same grey. */
  private greyGoal(): number { return this.lens !== 'pressure' && this.lens !== ('neutral' as LensId) ? 1 : 0; }
  /** The tissue the field should show: the model's targets (painted once per state, not every eased frame). */
  /** Asks the neighbours' tile while hidden (the priming), so the first zoom in finds it laid (it was first asked at the first shown frame). */
  primeField(): void { this.wantTissue(); }
  // (the stain asked for, not the one shown: the tile is painted once for it, not first for the Gross while the layers arrive)
  private wantTissue(): void { this.field.want(this.look, this.fsQ(this.goal), stainGoal(this.layers) ?? this.stainShown); }
  /** The node pressures the Change, Congestion and `since` lenses count from (the healthy patient's, a pinned moment's, a slide's). */
  setReference(ref: ArrayLike<number> | null): void { this.ref = ref; this.dirty = true; }
  /** What the vessels' colour is worked out from now (the sinusoid view colours its lumen the same way); null before the first model. */
  inkContext(): InkContext | null { return this.model ? { lens: this.lens, look: this.look, model: this.model, ref: this.ref, fibSin: this.cur.fibSin } : null; }

  /** The wedge's wash begins counting from when the view landed. Only a slide that says `wash` turns it on. */
  startWash(landedAtMs: number): void { this.washOn = true; this.washAt = landedAtMs; this.dirty = true; }
  stopWash(): void { this.washOn = false; this.washK = 0; this.dirty = true; }
  get washProgress(): number { return this.washK; }

  // ---- the frame ------------------------------------------------------------------------------------------------------------------

  /** Steps the state on the clock. Returns true while anything moves (a state easing, the wash, a fade): the scene draws another frame. */
  update(now: number): boolean {
    if (!this.visible) { this.lastNow = -1; return false; }
    const dt = this.lastNow < 0 ? 16 : Math.min(clock.hitchCap(100), now - this.lastNow);
    this.lastNow = now;
    let moving = this.dirty;
    this.dirty = false;
    // (nothing here draws the blood's speed, and a hair of lymph drift is no wider duct: both landed at once, or a running patient held this view at full rate for ever)
    const c = this.cur, g = this.goal;
    c.flow = g.flow; c.portal = g.portal; c.art = g.art;
    if (Math.abs(g.lymphRate - c.lymphRate) < LYMPH_HAIR) c.lymphRate = g.lymphRate;
    // (under the wide field frame the lobule in focus is dissolved whole: its eases are unseen, so they land at once and a patient drifting a hair each engine frame keeps no frame awake)
    if (this.field.sharpShown >= 1) Object.assign(this.cur, this.goal);
    // lint-ok unsafe-cast: easeToward walks a model's numeric keys; the model type has no index signature (as it was before this line moved)
    else if (easeToward(this.cur as unknown as Record<string, number>, this.goal as unknown as Record<string, number>, dt)) moving = true;
    // the layers fade in and out (the ducts shrink to nothing, never pop). Reduce Motion keeps every one of these times: they are fades and fills, not travel (a11y/motion.ts, 4 Dec M-02)
    const k = Math.min(1, dt / FLOW_FADE_MS);
    const step = (v: number, goal: number) => (Math.abs(goal - v) <= k ? goal : v + Math.sign(goal - v) * k);
    const ly = this.layers.lymph ? 1 : 0, bi = this.layers.bile ? 1 : 0, zo = this.layers.zones ? 1 : 0;
    if (this.lyFade !== ly || this.bileFade !== bi || this.zoneFade !== zo) {
      this.lyFade = step(this.lyFade, ly); this.bileFade = step(this.bileFade, bi); this.zoneFade = step(this.zoneFade, zo); moving = true;
    }
    if (this.mark.step(dt)) moving = true;
    this.wantTissue();
    const vg = this.unitDrawn?.id === 'voronoi' ? 1 : 0;
    this.field.setVoronoi(vg === 1);
    if (this.warpK !== vg) {
      const k = dt / VORONOI_MS; this.warpK = Math.abs(vg - this.warpK) <= k ? vg : this.warpK + Math.sign(vg - this.warpK) * k; moving = true;
      const t = this.warpK * this.warpK * (3 - 2 * this.warpK);
      this.warp.value.forEach((w, i) => { const h = HEX6[i]!, c = (focus6 ??= focusCorners())[i]!; w.set(h[0] + (c[0] - h[0]) * t, h[1] + (c[1] - h[1]) * t); });
    }
    if (this.field.step(dt)) moving = true;
    const gGoal = this.greyGoal();
    if (this.greyK !== gGoal) {
      const gk = dt / GREY_MS; this.greyK = Math.abs(gGoal - this.greyK) <= gk ? gGoal : this.greyK + Math.sign(gGoal - this.greyK) * gk;
      this.field.setGrey(smoothstep(this.greyK)); moving = true;   // (eased where it is drawn, 19 Dec motion mock)
    }
    if (this.washOn) { const kk = washProgress(now - this.washAt); if (kk !== this.washK) { this.washK = kk; moving = true; } if (kk < 1) moving = true; }
    return moving;
  }

  /** A vessel's radius at its sample i as drawn now, in lobule radii: radiusAt (widths.ts) with the state's widening and narrowing. */
  radiusNow(t: PickTube, i: number): number {
    const c = this.cur, k = t.kind, n = t.pts.length;
    if (k === 's0' || k === 's1' || k === 's2' || k === 'an') { const rho = (t as Course).rho[i]!; return sinRadius(k, rho) * c.lum * (1 + 1.5 * c.congU * congShare(rho)); }
    if (k === 'in') return inletRadius(i, n, Math.hypot(t.pts[i]![0] - t.pts[0]![0], t.pts[i]![1] - t.pts[0]![1])) / (1 + 0.45 * c.fibPre);
    if (k === 'tw') return twigR(i / (n - 1), RS_N);
    if (k === 'lt' || k === 'lv') return LT_R * lyWr(c.lymphRate, 0.4);
    if (k === 'ly') return DUCT_R * lyTaper((t as Course).rho[i]!) * endTaper(t as Course, i) * lyWr(c.lymphRate, 0.45);
    if (k === 'bs') return BC_R;
    return BH_R;
  }
  /** How much each sinusoid generation is widened (congested zone 3) or narrowed (capillarized) now, as a share of its healthy radius. */
  /** The sinusoids' widening now: radius x (whole + share x congShare(rho)) (widths.ts), the same at every place along every course. */
  /** A sinusoid's share of its healthy radius now at rho. */
  sinScaleAt(rho: number): number { return this.cur.lum * (1 + 1.5 * this.cur.congU * congShare(rho)); }
  get sinSwell(): { whole: number; share: number } { return { whole: this.cur.lum - 1, share: this.cur.lum * 1.5 * this.cur.congU }; }
  /** The inlet venules' share of their healthy radius (they narrow with presinusoidal fibrosis). */
  get inletScale(): number { return 1 / (1 + 0.45 * this.cur.fibPre); }

  /** The central vein's radius as drawn now (lobule radii). */
  get cvRadiusNow(): number { return (DISC_R.cv + 0.05 * this.cur.congU) * (1 - 0.3 * this.cur.fibPost); }

  /** What a tap at lobule-plane point (x, y) (lobule radii, y down) is, with `pxPerR` screen pixels to a radius (pick.ts). */
  hit(x: number, y: number, pxPerR: number): LobuleHit | null {
    return lobuleHit(this.net, [...this.net.courses, ...this.bilePick], {
      septU: this.cur.septU, lymphOn: this.layers.lymph, bileOn: this.layers.bile, radius: (t, i) => this.radiusNow(t, i), cvRadius: this.cvRadiusNow, pxPerR,
    }, x, y);
  }

  /** The hit under a world ray (the plate lies in the group's z = 0): the ray's point on the plate in lobule radii, and the screen pixels to a radius there, from the camera and the canvas size. */
  hitRay(ray: Ray, camera: Camera, canvas: { w: number; h: number }): LobuleHit | null {
    this.group.updateWorldMatrix(true, false);
    const inv = new Matrix4().copy(this.group.matrixWorld).invert();
    const local = ray.clone().applyMatrix4(inv), at = local.intersectPlane(new Plane(new Vector3(0, 0, 1), 0), new Vector3());
    if (!at) return null;
    const [x, y] = this.unwarpPt(at.x / R, -at.y / R);   // (the tap's place on the regular lobule the parts are drawn from)
    // screen pixels to a lobule radius: two points a radius apart on the plate, projected
    const a = new Vector3(at.x, at.y, 0).applyMatrix4(this.group.matrixWorld).project(camera), b = new Vector3(at.x + R, at.y, 0).applyMatrix4(this.group.matrixWorld).project(camera);
    const pxPerR = Math.max(1e-3, Math.hypot((b.x - a.x) * canvas.w * 0.5, (b.y - a.y) * canvas.h * 0.5));
    return this.hit(x, y, pxPerR);
  }

  // ---- tags, the halo, warming ----------------------------------------------------------------------------------------------------

  /** The plate point (lobule radii, y down) and ring radius a name stands at: a slide's callout place ('tract', 'sinusoid:mid', 'sinusoid:zone3', 'central', callout-spot.ts: on the net's own vessels, on the side the shots frame),
   *  the 'centre', or a triad ('triad:0' to 'triad:5'). The ring's radius is its own (a tract's 1.6 venule radii, a sinusoid's five lumens), the centre's the central vein's as drawn now with a little air. */
  private readonly spots = new Map<string, CalloutSpot>();
  private spotOf(name: string): { x: number; y: number; r: number } {
    if (name === 'central') { const c = calloutSpot(this.net, 'central'); return { x: c.x, y: c.y, r: this.cvRadiusNow * CV_RING_AIR }; }   // (the vein as drawn now, so the ring follows it as it dilates, with no motion of its own)
    if (isCalloutName(name)) { let c = this.spots.get(name); if (!c) { c = calloutSpot(this.net, name); this.spots.set(name, c); } return c; }   // (the net never changes: found once)
    if (name.startsWith('triad:')) { const t = this.net.triads[Number(name.slice(6))]; if (t) return { x: t.x, y: t.y, r: TRACT_RING_R }; }
    return { x: 0, y: 0, r: this.cvRadiusNow * 1.2 };
  }
  /** Scene (world) points of the places tags name (the lobule stands inside the liver, so these are points of the liver, a hundred times closer together than the lobule's own units). */
  anchor(name: string, out: V3 = [0, 0, 0]): V3 {
    const { x, y } = this.spotOf(name);
    return lobuleWorld(lobuleToScene(x, y, slabZ(x, y) + ANCHOR_Z, out), out);
  }
  /** The ring a slide's callout draws round a place (lobule-zoom-labels.js callRingAt). Returns the ring's edge point (along the plate's x axis), so pixels are measured from the camera. */
  ringEdge(name: string, out: V3 = [0, 0, 0]): V3 {
    const { x, y, r } = this.spotOf(name);
    return this.anchorAt(x + r, y, out);
  }
  /** A point of the plate (its own units, the plane the labels stand on) in the scene. */
  anchorAt(x: number, y: number, out: V3 = [0, 0, 0]): V3 { const [wx, wy] = this.warpPt(x, y); return lobuleWorld(lobuleToScene(wx, wy, slabZ(x, y) + ANCHOR_Z, out), out); }
  /** A point already in the warped lobule's place (a unit's outline, drawn where the cell is: mark.ts UnitInk) in the scene, not moved again. */
  anchorCell(x: number, y: number, out: V3 = [0, 0, 0]): V3 { return lobuleWorld(lobuleToScene(x, y, slabZ(x, y) + ANCHOR_Z, out), out); }
  /** A plate point of the regular lobule where the warp has it now (geometry.ts lobWarp), and back (lobUnwarp, for taps). */
  private corners(): UnitP[] { return this.warp.value.map((v) => [v.x, v.y] as UnitP); }
  warpPt(x: number, y: number): UnitP { return this.warpK === 0 ? [x, y] : lobWarp([x, y], this.corners()); }
  unwarpPt(x: number, y: number): UnitP { return this.warpK === 0 ? [x, y] : lobUnwarp([x, y], this.corners()); }

  /** Compiles the view's programs and uploads its buffers once, ahead of the dive (call at idle after boot, with the scene's renderer): the first open then draws without a hitch. */
  warm(gl: { compile?: (s: Group, c: unknown) => void }, camera: unknown): void {
    const was = this.group.visible;
    this.group.visible = true;
    try { gl.compile?.(this.group, camera); } finally { this.group.visible = was; }
  }

  /** Marks the part a tap landed on (null lets it go): a halo of its own shape that fades in and out. */
  setMark(hit: LobuleHit | null): void {
    this.mark.set(hit, { net: this.net, tubes: [...this.net.courses, ...this.bilePick], cvRadius: this.cvRadiusNow, septU: this.cur.septU, radius: (t, i) => this.radiusNow(t, i) });
    this.dirty = true;
  }

  dispose(): void { this.mark.dispose(); this.field.dispose(); }
}
