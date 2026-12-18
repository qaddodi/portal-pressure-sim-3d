// What the lobule and the sinusoid show, read from one engine frame: a port of the 2D app's lobule-model.js (lobuleStateInto) and
// sinusoid-model.js (sinusoidTargets), trimmed to what the 3D views draw. Pure numbers: the same inputs give the 2D app's targets, so
// the two apps agree (tests/scene-lobule-model.test.ts). One representative lobule stands for the whole liver, read from the right lobe.
import { EDGES, NODES } from '../../engine/hales/portal/topology.js';
import { LYMPH, sinusoidPull, tissueP } from '../../engine/hales/portal/lymph.js';
import { ORIGIN_N, originFractions, oxygenSat } from '../lenses/blood-model.ts';
import { TRACT_AREA, areaAt } from './growth.ts';
import { liverOverflow } from '../disease/dew.ts';
import { clamp } from '../../shared/num.ts';
import { tractVenules } from './tract-venule.ts';

const NI: Record<string, number> = Object.fromEntries((NODES as { id: string }[]).map((n, i) => [n.id, i]));
const EI: Record<string, number> = Object.fromEntries((EDGES as { id: string }[]).map((e, i) => [e.id, i]));
/** The right lobe's nodes and edges the lobule is read at (lobule-model.js LOBE). */
// (a: the arterial blood into the sinusoids, out of the lobe's arterial plexus: the lobar artery A_HR also carries the arterioportal shunt, engine topology ARTERIAL_PLEXUS)
export const LOBE = { pv: 'RPV', sin: 'SIN_R', cv: 'CV_R', hv: 'RHV', q: 'SIN_RR', a: 'PBP_RS', pre: 'PRE_R', post: 'POST_R_RHV' } as const;

export const smooth = (a: number, b: number, x: number): number => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/** The healthy patient's reference (the engine's `healthyProfile`): node pressures and edge flows, and the healthy hepatic lymph (mL/min). */
export interface HealthyRef { P: ArrayLike<number>; Q: ArrayLike<number>; hepLymph?: number }

interface FrameParams { fibrosis?: { R?: { pre?: number; sin?: number; post?: number } }; cirrhosis?: number; albumin?: number; psvd?: number; nrh?: number }
interface FrameMetrics { ascites?: { iap?: number; hepLymph?: number; splLymph?: number; lymphOver?: number; lymphProt?: number; lymphSigma?: number }; blood?: { hct?: number } }

/** The healthy patient's hematocrit: the engine's own reference (HCT_BASE 0.42, which the viscosity and the red cell account are measured from).
 *  The red cells in the Sinusoid view are counted against it. */
export const HCT_HEALTHY = 0.42;

/** The parts of an engine frame the lobule reads. `params` is the frame's parameter set (fibrosis resistances, cirrhosis 0..1, albumin). */
export interface LobuleFrame {
  P: ArrayLike<number>;
  Q: ArrayLike<number>;
  params?: unknown;
  metrics?: unknown;
}

/** One bed's blend at its start and at its end (ORIGIN_N shares each). */
export type Lane = readonly [ReadonlyArray<number>, ReadonlyArray<number>];
export interface LaneSet { pre: Lane; sin: Lane; post: Lane }
const laneOf = (r: { own: Float32Array; end: Float32Array }, id: string): Lane => {
  const k = EI[id]! * ORIGIN_N;
  return [Array.from(r.own.subarray(k, k + ORIGIN_N)), Array.from(r.end.subarray(k, k + ORIGIN_N))];
};
const laneSet = (r: { own: Float32Array; end: Float32Array }): LaneSet => ({ pre: laneOf(r, LOBE.pre), sin: laneOf(r, LOBE.q), post: laneOf(r, LOBE.post) });

export interface LobuleModel {
  /** zone resistances against healthy (1 = healthy) */
  zone: { pre: number; sin: number; post: number };
  /** pressures at the portal venule, the sinusoids, the central vein and the hepatic vein, mmHg */
  P1: number; P2: number; P3: number; P4: number;
  /** flows of the three beds (portal inflow, sinusoids, hepatic outflow: edges PRE_R, SIN_RR, POST_R_RHV; mL/s) and the healthy patient's, for the lenses that colour by them */
  Qs: { pre: number; sin: number; post: number }; Q0: { pre: number; sin: number; post: number };
  /** where the blood comes from, for the Blood origin and First pass lenses: per bed (the portal inflow, the sinusoids, the hepatic outflow) the blend it starts in and the one it ends in,
   *  the four named sources' shares (the rest is systemic). Lanes of these colours run side by side in the vessel. */
  lanes?: { origin: LaneSet; pass: LaneSet };
  /** oxygen saturation 0..1 at the portal venule, the sinusoids' inlet and the central vein (the oxygen lens) */
  oxy: [number, number, number];
  /** flows against the healthy patient (1 = normal) */
  flow: number; portal: number; art: number;
  /** which zone's flow runs backwards */
  rev: { pre: boolean; sin: boolean; post: boolean };
  /** hepatic lymph (mL/min), its healthy rate, its protein (fraction of plasma), the wall's reflection coefficient, intra-abdominal pressure, albumin */
  lymph: number; lymph0: number; lyProt: number; sigma: number; iap: number; alb: number;
  /** the liver's lymph beyond what the lymphatics carry, mL/min (disease/dew.ts liverOverflow): what weeps as dew */
  lyOver?: number;
  /** cirrhosis 0..1 and what the lobule makes of it (all 0..1) */
  s: number; cong: number; fibSin: number; fibPre: number; fibPost: number; congU: number; shuntU: number; septU: number; act: number;
  /** `params.psvd` and `params.nrh`, 0..1, read in tissueOf only: the venules follow psvdU, the nodules nrhU */
  psvdU?: number; nrhU?: number;
  /** the patient's hematocrit now (the engine's `metrics.blood.hct`: the anemia of liver disease, a bleed and what was given back included); absent, a healthy patient's */
  hct?: number;
}

/** A zone slider's stage (owner, 30 Nov: the second half of the fibrosis sliders did nothing): the slider runs linearly from x1 to x80 and the stage follows its
 *  POSITION, ((v - 1) / 79) ^ 0.7, whole at the top.
 *  The resistance's logarithm saturated the visuals at 10 to 30 % of the slider. Cirrhosis's own part is joined as 1 - (1 - a)(1 - b), so cirrhosis alone reads as it did. */
export const sliderStage = (v: number): number => clamp((v - 1) / 79, 0, 1) ** 0.7;
const joinStage = (a: number, b: number): number => 1 - (1 - a) * (1 - b);

/** What cirrhosis alone shows (0..1 each): the sinusoids' capillarization, the tracts' stage (in collagen AREA, growth.ts), the vein's, and the septa's maturity (which
 *  the cells' nodular layout reads). Its tracts and vein come in as late as its septa do
 *  (the septa's area is (c / 0.85) ^ 1.5, growth.ts SEPTA_AREA_EXP), so the septa lead at every stage (docs/pathology-spec.md); the tracts' stage is the area their own
  *  growth shows, so at full cirrhosis they are as they were. */
export function cirrhosisStages(sc: number): { sin: number; pre: number; post: number; septU: number } {
  const late = clamp(sc / 0.85, 0, 1) ** 1.5;
  return {
    sin: clamp(Math.log(1 + 20 * sc ** 2.5) / 3.2, 0, 1),
    pre: late * areaAt(TRACT_AREA, (clamp(Math.log(1 + 2 * sc) / 5.4, 0, 1) ** 0.6) ** 1.1),
    post: late * clamp(Math.log(1 + 2 * sc) / 4.8, 0, 1) ** 0.6,
    septU: clamp(sc / 0.85, 0, 1) ** 0.7,   // (complete bridging septa at every stage: they lead from the first of it; docs/pathology-spec.md)
  };
}

const revOf = (q: number, q0: number | undefined) => q < -Math.max(0.12, 0.02 * Math.abs(q0 ?? 1));

/** The sinusoids' blood as one beat has it: the live frame's sinusoid flow against the healthy patient's (signed), and whether it runs backwards at this instant. */
export interface BloodBeat { flow: number; rev: boolean }

/**
 * The sinusoids' blood at this instant of the heart, from a frame's beat-by-beat flows `Q` (never the beat-averaged `Qf`). The one thing in the lobule and the sinusoid that pulses with the
 * heart (right heart failure, tricuspid regurgitation, constriction swing it hard, a healthy liver a little): the blood's speed. Everything else, every colour, width and reading, is the
 * shown, steady model (`lobuleModel` on `Pf`/`Qf`, the 23 Nov rule), so a number never shakes. Lost on 23 Nov when the whole model moved to the shown flows; restored here.
 */
export function bloodBeat(Q: ArrayLike<number>, healthy?: HealthyRef | null): BloodBeat {
  const e = EI[LOBE.q]!, q = Q[e]!, q0 = healthy?.Q[e] || Math.abs(q) || 1;
  return { flow: q / q0, rev: revOf(q, healthy?.Q[e]) };
}

/** The sinusoid's blood speed against healthy, signed, from a flow ratio and the sinusoidal resistance (2D sinusoidTargets `v`): shown or live, one rule. */
export const bloodSpeed = (flow: number, rev: boolean, zoneSin: number): number => (rev ? -1 : 1) * clamp(Math.abs(flow) / Math.max(0.35, zoneSin ** -0.24), 0.08, 3);

/** What the tissue plate is painted from: the six values (0..1) the lobule asks the plate worker for (plate.ts PlateState),
 *  and the congestion `cong` (mmHg above the healthy central vein) behind congU. */
export interface TissueState { cong: number; congU: number; septU: number; fibSin: number; act: number; fibPre: number; fibPost: number;
  /** `params.psvd` and `params.nrh`, 0..1 (absent: 0). Not part of the tissue plate: the venules and the nodules are drawn by their own parts. */ psvdU: number; nrhU: number }
/** The tissue state of a patient from what a slide's saved state keeps: its parameters, the pressure at the right lobe's central vein (`cv`, the fingerprint's `cv`) and the healthy patient's
 *  (none: no congestion). The ONE place these are worked out: `lobuleModel` reads them through it, and the next slide's plate is painted ahead from it (next-plate.ts), so both name the same plate. */
export function tissueOf(params: unknown, cv: number, healthyCv?: number): TissueState {
  const p = (params ?? {}) as FrameParams;
  const fib = { pre: p.fibrosis?.R?.pre ?? 1, sin: p.fibrosis?.R?.sin ?? 1, post: p.fibrosis?.R?.post ?? 1 };
  const sc = p.cirrhosis ?? 0;
  const cong = Math.max(0, cv - (healthyCv ?? cv));
  const cs = cirrhosisStages(sc);
  const fibSin = joinStage(sliderStage(fib.sin), cs.sin);
  return {
    cong, fibSin, fibPre: joinStage(sliderStage(fib.pre), cs.pre), fibPost: joinStage(sliderStage(fib.post), cs.post),
    congU: clamp(cong / 12, 0, 1), septU: cs.septU, act: clamp(Math.max(fibSin, sc * 0.9), 0, 1),
    psvdU: clamp(p.psvd ?? 0, 0, 1), nrhU: clamp(p.nrh ?? 0, 0, 1),
  };
}
/** The healthy patient's pressure at the right lobe's central vein, or undefined with no reference. */
export const healthyCvOf = (healthy?: HealthyRef | null): number | undefined => healthy?.P[NI[LOBE.cv]!];

/** The lobule's state for a frame against the healthy reference. With no reference the flows read 1 (as healthy) and congestion 0.
 *  `params`: the patient's parameter set (the worker's `presetLoaded` and `setParams`); a frame carries them only when they changed, so the caller keeps the newest. */
export function lobuleModel(f: LobuleFrame, healthy?: HealthyRef | null, params?: unknown): LobuleModel {
  const p = (params ?? f.params ?? {}) as FrameParams;
  const asc = ((f.metrics ?? {}) as FrameMetrics).ascites;
  const fib = { pre: p.fibrosis?.R?.pre ?? 1, sin: p.fibrosis?.R?.sin ?? 1, post: p.fibrosis?.R?.post ?? 1 };
  const sc = p.cirrhosis ?? 0;
  const zone = { pre: (1 + 2 * sc) * fib.pre, sin: (1 + 20 * sc ** 2.5) * fib.sin, post: (1 + 2 * sc) * fib.post };
  const P = f.P, Q = f.Q, HP = healthy?.P, HQ = healthy?.Q;
  const P1 = P[NI[LOBE.pv]!]!, P2 = P[NI[LOBE.sin]!]!, P3 = P[NI[LOBE.cv]!]!, P4 = P[NI[LOBE.hv]!]!;
  const { cong, fibSin, fibPre, fibPost, congU, septU, act, psvdU, nrhU } = tissueOf(p, P3, HP?.[NI[LOBE.cv]!]);
  const ratio = (id: string) => { const e = EI[id]!, q = Q[e]!, q0 = HQ?.[e] || Math.abs(q) || 1; return q / q0; };
  const rev = {
    pre: revOf(Q[EI[LOBE.pre]!]!, HQ?.[EI[LOBE.pre]!]),
    sin: revOf(Q[EI[LOBE.q]!]!, HQ?.[EI[LOBE.q]!]),
    post: revOf(Q[EI[LOBE.post]!]!, HQ?.[EI[LOBE.post]!]),
  };
  const bed = (id: string) => Q[EI[id]!]!, bed0 = (id: string) => HQ?.[EI[id]!] ?? bed(id);
  const ox = oxygenSat(Q, P).node;
  return {
    zone, P1, P2, P3, P4,
    Qs: { pre: bed(LOBE.pre), sin: bed(LOBE.q), post: bed(LOBE.post) }, Q0: { pre: bed0(LOBE.pre), sin: bed0(LOBE.q), post: bed0(LOBE.post) },
    lanes: { origin: laneSet(originFractions(Q, P, false)), pass: laneSet(originFractions(Q, P, true)) },
    oxy: [ox[NI[LOBE.pv]!]!, ox[NI[LOBE.sin]!]!, ox[NI[LOBE.cv]!]!],
    flow: ratio(LOBE.q), portal: ratio(LOBE.pre), art: ratio(LOBE.a), rev,
    lymph: asc?.hepLymph ?? 0, lymph0: healthy?.hepLymph || 0.8, lyProt: asc?.lymphProt ?? 0.88, sigma: asc?.lymphSigma ?? 0.15, iap: asc?.iap ?? 5, alb: p.albumin ?? 4,
    lyOver: liverOverflow(asc),
    // (cirrhosis is complete bridging septa at every stage: they lead from the first of it, not from c 0.3; docs/pathology-spec.md)
    s: sc, cong, fibSin, fibPre, fibPost,
    congU, shuntU: clamp((sc - 0.45) / 0.35, 0, 1), septU,
    act, psvdU, nrhU,
    hct: ((f.metrics ?? {}) as FrameMetrics).blood?.hct ?? HCT_HEALTHY,
  };
}

/** Hepatic lymph as a multiple of the healthy rate. */
export const lymphRate = (m: Pick<LobuleModel, 'lymph' | 'lymph0'>): number => m.lymph / (m.lymph0 || 0.8);

/** The lymph's protein as the lobule shades it: 0 (cirrhotic) to 1 (as plasma) (2D lyProt). */
export const lymphProtein = (m: Pick<LobuleModel, 'lyProt'>): number => clamp((m.lyProt - 0.42) / 0.42, 0, 1);

/** How sealed the space of Disse's collagen lining is, 0 open to 1 sealed (2D lySeal: low protein = sealed). */
export const lymphSeal = (m: Pick<LobuleModel, 'lyProt'>): number => 1 - smooth(0.15, 0.6, lymphProtein(m));

/**
 * The fluid filtered into the space of Disse at a point of the sinusoid, as a multiple of the healthy liver's mean, over n points from the
 * central vein (rho 0) to the portal edge (rho 1): the 2D app's `disseJ` (Wet Disse, 16 Nov 2026). Flat before the sinusoid (a clot), heavy at
 * the portal edge in cirrhosis, heavy to the central vein behind it. The profile's mean is the engine's rate `lr` (× healthy).
 */
export function disseProfile(m: Pick<LobuleModel, 'P1' | 'P3' | 'iap' | 'alb' | 'sigma'>, lr: number, n = 32): Float32Array {
  const out = new Float32Array(n);
  const shut = clamp((m.sigma - 0.15) / 0.45, 0, 1), sigH = 0.1 + 0.5 * shut, onc = sinusoidPull(m.alb, sigH), pT = tissueP(m.iap);
  const floor = LYMPH.hepBase / LYMPH.kfHep;
  let sum = 0;
  for (let k = 0; k < n; k++) {
    const x = 0.06 + (k / (n - 1)) * 0.94, P = m.P3 + (m.P1 - m.P3) * Math.min(1, Math.max(0, (x - 0.075) / 0.845)) ** 0.8;
    out[k] = floor + Math.max(0, P - pT - onc - LYMPH.hepOffset); sum += out[k]!;
  }
  const sc = Math.max(0.05, lr) / (sum / n);
  for (let k = 0; k < n; k++) out[k] = out[k]! * sc;
  return out;
}

// ---- the sinusoid's targets (sinusoid-model.js) -----------------------------------------------------------------------------------

export interface SinusoidTargets {
  /** porosity of the wall: 1 open, 0 sealed */ por: number;
  /** collagen in the space of Disse 0..1 */ col: number;
  /** basement membrane under the endothelium 0..1 */ bm: number;
  /** microvilli 1 full .. 0.25 flattened */ mv: number;
  /** stellate cell activation 0..1 */ act: number;
  /** lumen width, 1 = healthy */ lum: number;
  /** the activated stellate cell's squeeze */ pinch: number;
  /** blood speed against healthy, signed (negative: reversed) */ v: number;
  /** plasma filtered into Disse, × healthy */ filt: number;
  /** the lymph's protein 0..1 */ prot: number;
  /** the hematocrit, which the red cells in the lumen are counted from (absent: healthy's, HCT_HEALTHY) */ hct?: number;
  /** the portal venule's inlet (sinusoid/inlet.ts): how much of it shows, its lumen against whole and how open it is (absent: not drawn, whole, open) */
  inl?: number; inr?: number; inOpen?: number;
}

/** A portal-venule disease (PSVD, schistosomiasis) with a sinusoid the model leaves healthy: no source sets its pores or lymph, so the Sinusoid prints neither as a number. */
export const sinusoidUnsettled = (m: { psvdU?: number; fibPre?: number; fibSin?: number; septU?: number; sigma?: number }): boolean =>
  (m.psvdU ?? 0) > 0 || ((m.fibPre ?? 0) >= 0.5 && (m.fibSin ?? 1) < 0.2 && (m.septU ?? 1) === 0 && (m.sigma ?? 1) <= 0.15);

/** The same from a patient's parameters (the fluid card has no lobule model): no cirrhosis means a healthy wall (sigma 0.1). */
export const paramsUnsettled = (params: unknown): boolean => { const t = tissueOf(params, 0); return sinusoidUnsettled({ ...t, sigma: 0.1 }); };

/** Targets for the sinusoid view's drawing, from a lobule model (the 2D sinusoidTargets). */
export function sinusoidTargets(m: LobuleModel): SinusoidTargets {
  const por = clamp(1 - (m.sigma - 0.15) / 0.45, 0, 1);
  const cap = clamp(Math.max(m.fibSin, 1 - por), 0, 1);
  const pu = clamp(m.psvdU ?? 0, 0, 1);
  const lymph = (m.lymph ?? 0.6) / (m.lymph0 || 0.6);   // (2D: ?? , so a lymph of exactly 0 stays 0, never the healthy 0.6)
  return {
    por,
    col: m.fibSin,
    bm: smooth(0.12, 0.7, cap),
    mv: 1 - 0.75 * smooth(0.1, 0.85, cap),
    act: m.act,
    // PSVD dilates the sinusoids patchily (EASL's non-zonal dilatation), it does not narrow them: the sinusoidal factor stops narrowing the lumen and a focal bulge opens at the stellate cell's place
    lum: lerp(m.zone.sin ** -0.12, 1, pu) * (1 + 0.5 * m.congU),
    pinch: 0.22 * m.act - PSVD_BULGE * pu,
    v: bloodSpeed(m.flow, m.rev.sin, m.zone.sin),
    filt: clamp(lymph, 0, 6),
    prot: lymphProtein(m),
    hct: m.hct ?? HCT_HEALTHY,
    ...inletOf(pu),
  };
}

/** A focal dilatation's depth in PSVD (a share of the lumen at the bulge's centre). */
const PSVD_BULGE = 0.3;
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
/** The tract the views frame (captions.ts framedTriad): a narrowed muscular one. */
const FRAMED_TRACT = 3;

/** The portal venule's inlet: it shows as the PSVD setting does, and is the framed tract's venule (tract-venule.ts: the Lobule's and the Sinusoid's tract agree), a drawing choice. */
function inletOf(pu: number): { inl: number; inr: number; inOpen: number } {
  const t = tractVenules(pu)[FRAMED_TRACT]!;
  return { inl: smooth(0.02, 0.3, pu), inr: t.lumen, inOpen: t.patency === 'obliterated' ? 0 : 1 };
}

/** Steps `cur` toward `goal` by an exponential ease (time constant tauMs), in place; returns true while any value is still moving.
 *  Nothing jumps: a model change eases in over about a second. */
export function easeToward<T extends Record<string, number>>(cur: T, goal: T, dtMs: number, tauMs = 320): boolean {
  const k = 1 - Math.exp(-Math.max(0, dtMs) / tauMs);
  let moving = false;
  for (const key of Object.keys(goal) as (keyof T & string)[]) {
    const g = goal[key]!, c = cur[key]!;
    const d = g - c;
    if (Math.abs(d) < 1e-4) { if (d !== 0) (cur as Record<string, number>)[key] = g; continue; }
    (cur as Record<string, number>)[key] = c + d * k;
    moving = true;
  }
  return moving;
}
