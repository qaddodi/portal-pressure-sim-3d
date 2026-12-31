// @ts-check
import { deepFreeze } from '../core/physiology.js';
// A liver smaller than a whole one: a hemiliver graft at living-donor transplantation, or the remnant after a resection (params.liverSize, the share
// of a whole liver, 0.2 to 1; scoped 31 Dec 2026, his card "Liver size, quick wins alongside").
// - What the size changes (engine.js): every liver zone's resistance and the arterial bed's rise as 1 / size (as many fewer vessels side by side), the
//   sinusoids hold as much less blood for a pressure, and the liver forms as much less lymph at the same pressures. At size 1 nothing is touched.
// - What it does not change: the buffer response still reads the portal inflow against a whole liver's (Qpref), so a hyperperfused graft's artery is
//   not narrowed; there is no graft injury, no regeneration and no one-lobe anatomy (both lobes shrink together). validation/limits.json.
// - The 1 / size law has no direct human measurement: the ledger's ldlt rows hold it against flows and pressures measured at transplantation.

/** A whole liver's volume, mL: the model's typical adult (standard liver volume formulas give about 1,400 to 1,700 mL for a 70 kg adult), and tissue weighed as 1 g/mL. */
export const WHOLE_LIVER_ML = 1500;
/** A healthy spleen's volume, mL, at the model's healthy length (11 cm): 214.6 cm3 on CT in 140 adults (Prassopoulos 1997, PMID 9038125). */
export const SPLEEN_ML = { healthy: 215, atCm: 11 };
/** The published lines the readings are held against (teaching marks, not laws of the model): portal flow per 100 g and portal pressure by consensus
 *  (Kow 2023, PMID 37749812); the graft-to-spleen volume ratio under which portal hyperperfusion was likely (0.6, Cheng 2006, PMID 17061990) and at or
 *  under which splenectomy was done (0.70, Yao 2026, PMID 40632644). */
export const GRAFT_LINES = { portalPer100g: 250, portalPressure: 15, toSpleenCheng: 0.6, toSpleenYao: 0.7 };

/** A spleen's volume (mL) from its length (cm): the healthy volume scaled by the cube of the length, a model choice (one length stands for all three axes). */
export const spleenVolumeMl = (cm) => (cm > 0 ? SPLEEN_ML.healthy * Math.pow(cm / SPLEEN_ML.atCm, 3) : 0);

/** The readings a surgeon asks of a graft, from the liver's size and the flows into it (L/min) and the spleen's length (cm; 0: no spleen).
 *  @param {{ size: number, portalLmin: number, arteryLmin: number, spleenCm: number, wholeMl?: number }} a */
export function graftReadings({ size, portalLmin, arteryLmin, spleenCm, wholeMl = WHOLE_LIVER_ML }) {
  const volume = size * wholeMl, spleen = spleenVolumeMl(spleenCm);
  return {
    size, volume, weight: volume,                              // mL and g
    portalPer100g: portalLmin * 1000 / (volume / 100),         // mL/min per 100 g of liver
    arteryPer100g: arteryLmin * 1000 / (volume / 100),
    spleenVolume: spleen,                                      // mL
    toSpleen: spleen > 0 ? volume / spleen : null,             // liver (graft) volume over spleen volume
  };
}

for (const t of [SPLEEN_ML, GRAFT_LINES]) deepFreeze(t);
