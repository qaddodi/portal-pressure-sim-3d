// One table for what closes a vessel (glue/embolization audit, 2 Dec 2026). The engine knows only a switch, `params.occluded[vesselId]`: no material, no route. Everything the app says or
// draws about HOW a vessel was closed (the scope's cast, the change list's words, the story's "procedure" rows, what a varix card calls itself) was re-derived from a vessel id in each place, and
// the places disagreed (a BRTO-closed varix drawn with a glue cast and read "Glued"; an untreated isolated-fundal-varix patient's esophageal varices read "Obliterated").
// Every surface asks THIS table; tests/occlusion.test.ts pins it. Pure: no engine, no scene.
import { PROCEDURES } from '../scene/procedures/copied/procedure-names.js';

/** What was put in the vessel: the one thing that decides how it is drawn and worded. */
export type OcclusionMaterial = 'cyanoacrylate' | 'sclerosant' | 'coil' | 'embolic';
/** Which varix a closed vessel treats: the fundal varix (GV), the esophageal varices (VAR), or none (a shunt closed for encephalopathy). */
export type VarixSite = 'GV' | 'VAR';

export interface OcclusionRow {
  /** the vessel the engine switch is on (params.occluded[vessel]) */
  vessel: string;
  material: OcclusionMaterial;
  /** the key of the procedure's names in procedure-names.js */
  procedure: keyof typeof PROCEDURES;
  /** the Treat list's words for the change; null: the vessel's own label followed by "occluded" */
  change: string | null;
  /** the varix this closure treats, or null */
  treats: VarixSite | null;
}

/**
 * The vessels a procedure closes and what it closes them with. C2 is the short gastric feeder (EUS or endoscopic glue); C5 the gastrorenal shunt (BRTO and BATO: sclerosant, and the model
 * closes C2 with it); C6 the splenorenal shunt (embolization for encephalopathy); C1a the coronary vein's feed to the esophageal varices (coils with a TIPS).
 */
export const OCCLUSIONS: readonly OcclusionRow[] = [
  { vessel: 'C2', material: 'cyanoacrylate', procedure: 'glue', change: PROCEDURES.glue.label, treats: 'GV' },
  { vessel: 'C5', material: 'sclerosant', procedure: 'brto', change: 'BRTO (gastrorenal shunt occluded)', treats: 'GV' },
  { vessel: 'C6', material: 'embolic', procedure: 'shuntEmbolization', change: PROCEDURES.shuntEmbolization.label, treats: null },
  { vessel: 'C1a', material: 'coil', procedure: 'tipsCoils', change: PROCEDURES.tipsCoils.label, treats: 'VAR' },
];
const BY_VESSEL = new Map(OCCLUSIONS.map((r) => [r.vessel, r]));

/** The table's row for a vessel, or null (a vessel plugged by hand has no procedure of its own). */
export const occlusionOf = (vessel: string): OcclusionRow | null => BY_VESSEL.get(vessel) ?? null;

/** Whether `occ:<vessel>` (a change's key) is a named procedure. */
export const isOcclusionProcedureKey = (key: string): boolean => key.startsWith('occ:') && BY_VESSEL.has(key.slice(4));

type P = { occluded?: Record<string, boolean> } | null | undefined;

/**
 * The closure that treats a varix, or null when none was done to it. This is the TREATED test: the engine's `closed` flag also reads true for a varix that was never there (the esophageal
 * varices of an isolated fundal varix, which have no feeder until BRTO), and that is not a treatment.
 */
export function treatedVarix(p: P, site: VarixSite): OcclusionRow | null {
  const o = p?.occluded;
  if (!o) return null;
  // (BRTO first: it closes the whole chain, glue or no glue before it)
  for (const r of [BY_VESSEL.get('C5')!, BY_VESSEL.get('C2')!, BY_VESSEL.get('C1a')!]) if (r.treats === site && o[r.vessel]) return r;
  return null;
}

/**
 * Whether glue is in the fundal varix: C2 closed (by the EUS slide or the Endoscopy Glue button, which set the same switch). A hard cast is there then, whatever was done after; a varix closed
 * by BRTO alone has none.
 */
export const varixGlued = (p: P): boolean => !!p?.occluded?.C2;
