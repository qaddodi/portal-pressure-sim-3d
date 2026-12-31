// The model's patient-parameter record (engine/hales/portal/scenario.js defaultParams), typed. The engine is plain JS, so this is written here and held to the engine by the
// checks at the foot: a key the engine adds, drops, renames or changes the type of fails `npm run typecheck`.
import type { defaultParams } from '../engine/hales/portal/scenario.js';

type Zones = { pre: number; sin: number; post: number };
export type StentGeom = { len?: number; waist?: number; trans?: number; red?: number };
export type Stent = { on: boolean; d: number };

export type Params = {
  cirrhosis: number; psvd: number; nrh: number;
  fibrosis: { R: Zones; L: Zones };
  /** by vessel id, 0 to 1 */
  stenosis: Record<string, number>; thrombus: Record<string, number>;
  stentGeom: Record<string, StentGeom>; stenosisSite: Record<string, string>;
  liverSize: number;
  splenicRx: number; splanchnicTone: number; meal: number; pvWidth: number; plateletOutput: number; anemia: number; systemicTone: number; contractility: number; tr: number; pericardial: number;
  albumin: number; albuminSet: boolean; gestation: number; habrStrength: number; apShunt: number;
  respiration: boolean; respDepth: number; pulsatile: boolean;
  spontaneous: { C5: boolean; C6: boolean; [id: string]: boolean };
  isolatedGV: boolean; occludedBy: Record<string, string>; occluded: Record<string, boolean>;
  tips: Stent; dips: Stent;
  portocaval: boolean; portocavalSide: boolean;
  /** by shunt id, its diameter in mm */
  customShunts: Record<string, number>;
  dsrs: boolean; mesocaval: boolean; rex: boolean; balloonEso: boolean; balloonGas: boolean; anticoag: boolean; diuretics: boolean; fenestrae: number;
  drugs: { propranolol: boolean; carvedilol: boolean; terlipressin: boolean; octreotide: boolean };
  nsbbGain: number;
  catheter: { vein: string | null; wedged: boolean; communication: boolean; beyond: boolean };
  bleeding: boolean; deterministicRupture: boolean; seed: number;
};

/** A patch: any part of the record, at any depth (scenario.js deepMerge). */
export type ParamsPatch<T = Params> = { [K in keyof T]?: T[K] extends Record<string, unknown> ? ParamsPatch<T[K]> : T[K] };

// ---- held to the engine (types only: nothing runs) ----
type Engine = ReturnType<typeof defaultParams>;
type Holds<T extends true> = T;
type SameKeys<A, B> = [Exclude<keyof A, keyof B>, Exclude<keyof B, keyof A>] extends [never, never] ? true : false;
export type ParamsMatchesEngine = [
  Holds<SameKeys<Engine, Params>>,
  Holds<SameKeys<Engine['fibrosis']['R'], Zones>>,
  Holds<SameKeys<Engine['tips'], Stent>>,
  Holds<SameKeys<Engine['drugs'], Params['drugs']>>,
  Holds<SameKeys<Engine['catheter'], Params['catheter']>>,
  // (every default the engine hands out is a legal value of the typed record)
  Holds<Engine extends Params ? true : false>,
];
