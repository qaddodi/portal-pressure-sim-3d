// @ts-check
// The one table of procedure names (play-test and Mohammad's rules, 16 Nov 2026). Every place that names a procedure takes its button label, its full name
// and its spoken line from here, so one procedure never reads three ways ("Band ligation" in Treat, "Band (EVL)" on the Varices card; "Warren shunt" beside
// "Distal splenorenal"; "Play TIPS" and "Play BRTO" with no word of what they are). No imports: the engine's labels and the tests read it too.
//   label  what the button and a history line say (the short, usual name, with the abbreviation a US physician says)
//   long   the full name, in the tooltip and the spoken label
// (The Warren shunt is the distal splenorenal shunt: US physicians say DSRS. The old eponym appears here and nowhere else in the app's words, tests/procedure-names.test.js.)
/** @import { ProcParams } from './proc-spec.js' */
export const PROCEDURES = Object.freeze({
  band: { label: 'Band (EVL)', long: 'Endoscopic variceal ligation (band ligation)' },
  balloon: { label: 'Balloon tamponade', long: 'Balloon tamponade of bleeding varices' },
  tips: { label: 'TIPS', long: 'Transjugular intrahepatic portosystemic shunt (TIPS)' },
  dips: { label: 'DIPS', long: 'Direct intrahepatic portosystemic shunt (DIPS)' },
  brto: { label: 'BRTO', long: 'Balloon-occluded retrograde transvenous obliteration (BRTO)' },
  // (the other two ways to close the gastrorenal shunt before the sclerosant or sponge goes in: owner, 2 Dec 2026, "Yes should get everything")
  parto: { label: 'PARTO', long: 'Plug-assisted retrograde transvenous obliteration (PARTO)' },
  carto: { label: 'CARTO', long: 'Coil-assisted retrograde transvenous obliteration (CARTO)' },
  bato: { label: 'BATO', long: 'Balloon-occluded antegrade transvenous obliteration (BATO)' },
  dsrs: { label: 'Distal splenorenal shunt (DSRS)', long: 'Distal splenorenal shunt (DSRS), the selective surgical shunt also called the Warren shunt' },
  paracentesis: { label: 'Paracentesis', long: 'Large-volume paracentesis' },
  // (living-donor transplantation and the ways to lower a small graft's inflow, docs/approved/liver-graft.md)
  ldlt: { label: 'Living-donor transplant', long: 'Living-donor liver transplant (LDLT)' },
  splenicLigation: { label: 'Splenic artery ligation', long: 'Splenic artery ligation, the spleen left in' },
  hemiportocaval: { label: 'Hemiportocaval shunt', long: 'Hemiportocaval shunt: a branch of the portal vein joined to the vena cava' },
  // (the gastric varices' button in the scope's stomach view: owner, 2 Dec 2026, "Glue (cyanoacrylate)", not Band)
  glue: { label: 'Glue (cyanoacrylate)', long: 'Cyanoacrylate glue injection of gastric varices' },
  // (the other things that close a vessel, 2 Dec 2026 audit: the slides' own plays and the Treat list's changes say them one way, procedure-names.js)
  eusglue: { label: 'EUS coils and glue', long: 'EUS-guided coils and cyanoacrylate glue injection of gastric varices' },
  shuntEmbolization: { label: 'Shunt embolization', long: 'Embolization of a spontaneous portosystemic shunt (coils, plug or sclerosant)' },
  tipsCoils: { label: 'TIPS with coils', long: 'TIPS with coil embolization of the coronary vein' },
});

/** The button's words for a procedure. */
export const procLabel = (/** @type {keyof typeof PROCEDURES} */ id) => PROCEDURES[id].label;

// ── What closes a vessel (glue/embolization audit, 2 Dec 2026) ──
// The engine knows only a switch, `params.occluded[vesselId]`: no material, no route. Everything the app says or draws about HOW a vessel was closed (the scope's cast, the Treat list's words, the story's
// "procedure" rows, what a varix card calls itself) was re-derived from a vessel id in each place, and the places disagreed (a BRTO-closed varix drawn with a glue cast and read "Glued"; an untreated
// isolated-fundal-varix patient's esophageal varices read "Obliterated"). Every surface asks THIS table; tests/occlusion.test.ts pins it. Lives with the procedure names (the names are the table's words).
//   material  what was put in the vessel: 'cyanoacrylate' | 'sclerosant' | 'coil' | 'embolic'
//   procedure the key of the procedure's names above
//   change    the Treat list's words for the change
//   how       (C5 only) which way the shunt was closed, `params.occludedBy[vessel]`: absent or 'brto' (balloon, then sclerosant), 'parto' (a vascular plug, then gelatin sponge) or 'carto' (coils, then gelatin sponge)
//   treats    the varix it treats: 'GV' (fundal), 'VAR' (esophageal), or null (a shunt closed for encephalopathy)
/**
 * The vessels a procedure closes and what it closes them with. C2 is the short gastric feeder (EUS or endoscopic glue); C5 the gastrorenal shunt (BRTO and BATO: sclerosant, and the model
 * closes C2 with it); C6 the splenorenal shunt (embolization for encephalopathy); C1a the coronary vein's feed to the esophageal varices (coils with a TIPS).
 */
export const OCCLUSIONS = Object.freeze([
  { vessel: 'C2', material: 'cyanoacrylate', procedure: 'glue', change: PROCEDURES.glue.label, treats: 'GV' },
  { vessel: 'C5', material: 'sclerosant', procedure: 'brto', change: 'BRTO (gastrorenal shunt occluded)', treats: 'GV', how: 'brto' },
  { vessel: 'C5', material: 'plug and gelatin sponge', procedure: 'parto', change: 'PARTO (gastrorenal shunt occluded)', treats: 'GV', how: 'parto' },
  { vessel: 'C5', material: 'coil and gelatin sponge', procedure: 'carto', change: 'CARTO (gastrorenal shunt occluded)', treats: 'GV', how: 'carto' },
  { vessel: 'C6', material: 'embolic', procedure: 'shuntEmbolization', change: PROCEDURES.shuntEmbolization.label, treats: null },
  { vessel: 'C1a', material: 'coil', procedure: 'tipsCoils', change: PROCEDURES.tipsCoils.label, treats: 'VAR' },
]);
// (a vessel's own row is its first: C5 is BRTO unless the patient says how it was closed)
/** @typedef {typeof OCCLUSIONS[number]} Occlusion */
/** @type {Map<string, Occlusion>} */
const BY_VESSEL = new Map();
for (const r of OCCLUSIONS) if (!BY_VESSEL.has(r.vessel)) BY_VESSEL.set(r.vessel, r);
const BY_HOW = new Map(OCCLUSIONS.filter((r) => r.how).map((r) => [`${r.vessel}:${r.how}`, r]));

/** How a vessel was closed, as the patient records it (`occludedBy`), or null: a patient who loads with C5 closed and no record reads as BRTO. */
export const occludedHow = (/** @type {ProcParams | null | undefined} */ p, /** @type {string} */ vessel) => p?.occludedBy?.[vessel] ?? null;

/** The table's row for a vessel (and, for C5, how it was closed), or null (a vessel plugged by hand has no procedure of its own).
 *  @param {string} vessel
 *  @param {string | null | undefined} [how] */
export const occlusionOf = (vessel, how) => (how && BY_HOW.get(`${vessel}:${how}`)) || BY_VESSEL.get(vessel) || null;

/** Whether `occ:<vessel>` (a change's key) is a named procedure. */
export const isOcclusionProcedureKey = (/** @type {string} */ key) => key.startsWith('occ:') && BY_VESSEL.has(key.slice(4));

/**
 * The closure that treats a varix, or null when none was done to it. This is the TREATED test: the engine's `closed` flag also reads true for a varix that was never there (the esophageal
 * varices of an isolated fundal varix, which have no feeder until BRTO), and that is not a treatment.
 */
export function treatedVarix(/** @type {ProcParams | null | undefined} */ p, /** @type {string | null} */ site) {
  const o = p?.occluded;
  if (!o) return null;
  // (BRTO first: it closes the whole chain, glue or no glue before it)
  for (const r of /** @type {Occlusion[]} */ ([BY_VESSEL.get('C5'), BY_VESSEL.get('C2'), BY_VESSEL.get('C1a')])) if (r.treats === site && o[r.vessel]) return r;
  return null;
}

/**
 * Whether glue is in the fundal varix: C2 closed (by the EUS slide or the Endoscopy Glue button, which set the same switch). A hard cast is there then, whatever was done after; a varix closed
 * by BRTO alone has none.
 */
export const varixGlued = (/** @type {ProcParams | null | undefined} */ p) => !!p?.occluded?.C2;
