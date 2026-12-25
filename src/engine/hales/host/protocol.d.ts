// The messages between a page and the simulation host (worker-core.js), typed in one place, beside the host that speaks them.
// The app imports these types from its vendored copy of this file; test/protocol.mjs runs the host and fails when what it posts stops
// matching the shapes in test/protocol-golden.json, so a change to the protocol is made here, on purpose, in both.
// Fields the app does not read are left open (`[k: string]: unknown`) rather than guessed.

/** What a page asks of the host. `reqId` is added for requests that are answered. */
export type ToWorker =
  | { type: 'init'; params?: unknown }
  | { type: 'preset'; id: string; days?: number; reqId?: number }
  | { type: 'reset' }
  | { type: 'setParams'; params: unknown; settle?: boolean; ease?: number }
  | { type: 'run'; running?: boolean; speed?: number; clock?: 'hemo' | 'disease' }
  | { type: 'visibility'; visible: boolean }
  | { type: 'ackPaint'; on: boolean }
  | { type: 'painted' }
  | { type: 'probe'; id: string }
  | { type: 'beat'; on: boolean }
  | { type: 'breath'; on: boolean }
  | { type: 'traces'; on: boolean }
  | { type: 'settle' }
  /** one fixed step of the clock the play bar runs (STEP_HEMO_S model seconds, or STEP_DAYS on the disease clock), then paused */
  | { type: 'step' }
  /** jump the disease clock ahead (+1 wk, +1 mo, +6 mo), or run until the next event; the shell's play bar sends it as the 2D timeline does */
  | { type: 'advance'; days?: number; untilEvent?: boolean; restartClock?: boolean }
  | { type: 'preroll'; seconds: number; reqId?: number }
  | { type: 'lapse'; days: number; speed?: number; ramp?: unknown; bedside?: boolean }
  | { type: 'lapseFast'; ms: number }
  | { type: 'action'; action: { kind: string; [k: string]: unknown } }
  | { type: 'snapshot'; reqId?: number }
  | { type: 'restore'; snap: unknown; keepBeat?: boolean }
  | { type: 'morph'; snap: unknown; ms: number }
  | { type: 'explain'; metric: string | string[]; reqId?: number }
  | { type: 'metrics'; reqId?: number }
  | { type: 'presetMetrics'; ids: string[]; reqId?: number }
  | { type: 'healthyProfile'; reqId?: number }
  | { type: 'history'; secs: number; reqId?: number }
  | { type: 'sequence'; steps: unknown[]; base?: unknown; reqId?: number }
  | { type: 'whatIf'; patch: unknown; reqId?: number }
  /** the same question about a snapshot the caller sends: it touches no state of the host, so a second engine can answer it */
  | { type: 'whatIfOf'; snap: unknown; patch: unknown; reqId?: number }
  | { type: 'presets'; reqId?: number }
  /** the patients made from readings on this device ("Yours"): the host knows exactly this list; answered as `presets` */
  | { type: 'yours'; list: unknown[]; reqId?: number }
  | { type: 'perfStats'; reqId?: number };

/** The numbers a card or a tag reads. Everything the engine's `computeMetrics` returns is here; these are the ones the app names. */
export interface Metrics {
  hvpg: number; whvp: number; fhvp: number;
  /** The hepatic vein the WHVP and FHVP pair was read in ('R', 'M', 'L': the catheter's, or the first reachable). hvpgValid false: no catheter can take it
   *  (hvpgReason 'vein-occluded' or 'no-accessible-hepatic-vein', e.g. Budd–Chiari): do not show hvpg as a number. hvpgCaveat 'ostial-narrowing': read with care. */
  hvpgVein?: 'R' | 'M' | 'L'; hvpgValid?: boolean; hvpgReason?: string | null; hvpgCaveat?: string | null;
  /** The catheter study as it stands (null with no catheter in a hepatic vein). valid false, reason 'vein-to-vein-communication': the wedged segment drains through a neighbouring
   *  vein (params.catheter.communication) and the balloon is not yet past the branch (params.catheter.beyond), so whvp and hvpg are null and no HVPG is reported. venogram: 'escapes'
   *  (contrast leaves the segment) or 'contained' when wedged, else null. The liver's own pressures are untouched. */
  measured?: { vein: 'R' | 'M' | 'L'; fhvp: number; wedged: boolean; whvp: number | null; hvpg: number | null; valid: boolean; reason: 'vein-to-vein-communication' | null; venogram: 'contained' | 'escapes' | null;
    /** What the leaking wedge reads, falsely low (null when it does not leak): never an HVPG to report. */
    whvpLeak: number | null; hvpgLeak: number | null } | null;
  /** Each portal gradient at its own sampling sites, mmHg: portocaval (= ppg, to the IVC at the ostia), portoatrial (to the right atrium), eus (the left portal vein to the left hepatic vein, EUS_SITES; null when that vein is
   *  shut: eusValid false, eusReason 'left-hepatic-vein-shut', eusSite the two nodes and the vein it reads: show no bracket or number then), shunt[id] (to the solved node that shunt drains into), device[id] (the stent's own drop), ivcSolved (the suprahepatic
   *  IVC node) and ivcOffset (the ostial reference's lift above it). */
  gradients?: { portocaval: number; portoatrial: number; eus: number | null; eusValid: boolean; eusReason: 'left-hepatic-vein-shut' | null; eusSite: { portal: string; vein: string; hepatic: string }; ivcSolved: number; ivcOffset: number; shunt: Record<string, number | null>; device: Record<string, number | null> };
  /** L/min through every shunt the HVPG is not read beside (topology.js PSG_SHUNTS); null when none is in */
  stentFlow?: number | null;
  /** % of a healthy liver's: the flow through the sinusoids (liverPerfPct is the inflow, hepatic artery and portal vein, as imaging reads it) */
  sinPerfPct?: number;
  /** mmHg: the free hepatic pressure the liver's congestion is read from (the FHVP, never lifted by a made shunt) */
  hvCongest?: number;
  /** The kidney's day (portal/kidney.js kidneyRead), null before it starts. Per day: sodium mmol (una = own + diu, need = naIn less other losses), water L at the
   *  plasma's sodium (isotonic: inL, urineL, otherL, netL = in less out); renin × the healthy patient's; the kidney's perfusion pressure (perf = perfMap - perfVein, the arterial mean it reads less the renal vein; not rpp, the abdominal one); L above the patient's first day: plasma, interstitial, ascites. */
  kidney?: { una: number; own: number; diu: number; naIn: number; need: number; renin: number; perf: number | null; perfMap: number | null; perfVein: number | null; rbf: number; inL: number; urineL: number; otherL: number; netL: number; plasma: number; interstitial: number; ascites: number } | null;
  [k: string]: unknown;
}

/** One engine frame. Arrays are indexed by topology node (P, Pf) or edge (Q, Qf, D, ext), in the order of portal/topology.js. */
export interface EngineFrame {
  type: 'frame';
  changed: boolean; gen: number;
  /** the model jumped (a new patient, a restore): nothing shown may blend across it */
  jump: boolean;
  t: number; day: number;
  /** seconds since this patient began: bedside seconds plus 86400 per disease day (and fraction of one); the stay's one clock */
  clockS: number;
  running: boolean; speed: number; clock: 'hemo' | 'disease';
  pulsing: boolean; morphing: boolean; settling: boolean; phase: number;
  /** node pressures (mmHg): beat by beat, and eased (Pf) */
  P: Float32Array; Pf: Float32Array;
  /** edge flows (mL/s) beat by beat, and eased (Qf) */
  Q: Float32Array; Qf: Float32Array;
  ext: Float32Array;
  /** edge diameters (mm) */
  D: Float32Array;
  metrics: Metrics;
  events: unknown[];
  params?: unknown;
  /** how many `setParams` messages the host had taken when this frame was made: a page that has sent more drops this frame's `params` as older than its own copy */
  paramsRev: number;
}

/** What the host posts back. */
export type FromWorker =
  | EngineFrame
  | { type: 'presetLoaded'; reqId?: number; id: string; params: unknown }
  | { type: 'presets'; reqId: number; presets: { id: string; label: string; group: string; summary?: string; note?: string; days: number }[] }
  | { type: 'metrics' | 'snapshot' | 'explain' | 'healthy' | 'presetMetrics' | 'history' | 'sequence' | 'prerolled' | 'perfStats' | 'whatIf'; reqId: number; [k: string]: unknown }
  | { type: 'seqStep'; reqId: number; i: number; [k: string]: unknown }
  | { type: 'crash'; message: string }
  | { type: 'error'; reqId?: number; message: string };
