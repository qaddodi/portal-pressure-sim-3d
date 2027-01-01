// The disease layer: everything the patient's illness changes on the figure besides the vessels' own width and colour (B3), driven from one engine frame and the patient's
// parameters, on the one clock. Organs (the liver's shape and dusk, the spleen's size and ghost, the grey of a lens), the ascites pool, clots, the plexuses and the cavernoma,
// the bleed. `feed` takes the newest model state (cheap, call it whenever a frame arrives); `update(now)` eases and returns true while something moves.
//   const d = new DiseaseLayer(shared, vesselObjects); scene.add(d.group); d.applyLook(look, palette);
//   d.feed(frame, params, healthyP, { instant, presence, recruit });  …  in the clock's render phase: if (d.update(now)) clock.invalidate('disease');
import { Group, Matrix4, type Object3D } from 'three';
import type { CelObject, CelShared } from '../materials/cel.ts';
import type { Palette } from '../palette.ts';
import type { LookId } from '../../looks/looks.ts';
import { OrganLayer } from '../organs/layer.ts';
import { captureStillOn } from '../../shared/a11y/motion.ts';
import { AscitesLayer } from './ascites.ts';
import { BleedLayer } from './bleed.ts';
import { tearPoint } from './tear.ts';
import { ClampLayer } from './clamps.ts';
import { Landmarks } from './landmarks.ts';
import { ScopeRing } from './scope-ring.ts';
import { EmbolMarks } from './embol-marks.ts';
import { SplenicTie } from './splenic-tie.ts';
import { varixWale } from '../vessels/varix-bead.js';
import { ClotLayer, clotPrepareJobs } from './clots.ts';
import { liverCut, meshEdgeSteps } from './liver-edge.ts';
import { poolFade } from './kit/fluid-step.js';
import { stepsOf } from '../prepare.ts';
import { bloodColour } from './paint.ts';
import { Eased, FluidFollow } from './follow.ts';
import { StrandLayer } from './strands.ts';
import { LiverWeep } from './weep.ts';
import { liverOverflow, weepAmount } from './dew.ts';
import { type BodyTargets, type DiseaseFrame, type DiseaseParams, bodyTargets } from './targets.ts';
import { clock, MOTION_HITCH_MS } from '../../clock/frame.ts';
import { figureMetricsOf } from '../../engine/figure-frame.ts';
import { lapTimer } from '../any-moving.ts';

export type { BodyTargets, DiseaseParams };
export { bodyTargets } from './targets.ts';

/** How long a frame spends making the first pool (ms of real time; the step that crosses it still runs). */
const POOL_WARM_MS = 2;
type FrameData = DiseaseFrame & { Q: ArrayLike<number>; Qf?: ArrayLike<number>; D: ArrayLike<number> };
export interface FeedContext {
  /** a new patient or the first frame: nothing eases across it */
  instant?: boolean;
  /** a vessel's presence 0 or 1 (the vessels' own tracks) */
  presence: (id: string) => number;
  /** a collateral's recruitment 0..1 */
  recruit: (id: string, f: { D: ArrayLike<number> }) => number;
}

export class DiseaseLayer {
  readonly group = new Group();
  readonly organs: OrganLayer;
  readonly clots: ClotLayer;
  readonly strands: StrandLayer;
  readonly ascites = new AscitesLayer();
  readonly bleed: BleedLayer;
  /** the narrowings (stenosis) and their arrowheads */
  readonly clamps: ClampLayer;
  /** the flank line (ascites) and the navel's ring (caput medusae) */
  readonly landmarks = new Landmarks();
  /** the scope ring on the varices (the scope view's way in; the talk and the lens ask for it) */
  readonly scopeRing = new ScopeRing();
  /** the ring and X on an embolized vessel (embol-marks.ts) */
  readonly embolMarks = new EmbolMarks();
  /** the splenic artery and the tie on it, while it is ligated (splenic-tie.ts) */
  readonly splenicTie: SplenicTie;
  /** the liver weeping the lymph its lymphatics cannot carry: dew, running drops and a faint glow on its lower edge (weep.ts), wherever the patient's liver overflows */
  readonly weep = new LiverWeep();
  /** how much dew the liver's overflow makes, eased */
  private weepAmt = new Eased(0, 0.25, 0.002);
  private readonly liverM = new Matrix4();
  private fluid = new FluidFollow();
  private bandsShown = new Eased(0, 0.2, 0.01);
  private frame: FrameData | null = null;
  private stenosis: Record<string, number> = {};
  private ctx: FeedContext | null = null;
  private targets: BodyTargets | null = null;
  private instant = true;
  /** The next frame lands every ease at once (the snapshot's finish). */
  landAtOnce(): void { this.instant = true; this.organs.landAtOnce(); }
  private lastNow = -1;
  private moving = true;
  private lensGrey = false;
  /** the lens greys the organs; set by the scene when the colour lens changes */
  setLensGrey(on: boolean): void { this.lensGrey = on; this.organs.setLensGrey(on); this.moving = true; }

  constructor(shared: CelShared, vessels: readonly CelObject[]) {
    this.organs = new OrganLayer(shared);   // (built when the organs file is in: OrganLayer.build)
    this.clots = new ClotLayer();
    this.strands = new StrandLayer(shared);
    this.bleed = new BleedLayer(shared);
    this.embolMarks.bindShared(shared);
    this.splenicTie = new SplenicTie(shared);
    this.ascites.bindShared(shared);   // (the pool's sizes are screen pixels; the hull reads the light and the rest eye)
    this.clamps = new ClampLayer();
    for (const v of vessels) if (v.edge) this.clamps.bind(v.edge.id, v.toonMesh.geometry);
    // a clot is painted in its vein's own fragment shader (plan 26): the layer writes its uniforms to the vein's pieces
    this.clots.bindPieces(vessels);
    this.group.add(this.organs.group, this.landmarks.group, this.scopeRing.group, this.embolMarks.group, this.ascites.group, this.clots.group, this.strands.group, this.bleed.group);
    this.group.add(this.weep.group, this.splenicTie.group);
  }

  applyLook(look: LookId, p: Palette): void {
    this.splenicTie.applyLook(p);
    this.organs.applyLook(p); this.organs.setBlood(bloodColour()); this.clots.applyLook(look, p); this.strands.applyLook(p, look); this.bleed.applyLook(look, p); this.landmarks.applyLook(look); this.scopeRing.applyLook(look); this.embolMarks.applyLook(look); this.ascites.applyLook(look); this.weep.applyLook(look); this.moving = true;
  }
  /**
   * What the layer makes ahead in the quiet background (scene/prepare.ts): the hepatic veins' wall data, so the first clot on a vein reads it made, and the liver's lower edge, which the
   * first ascites read in its frame. Each is safe to run when its first ask made it.
   */
  prepareJobs(): [string, () => boolean | void][] { return [...clotPrepareJobs(), ['liver edge', stepsOf(meshEdgeSteps)]]; }
  setPhone(phone: boolean): void { this.splenicTie.setPhone(phone); this.organs.setPhone(phone); this.clots.setPhone(phone); this.strands.setPhone(phone); this.moving = true; }

  /** The newest model state. `params` are the patient's parameters (null until the first preset loads); `healthyP` the healthy node pressures. */
  feed(f: FrameData, params: DiseaseParams | null, healthyP: ArrayLike<number> | null, ctx: FeedContext, jump = false): void {
    this.frame = f; this.ctx = ctx;
    this.targets = bodyTargets(f, params ?? {}, healthyP);
    this.stenosis = { ...(params?.stenosis ?? {}) };
    if (jump || ctx.instant) this.instant = true;
    this.organs.setBody(this.targets, this.instant);
    this.moving = true;
  }

  /** The ascites volume shown now (mL, eased): the abdominal wall the paracentesis needle crosses follows it. */
  get fluidMl(): number { return this.fluid.shown; }
  /** The ascites volume the patient is going to (mL, not eased): what the whole-figure Fit frames (camera/whole.ts), so the camera moves once as the water comes. */
  get fluidGoalMl(): number { return this.targets?.ascites ?? 0; }

  /** The frame's time record (the scene's systemMs) the parts' laps go into; none in a test that builds the layer alone. */
  parts: Record<string, number> | null = null;
  /** Steps everything on the clock; true while anything moves (draw another frame). */
  update(now: number, flowRate = 1, motionDt?: number): boolean {
    // (`motionDt`: the frame's motion in ms, the clock's ONE stall rule, which scales with the page's speed; its own 0.1 s cap held every ease to 0.1 s of page time a frame,
    //  so at the snapshot's 100x the disease moved for 290 ms of real frames after the slide stood still, 12 Dec. A hand-turned call without it keeps the cap.)
    const dt = motionDt !== undefined ? Math.max(0, motionDt) / 1000 : this.lastNow < 0 ? 0.016 : Math.min(clock.hitchCap(MOTION_HITCH_MS) / 1000, (now - this.lastNow) / 1000);
    this.lastNow = now;
    const t = this.targets, f = this.frame, ctx = this.ctx;
    let moving = this.moving;
    this.moving = false;
    this.ambientOnly = false;
    moving = this.scopeRing.step(dt) || moving;
    if (!t || !f || !ctx) return this.organs.update(now, motionDt) || moving;
    // (the static capture draws a state once: every ease lands in that frame, as the organs' do: organs/layer.ts)
    const inst = this.instant || captureStillOn(); this.instant = false;
    // (each part's time into the frame's record, named 'disease: ...': a slow disease frame says which part it was, ?perf and the snapshot log; 12 Dec: one frame of 248 ms unnamed)
    const lap0 = this.parts ? lapTimer(this.parts) : (_: string): void => {};
    // (the first part that reported motion this frame, for the snapshot log: which part keeps the clock awake)
    this.firstMover = '';
    const lap = (n: string): void => { lap0(n); if (moving && !this.firstMover) this.firstMover = n; };
    this.organs.parts = this.parts;
    // (the stomach pool's ripple going round is ambient, as the ascites surface's is: nothing in it is a change. It counted as an ease, so a bleeding slide's figure never rested and
    //  the snapshot waited 2 x 400 ms on it, his 12 Dec b057eeac run: Variceal bleed 8 and 18, "disease: organs ripple")
    const organsMoving = this.organs.update(now, motionDt), poolRipple = organsMoving && this.organs.rippleOnly;
    moving = (organsMoving && !poolRipple) || moving;
    lap(`disease: organs ${this.organs.whyMoving}`);
    this.embolMarks.setSpleen(this.organs.spleenMark(), this.organs.spleenGone);   // (the removed spleen's ring and X follow the ghost's own ease)
    this.ascites.setDim(this.organs.figureDim);   // (the pool dims with the organs, on their own eased value)
    const ls = this.organs.liverShown;
    // (the first pool is made a step a frame and held back until then: made in one frame it was 29 ms in node; a capture's still frame makes it whole)
    const made = !(poolFade(Math.max(t.ascites, this.fluid.shown)) > 0 || liverCut(ls.congestion) > 0) || this.warmPool(t.ascites, captureStillOn());
    if (made) this.ascites.setLiver(ls.cirrhosis, ls.congestion);   // (the liver cut: the straw stays off a congested liver)
    moving = this.fluid.follow(t.ascites, dt, inst) || moving || !made;
    this.ascites.set(made ? this.fluid.shown : 0);
    lap('disease: fluid');
    const rippling = this.ascites.step(dt, flowRate);   // (the ripple runs with the eased flow rate, the slosh with the level's speed, the Living fluid switch glides)
    this.organs.setBowelLift(this.ascites.bulge / 34 * 26);
    this.landmarks.setAscites(made ? this.fluid.shown : 0);
    moving = this.landmarks.setCaput(ctx.recruit('C3', f), dt, inst) || moving;
    lap('disease: ascites');
    moving = this.clots.set(t.thrombus, dt, inst, f.D) || moving;
    moving = this.splenicTie.set(t.splenicTie, dt, inst) || moving;
    lap('disease: clots');
    moving = this.clamps.set(this.stenosis, ctx.presence, dt, inst) || moving;
    moving = this.bandsShown.to(t.bands, dt, inst) || moving;
    const m = figureMetricsOf(f) ?? {};
    lap('disease: clamps');
    const weeping = this.stepWeep(now, dt, inst, m, flowRate);
    lap('disease: weep');
    moving = weeping.eased || moving;
    moving = this.strands.set({
      presence: ctx.presence, recruit: (id) => ctx.recruit(id, f), bands: this.bandsShown.value,
      varixD: { varix: (m.varix?.d as number | undefined) ?? null, gastricVarix: (m.gastricVarix?.d as number | undefined) ?? null },
      // the red wale: on the pressure lens only (the other lenses' colours are data), by the wall-stress ratio and the varix's size (stage-tubes.js)
      wale: this.lensGrey ? 0 : varixWale(!!(m.varix as { redWale?: boolean } | undefined)?.redWale, ((m.varix as { ratioMean?: number; ratio?: number } | undefined)?.ratioMean ?? (m.varix as { ratio?: number } | undefined)?.ratio) as number, t.varix.VAR),
    }, dt * 1000, inst) || moving;
    lap('disease: strands');
    // (the running jet is a loop, as the pool's ripple is: asked as a change, a bleeding slide drew the whole figure at the display's rate for as long as it was up)
    moving = (this.bleed.set(t.bleed, dt, inst, this.organs.poolShown, this.organs.rippleShown) && !this.bleed.loopOnly) || moving;
    const jet = this.bleed.loopOnly;
    lap('disease: bleed');
    this.organs.setStreamRun(this.bleed.run, this.bleed.openness);
    // the scope ring stands on the tear while a varix bleeds, so the ring and the words that name it are one place
    this.scopeRing.setCentre(t.bleed.active && t.bleed.site === 'VAR' ? tearPoint('VAR') : null);
    // (the ripple going round and the dew's own cycle are ambient: nothing eased)
    // (what kept it moving when no lap saw an ease: the ascites surface's slosh or a paused ripple, the dew's cycle, the pool's ripple.
    //  The snapshot log said "unnamed", 12 Dec)
    const still = poolRipple ? 'disease: pool ripple' : '';
    const quiet = weeping.cycling ? 'disease: weep' : jet ? 'disease: bleed' : still;
    if (!this.firstMover) this.firstMover = rippling ? `disease: ascites ${this.ascites.rippleOnly ? 'ripple' : 'slosh'}` : quiet;
    this.ambientOnly = !moving && (rippling || weeping.cycling || poolRipple || jet) && (!rippling || this.ascites.rippleOnly);
    return moving || rippling || weeping.cycling || poolRipple || jet;
  }
  private poolWarm: Generator<void, void, void> | null = null;
  private poolMade = false;
  private poolHeld = false;
  /** The first pool's making (ascites.ts warmSteps) for `ml`, 2 ms a frame, or `whole` now; true once made. */
  private warmPool(ml: number, whole: boolean): boolean {
    if (this.poolMade) return true;
    this.poolWarm ??= this.ascites.warmSteps(ml);
    const until = clock.nowReal() + POOL_WARM_MS;
    while (!this.poolWarm.next().done) {
      if (!whole && clock.nowReal() >= until) { this.poolHeld = true; return false; }
    }
    this.poolMade = true; this.poolWarm = null;
    if (this.poolHeld) this.ascites.holdBack();
    return true;
  }
  /** The liver's weeping, one frame: laid on the liver once it is built, its amount following the liver's lymph overflow (metrics.ascites) and nothing else: free play and every slide of
   *  every talk weep as the patient does (his "No dew" on free play, 9 Dec 2026). */
  private stepWeep(now: number, dt: number, inst: boolean, m: Record<string, unknown>, flowRate: number): { eased: boolean; cycling: boolean } {
    const lp = this.organs.liverParts;
    if (lp && !this.weep.bound) this.weep.bind(lp.geometry, lp.fade);
    const eased = this.weepAmt.to(weepAmount(liverOverflow(m.ascites as Parameters<typeof liverOverflow>[0])), dt, inst);
    if (!lp || !this.weep.bound) return { eased, cycling: false };
    // (the liver's matrix in this layer's frame: its group is scaled about its pivot as it shrinks)
    lp.group.updateMatrix(); this.organs.group.updateMatrix();
    this.liverM.multiplyMatrices(this.organs.group.matrix, lp.group.matrix);
    return { eased, cycling: this.weep.step(now, this.weepAmt.value, 1, this.organs.figureDim, flowRate, this.liverM) };
  }
  /** The last `update` moved only because the ascites surface's ripple goes round (nothing eased): ambient. */
  ambientOnly = false;
  /** What is drawn over every organ and can move on its own: the weeping's trails and drops, the pool's front. */
  overMeshes(): Object3D[] { return [...this.weep.group.children, this.ascites.fill]; }
  /** The first part of the last frame that reported motion (diagnosis only). */
  firstMover = '';

  /** The body's dissolve (the dive into the liver, the Circuit): the organs and the lines drawn on the body go with it. */
  setFade(f: number): void {
    this.body = f;
    this.organs.setFade(f);
    this.landmarks.setFade(f); this.scopeRing.setFade(f); this.embolMarks.setFade(f); this.clamps.setFade(f);
    // everything that lies on the anatomy goes with it, and what is made while it is away stays away (the Circuit has its own schematic of the disease)
    this.splenicTie.setFade(f);
    this.strands.setFade(f); this.clots.setFade(f); this.bleed.setFade(f); this.ascites.setFade(f);
    this.moving = true;
  }
  /** How much of the anatomy is shown now, 0..1 (the one value every overlay follows). */
  body = 1;

  dispose(): void {
    for (const o of [this.splenicTie, this.landmarks, this.scopeRing, this.embolMarks, this.clamps, this.organs,
      this.clots, this.strands, this.ascites, this.bleed, this.weep]) o.dispose();
  }
}
