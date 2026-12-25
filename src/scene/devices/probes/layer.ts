// The Tests devices on the figure (B11): the Doppler probe, the FibroScan probe and the endoscope with its EUS needle. They follow `useProbes` (state.ts; bind-tests.ts keeps it in step with the
// Tests card), ease in and out, and leave when the figure goes to the Circuit (like the other devices). `update` is called from the scene's frame and answers whether it needs another.
import { Box3, Group, Vector3 } from 'three';
import type { CelShared } from '../../materials/cel.ts';
import type { Palette } from '../../palette.ts';
import { DopplerProbe } from './doppler-probe.ts';
import { FibroProbe } from './fibro-probe.ts';
import { EndoScope, prepareEso, type EusDrive, type ScopeDrive } from './scope.ts';
import { nothing, stepsOf } from '../../prepare.ts';
import { glueTarget3 } from '../glue-cast.ts';
import { useProbes, type FibroOrgan } from './state.ts';
import type { ScreenEnv } from './screen.ts';
import type { OrganEdge } from './fibro-place.ts';
import { probeLabel } from '../../labels/probe-labels.ts';
import { ringsClaims, type RingRun } from './cover.ts';
import { basisAt, newBasis, type Box } from './screen.ts';
import { probeClaims } from '../../labels/probe-claims.ts';
import { dueRooms } from '../../labels/due-rooms.ts';
import { opensOf } from '../../compositor.ts';
import { clock } from '../../../clock/frame.ts';
import { captureStillOn } from '../../../shared/a11y/motion.ts';

/** How long a frame spends making the organ's edge mask the FibroScan rests on (ms of real time). */
const EDGE_MASK_MS = 2;

/** What the layer asks of the scene: an organ's box in the figure (null while it is not built), and the stiffness the FibroScan reads (kPa). */
export interface ProbeEnv { organBox(organ: FibroOrgan): Box3 | null; /** where an organ's silhouette is on a line (organ-edge.ts): the FibroScan tip rests there; tests leave it out */ organEdge?: OrganEdge; /** the organ's mask baked a step at a time (organ-edge.ts maskSteps), for the quiet background */ organMask?(organ: FibroOrgan): Generator<void, unknown, void> | null; kpa(organ: FibroOrgan): number | null; /** the screen the devices keep clear of the cards on (the scene's; tests leave it out) */ screen?: ScreenEnv; /** the EUS-PPG's procedure frame while it plays (null otherwise): the echoendoscope follows it */ eus?(): EusDrive | null; /** the procedure catheter's shaft while it stands out: labels keep clear of it as of the scope's */ catheter?(): { runs: readonly RingRun[]; alpha: number; at: Vector3 } | null }

const NONE: readonly string[] = [];
const OPENS_BY_SCOPE: readonly string[] = opensOf('endoscope');
/** True while the Tests card asks the scope to the Stomach site (its own, not a slide's placed scope): the figure frames the J and the junction behind the liver opens. */
function stomachAsked(): boolean { const e = useProbes.getState().endoscope; return e.on && e.site === 'gas' && e.mode === 'scope' && !e.place; }

/** Whether a device stands or is on its way in, from its opacity each frame: up is in, down is out, and it stays as it was while the number holds. */
function comesIn(): (alpha: number) => boolean {
  let last = 0, inn = false;
  return (a) => { if (a !== last) inn = a > last || a >= 0.95; last = a; return inn && a > 0; };
}

export class ProbeLayer {
  readonly group = new Group();
  readonly doppler: DopplerProbe;
  readonly fibro: FibroProbe;
  readonly scope: EndoScope;
  private last = -1;
  /** the scope is the glue slide's (a drive was given, or it is fading out where it stood) */
  private gluing = false;
  private readonly cb = newBasis();
  private readonly claim: Box[] = [];
  private readonly comes = { scope: comesIn(), cath: comesIn() };
  private readonly env: ProbeEnv;

  constructor(shared: CelShared, env: ProbeEnv) {
    this.env = env;
    this.group.name = 'test-devices';
    this.doppler = new DopplerProbe(shared); this.fibro = new FibroProbe(shared); this.scope = new EndoScope(shared);
    this.group.add(this.doppler.group, this.fibro.group, this.scope.group);
  }

  /** Steps the devices. `away`: the figure is off the body (the Circuit, a dive): they ease out. True while any moves. */
  update(now: number, away = false, drive: ScopeDrive | null = null): boolean {
    const dt = this.last < 0 ? 16 : Math.min(clock.hitchCap(100), now - this.last);
    this.last = now;
    const s = useProbes.getState();
    const on = (b: boolean) => b && !away;
    const a = this.doppler.update(dt, on(s.doppler.on), s.doppler.edge, s.doppler.seg, this.env.screen ?? null, now);
    // (the organ's edge mask the tip rests on is made 2 ms a frame when the background has not: made in the opening frame it was 29 ms in node; the probe comes in when it is made)
    const wait = on(s.fibro.on) && !this.edgeReady(s.fibro.organ);
    const f = this.fibro.update(dt, now, on(s.fibro.on) && !wait, s.fibro.organ, this.env.organBox, this.env.kpa(s.fibro.organ), this.env.screen ?? null, this.env.organEdge ?? null) || wait;
    let e: boolean;
    if (drive) {
      // the glue slide's procedure plays the scope (the procedure layer's frame, not the Tests card's store); the figure leaving the body takes it too
      this.gluing = true;
      e = this.scope.update(dt, !away, 'glue', 'pv', drive.u, drive.needle, drive, now);
    } else if (this.gluing) {
      // the procedure is off: the scope parked over the varix fades out where it stands
      e = this.scope.leave(dt);
      if (!e) this.gluing = false;
    } else if (s.endoscope.place && !on(s.endoscope.on)) {
      // a scope a slide's procedure stood at its station fades out where it stands (parkMs), never walking back up the esophagus
      e = this.scope.leave(dt);
    } else {
      const sc = s.endoscope, still = this.env.screen?.reduceMotion?.() ?? false;
      e = this.scope.update(dt, on(sc.on), sc.mode, sc.station, sc.u, sc.needle, this.env.eus?.() ?? null, now, !!sc.place, sc.site, still);
    }
    if (this.env.screen) this.writeLabels(s.doppler.edge, s.doppler.seg);
    this.loop = (f || e) && !a && (!f || this.fibro.loopOnly) && (!e || this.scope.loopOnly);
    return a || f || e;
  }
  private loop = false;
  private readonly maskJobs = new Map<FibroOrgan, Generator<void, unknown, void> | true>();
  /** True once the organ's edge mask is made; until then a slice of its making (`captureStillOn`: all of it). Tests with no `organMask` have none to wait for. */
  private edgeReady(organ: FibroOrgan): boolean {
    let job = this.maskJobs.get(organ);
    if (job === true) return true;
    job ??= this.env.organMask?.(organ) ?? undefined;
    if (!job) return true;
    const end = clock.nowReal() + EDGE_MASK_MS;
    do { if (job.next().done) { this.maskJobs.set(organ, true); return true; } } while (captureStillOn() || clock.nowReal() < end);
    this.maskJobs.set(organ, job);
    return false;
  }
  /** The last update moved only the FibroScan's tap and waves or a reading's ripples: loops, no change a still picture waits for. */
  get loopOnly(): boolean { return this.loop; }

  /** What the label layer draws of the devices: the FibroScan probe's screen number (labels/probe-labels.ts). */
  private writeLabels(edge: string, seg: string | null): void {
    const sc = probeLabel.scan, fp = this.fibro, at = fp.screenAt;
    sc.on = at.placed; sc.alpha = fp.shown; sc.x = at.x + at.dx; sc.y = at.y + at.dy; sc.turn = at.turn; sc.k = fp.reading; sc.tx = at.x; sc.ty = at.y; sc.shown = fp.shown;
    const dp = probeLabel.dop, dd = this.doppler;
    // (the labels are over every device, always (owner, 2 Dec 2026): nothing cuts the label layer;
    //  the labels and callouts keep CLEAR of the settled scope below)
    const env = this.env.screen!, sp = this.scope.coverRuns();
    // (one that is fading in has its room from its first frame, so no name lands under it and then moves; one that is leaving gives it back at once)
    const cc = this.env.catheter?.() ?? null, scopeIn = this.comes.scope(sp?.alpha ?? 0), cathIn = this.comes.cath(cc?.alpha ?? 0);
    this.claim.length = 0; dd.footprint(this.claim);
    if (sp && scopeIn) ringsClaims(env, sp.runs, basisAt(env, sp.at, this.cb).sc, this.claim);
    if (cc && cathIn) ringsClaims(env, cc.runs, basisAt(env, cc.at, this.cb).sc, this.claim);
    probeClaims.set(this.claim);
    dueRooms.set('doppler', dd.due, clock.now());
    dp.on = dd.overlay && dd.shown > 0; dp.alpha = dd.shown; dp.shut = dd.sampleShut; dp.lines.set(dd.lines);
  }

  /**
   * What the devices bake at their first use, made ahead in the quiet background (scene/prepare.ts): each organ's edge mask the FibroScan probe rests on (19 ms in node, inside the frame
   * the probe first came up) and the oesophagus's middle the scope and the bands travel on (24 ms). Each long one in steps (stepsOf).
   */
  prepareJobs(): [string, () => boolean | void][] {
    return [
      ...(['liver', 'spleen'] as const).map((organ): [string, () => boolean | void] => [`organ edge ${organ}`, stepsOf(() => this.env.organMask?.(organ) ?? nothing())]),
      ['oesophagus middle', prepareEso],
      // (the scope's shaft on its way, written once it has the oesophagus's middle: in the scope's first frame it was 2 of that frame's 4 to 7 ms)
      ['scope shaft', () => this.scope.layShaft()],
      ...(this.env.screen ? [['doppler place search', stepsOf(() => this.doppler.prepare(this.env.screen!))] as [string, () => boolean | void]] : []),
    ];
  }

  /** Every device object, for the scene's look and phone switches. */
  get objects() { return [...this.doppler.parts, ...this.fibro.parts, ...this.scope.parts]; }
  applyPalette(p: Palette): void { this.doppler.applyPalette(p); this.fibro.applyPalette(p); this.scope.applyPalette(p); }
  setPhone(phone: boolean): void { this.doppler.setPhone(phone); this.fibro.setPhone(phone); this.scope.setPhone(phone); }
  /** What the camera frames while the glue slide plays: the scope's end on the way in, then the middle of the scope and the varix it works on (glueFocus); null otherwise. */
  glueFocus(out: Vector3): Vector3 | null {
    if (!this.gluing || this.scope.d < 0.5) return null;
    const tip = this.scope.pose.tip;
    return this.scope.needle > 0.01 || this.scope.fan > 0.5 ? out.copy(tip).add(glueTarget3(new Vector3())).multiplyScalar(0.5) : out.copy(tip);
  }
  /** The scene point an exam is about: the Doppler's gate or the FibroScan's tip, while a probe is up (the figure pans to keep it in the free part of the screen under the Tests card); null otherwise. */
  focus(out: Vector3): Vector3 | null {
    if (this.fibro.shown > 0.3) return out.copy(this.fibro.placement.tip);
    const p = this.doppler.placed;
    if (p && this.doppler.shown > 0.3) return out.copy(p.gate);
    // (the scope turned back in the stomach: the figure pans to where it reaches, from the moment the Stomach site is asked, not as the scope goes: the camera settles once)
    return stomachAsked() ? this.scope.retroFocus(out) : null;
  }
  /** The foci the devices on the figure open now (compositor.ts OCCLUSION device rows): the GE junction while the scope is asked to the Stomach site,
   *  so the liver's tip fades round where its shaft passes. */
  get opens(): readonly string[] { return stomachAsked() ? OPENS_BY_SCOPE : NONE; }
  /** The scope's tip while an EUS run drives it (the camera follows it, playProcedure's follow); null otherwise. */
  eusFocus(out: Vector3): Vector3 | null { return this.scope.driven && this.scope.d > 0.5 ? out.copy(this.scope.pose.tip) : null; }
  /** True when a device is on the figure or asked for (the clock keeps drawing while the FibroScan's waves run). */
  get active(): boolean { const s = useProbes.getState(); return s.doppler.on || s.fibro.on || s.endoscope.on || this.doppler.active || this.fibro.shown > 0 || this.scope.d > 0.5 || this.gluing; }
  dispose(): void { this.doppler.dispose(); this.fibro.dispose(); this.scope.dispose(); }
}
