// The twin: a second figure beside the page's, for the split orbit (docs/approved/split-orbit.md). It is a CelScene of its own that reads one fixed patient (the healthy liver) instead of the
// engine's live one, is built only while a split slide is near and is disposed the moment it is left. It draws into the page scene's render target, in its own region (CelScene.drawShared):
// no canvas, no pass of its own. Nothing here asks for a frame; the page's scene steps it from its own update.
import type { WebGLRenderer, WebGLRenderTarget } from 'three';
import { VesselData } from '../../engine/vessel-data.ts';
import type { EngineFrame } from '../../engine/hales/host/protocol.d.ts';
import type { HealthyRef } from '../../engine/store.ts';
import { fixedSource } from '../model-source.ts';
import { CelScene } from '../scene.ts';
import type { LookId } from '../../looks/looks.ts';
import type { Region } from './region.ts';
import { VARIX_NONE_MM } from '../../engine/hales/portal/metrics.js';

/** What the engine's `healthyProfile` answers: the healthy patient at rest. */
export interface HealthyProfile { P: ArrayLike<number>; Q: ArrayLike<number>; D: ArrayLike<number>; metrics?: unknown }

/** The healthy patient as the frame a scene reads (the eased and the beat's numbers are the same at rest; nothing is running or pulsing). */
export function healthyFrame(h: HealthyProfile): EngineFrame {
  const P = Float32Array.from(h.P), Q = Float32Array.from(h.Q), D = Float32Array.from(h.D);
  return {
    type: 'frame', changed: true, gen: 0, jump: false, t: 0, day: 0, clockS: 0, running: true, speed: 1, clock: 'hemo',
    pulsing: false, morphing: false, settling: false, phase: 0, P, Pf: P, Q, Qf: Q, ext: new Float32Array(0), D,
    metrics: (h.metrics ?? { hvpg: 0, whvp: 0, fhvp: 0 }) as EngineFrame['metrics'], events: [], paramsRev: 0,
  };
}

/** A slide's recorded state as a talk keeps it (decks/hp/calc.ts, the engine's `seqStep`): its fingerprint (with the network's shown pressures, flows and widths), its snapshot and its parameters. */
export interface RecordedState {
  fp?: { at?: { P: ArrayLike<number>; Q: ArrayLike<number>; D: ArrayLike<number> } | null; [k: string]: unknown } | null;
  snap?: unknown;
  params?: unknown;
}
/** What the twin shows of an earlier slide ("then and now", 3 Dec): the frame and the parameters it draws, and which slide it is. */
export interface ThenPatient { key: string; frame: EngineFrame; params: unknown }

const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);

/** An earlier slide's recorded state as the frame a scene reads. Every number is the record's own: the network (P, Q, D) is the fingerprint's `at`, the readings the figure
 *  draws (the varices, the stiffness) are the fingerprint's, and the slow state (the spleen's and the ascites' volume), the bands and a bleed are the snapshot's.
 *  Nothing is worked out again. Null when the record has no network. */
export function recordedFrame(r: RecordedState | null | undefined): EngineFrame | null {
  const fp = r?.fp, at = fp?.at;
  if (!fp || !at?.P || !at.Q || !at.D) return null;
  const snap = (r!.snap ?? {}) as { slow?: unknown; bands?: unknown; bleed?: unknown };
  const bands = num(snap.bands) ?? 0;
  const vx = num(fp.varix), gv = num(fp.gv);
  const metrics: EngineFrame['metrics'] = {
    hvpg: num(fp.hvpg) ?? 0, whvp: num(fp.whvp) ?? 0, fhvp: num(fp.fhvp) ?? 0, ppg: num(fp.ppg), pv: num(fp.pv), lsm: num(fp.lsm), ssm: num(fp.ssm),
    // (present: the engine's own rule, metrics.js varixPresent: seen from VARIX_NONE_MM, or banded)
    varix: { d: vx, present: (vx ?? 0) >= VARIX_NONE_MM || bands > 0, redWale: fp.redWale === true },
    gastricVarix: { d: gv, present: (gv ?? 0) >= VARIX_NONE_MM },
  };
  const P = Float32Array.from(at.P), Q = Float32Array.from(at.Q), D = Float32Array.from(at.D);
  const frame: EngineFrame & { slow?: unknown; bands?: number; bleed?: unknown } = {
    type: 'frame', changed: true, gen: 0, jump: false, t: 0, day: 0, clockS: 0, running: true, speed: 1, clock: 'hemo',
    pulsing: false, morphing: false, settling: false, phase: 0, P, Pf: P, Q, Qf: Q, ext: new Float32Array(0), D,
    metrics, events: [], paramsRev: 0,
    ...(snap.slow ? { slow: snap.slow } : {}), bands, ...(snap.bleed ? { bleed: snap.bleed } : {}),
  };
  return frame;
}

let alive = 0;
/** How many twins are built now (a test pins that leaving a split slide takes this back to zero). */
export const liveTwins = (): number => alive;

export class Twin {
  readonly source: ReturnType<typeof fixedSource>;
  readonly scene: CelScene;
  private readonly data = new VesselData();
  private version = 0;
  private gone = false;

  /** `params`: the patient's parameters, for the disease the figure draws (null: the healthy liver, which has none). */
  constructor(frame: EngineFrame, reference: HealthyRef | null, opts: { look: LookId; phone: boolean }, params: unknown = null) {
    alive++;
    this.source = fixedSource(frame, params, reference);
    this.scene = new CelScene({ look: opts.look, phone: opts.phone, source: this.source });
    this.scene.bindData(this.data.texture);
  }

  get disposed(): boolean { return this.gone; }

  /** One step on the page's clock: the numbers into the texture, the scene's own systems. True while it needs another frame. */
  step(now: number): boolean {
    if (this.gone) return false;
    if (this.version === 0) this.version = 1;
    const changed = this.data.update(this.source.frame(), this.version, now);
    if (changed && this.data.fresh) this.scene.dataChanged();
    return this.scene.update(now) || this.data.easing;
  }

  resize(width: number, height: number): void { if (!this.gone) this.scene.resize(width, height); }

  /** Drawn into the page scene's target, in `region` (the page scene's `split.drawTwin`). */
  draw(gl: WebGLRenderer, into: WebGLRenderTarget, region: Region, dpr: number): void { if (!this.gone) this.scene.drawShared(gl, into, region, dpr); }

  /** Everything this twin holds is let go: its scene (geometry, materials, listeners), its texture. Safe to call twice. */
  dispose(): void {
    if (this.gone) return;
    this.gone = true; alive--;
    this.scene.dispose(); this.data.dispose();
  }
}
