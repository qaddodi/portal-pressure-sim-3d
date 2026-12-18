// What the fluid balance card reads from the 3D engine (2D: tool-fluid.js pin(fp) / update(fr) / paintForces). Pure: the card hands in the slide's fingerprint, the live frame and the patient's params.
import { fluidDay, fluidOf, pinnedForces, sinusoidForces, type Fluid, type Forces } from './model.ts';
import { clock } from '../../../clock/frame.ts';
import { paramsUnsettled } from '../../../scene/lobule/model.ts';

export interface FluidParams { albumin?: number; cirrhosis?: number; fenestrae?: number; diuretics?: unknown; fibrosis?: unknown; psvd?: number }
/** `gen` counts the engine's replacements of the model (a patient, a restore), `jump` marks the frame the model jumped on (engine protocol): nothing eased may blend across either. */
export interface FluidFrameLike { P?: ArrayLike<number>; Pf?: ArrayLike<number>; metrics?: any; gen?: number; jump?: boolean }

/** The balance and the forces to show. A slide's fingerprint (with the fluid terms) pins both; without one the live frame's metrics and node pressures give them (the live push is the raw one: the card eases it, see `ForcesAverage`). */
export function fluidInputs(fp: Record<string, unknown> | null | undefined, frame: FluidFrameLike | null | undefined, params: FluidParams | null | undefined): { f: Fluid | null; forces: Forces | null; pinned: boolean } {
  const live = () => sinusoidForces(frame?.Pf || frame?.P, params, frame?.metrics?.ascites?.iap);
  const pinnedF = fluidOf(fp);
  if (pinnedF) {
    const p = pinnedForces(fp as { hepLymph?: number; salb?: number }, params);
    return { f: pinnedF, forces: p ?? live(), pinned: !!p };
  }
  return { f: fluidOf(frame?.metrics), forces: live(), pinned: false };
}

/** The live push swings with each breath, as the belly's pressure does: eased over a few seconds (time constant 3 s), so it reads the breath's middle, not its moment. One per card.
 *  The easing is of ONE patient's breath: where the model jumped (a new patient, a restore: the engine's `gen` or `jump`), or the card was out of sight, the average starts over from
 *  the new raw numbers (it used to ease from the old patient, so a new one read 72 % old on its first frame and glided for seconds; 10 Dec 2026 re-audit B3b). */
export class ForcesAverage {
  private avg: Forces | null = null;
  private at = 0;
  private epoch: number | undefined;
  /** Start over: the next `next` returns the raw numbers as they are. */
  reset() { this.avg = null; }
  /** `epoch` (a frame's `gen`): a change from the last one starts the average over. */
  next(raw: Forces, now: number, epoch?: number): Forces {
    if (epoch !== undefined && this.epoch !== undefined && epoch !== this.epoch) this.avg = null;
    if (epoch !== undefined) this.epoch = epoch;
    const k = this.avg ? 1 - Math.exp(-Math.min(clock.hitchCap(1000) / 1000, (now - this.at) / 1000) / 3) : 1, a = this.avg;
    this.at = now;
    if (!a) { this.avg = raw; return raw; }
    const e = (x: number, y: number) => x + k * (y - x), en = (x: number | null, y: number | null) => (x == null || y == null ? y : e(x, y));
    this.avg = {
      out: e(a.out, raw.out), pull: e(a.pull, raw.pull), pc: e(a.pc, raw.pc), pi: e(a.pi, raw.pi),
      sigma: e(a.sigma, raw.sigma), pic: e(a.pic, raw.pic), pii: e(a.pii, raw.pii), sin: en(a.sin, raw.sin), cv: en(a.cv, raw.cv),
    };
    return this.avg;
  }
}

/** The key the card is built again on: every number it draws, at three places (the forces eased as the card holds them), and the lymph's protein.
 *  A number missing from it is a number the card does not redraw. */
export function cardKey(f: Fluid | null, F: Forces | null): string {
  const nums = f ? [f.hep, f.spl, f.cap, f.back, f.net, F?.out, F?.pull, F?.pc, F?.pi, F?.sigma, F?.sin, F?.cv, F?.pic, F?.pii, f.prot] : [];
  return nums.map((v) => (v == null ? '' : (+v).toFixed(3))).join(',');
}

/** What the live card draws from: the balance and the eased forces. */
export interface LiveInputs { f: Fluid | null; forces: Forces | null }

/** The live card's reading of the engine (FluidLive): one frame at a time, the card's numbers eased, a new `LiveInputs` only where a number it prints changes (`settledKey`).
 *  Pure of React, so it is tested alone. `note` is told of every engine frame (a frame the page skips still counts: a jump must not be missed);
 *  `restart` is for the moment the card comes into view, so its first frame is the model as it is now. */
export class FluidLook {
  private avg = new ForcesAverage();
  private key = '';
  private gen: number | undefined;
  /** the numbers last built (what the card shows), null before the first look */
  last: LiveInputs | null = null;
  note(f: { jump?: boolean; gen?: number } | null | undefined) {
    if (!f) return;
    if (f.jump || (this.gen !== undefined && f.gen !== undefined && f.gen !== this.gen)) this.avg.reset();
    if (f.gen !== undefined) this.gen = f.gen;
  }
  restart() { this.avg.reset(); this.key = ''; }
  look(frame: FluidFrameLike | null | undefined, params: FluidParams | null | undefined, now: number): LiveInputs | null {
    const raw = fluidInputs(null, frame, params);
    const F = raw.forces ? this.avg.next(raw.forces, now) : null, k = settledKey(raw.f, F, params);
    if (k === this.key) return null;
    this.key = k;
    return (this.last = { f: raw.f, forces: F });
  }
}

/** The caveat shows on a slide whose patient is on diuretics or has a portal-venule disease in a healthy-walled sinusoid (no source gives its lymph rate),
 *  or whose compare buttons give either, or that asks for it (set once for the slide, so the card keeps its size). */
export const wantsCaveat = (o: { caveat?: boolean }, params: FluidParams | null | undefined, compare?: { params?: FluidParams }[] | null): boolean => {
  const model = (p: FluidParams | null | undefined): boolean => !!p && (!!p.diuretics || paramsUnsettled(p));
  return !!o.caveat || model(params) || !!compare?.some((c) => model(c?.params));
};

/** What the card draws, at the precision it draws it: the forces to a tenth of a mmHg (σ to a hundredth), the balance to the mL/day it prints. Two settled inputs with one key look the same, so
 *  the card is built again only when this changes (a live card used to be built on every engine frame: the words alone cost 5 to 10 ms of each, and the clock never went idle; 10 Dec 2026). */
export function settledKey(f: Fluid | null, F: Forces | null, p: FluidParams | null | undefined): string {
  const t = (x: number | null | undefined, k: number) => (x == null || !Number.isFinite(x) ? '' : Math.round(x * k));
  // (the day card prints each part through lymphDay, to 10 mL a day, and takes its sums from those parts: fluidDay; the protein to a percent)
  const d = f ? fluidDay(f) : null, day = d ? [d.liver, d.gut, d.limit, d.back].join(',') + `,${t(f!.prot, 100)}` : '';
  const fo = F ? [F.out, F.pull, F.pc, F.pi, F.pic, F.pii, F.sin, F.cv].map((x) => t(x, 10)).concat(t(F.sigma, 100)).join(',') : '';
  return `${day}|${fo}|${t(p?.albumin, 10)}|${p?.cirrhosis ?? ''}|${p?.diuretics ? 1 : 0}`;
}
