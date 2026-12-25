// @ts-check

// The summary tables' marks and the readouts' ratings, kept free of the page so a test can recompute every cell:
// each column's cut-offs (CUT, the same as the readouts' status colors), the direction a cell's arrow points against
// normal (dirAbs) or against a reference patient (dirRel), and the colour that goes with it.

import { FLOW_CUTS } from '../../../engine/hales/portal/flow-cuts.js';
import { HVPG_CUTS, PPG_CUTS, PV_CUTS, hvpgRate, ppgRate, psgRate, pvSev, PSG_TARGET, RATE_OF_SEV, HVPG_WORDS, PPG_WORDS } from '../../../engine/hales/portal/pressure-cuts.js';
import { SSM_CUTS } from '../../../engine/hales/portal/ssm-cuts.js';
import { KIDNEY_CUTS } from '../../../engine/hales/portal/kidney-cuts.js';
import { SAAG_PORTAL, TP_HIGH, TP_SBP } from '../../../engine/hales/portal/ascites-cuts.js';
import { LSM_CUTS, lsmContext } from '../../../engine/hales/portal/lsm-cuts.js';
import { TRANSFUSE } from '../../../engine/hales/portal/transfusion-cuts.js';
import { reductionJet } from '../../../engine/hales/portal/stent-geom.js';
import { stentBand, gateKindsOf } from '../../../engine/stent-typed.js';
import { factText, factValue } from '../../../clinical/facts.ts';
import { tenth } from '../../../engine/hales/core/gap.js';
import { printsLitres } from '../../tests/abdomen/shown.ts';
import { liverResistanceAt } from '../../../engine/liver-res.ts';
import { absentWord } from '../../../shared/cuts.ts';
/** @import { Rating, Facts, Tile, Rates, Scale } from './table-marks-types.d.ts' */

export const NO_ASC = 150;
export const ASC_G2 = 1500;   // mL: grade 2, the moderate belly, starts here   // mL: below it there is no ascites to tap (ultrasound grade 1 starts here)
// (The ratings are fixed pairs [colour class, word], made once and handed out as the same frozen arrays: a tile's rating is asked for on every
// frame it is drawn, and a caller only reads it.)
const tup = (/** @type {string | null} */ a, /** @type {string} */ b) => /** @type {Rating} */ (Object.freeze([a, b]));
const T_ok_None = tup('ok', 'None');
const T_ok_Trace = tup('ok', 'Trace');   // (under Grade 1 yet printing 0.1 L: shown.ts)
const T_mid_Small = tup('mid', 'Small');
const T_hi_Large = tup('hi', 'Large');
const T_hi_Severe = tup('hi', 'Severe');
const T_mid_High = tup('mid', 'High');
const T_ok_Normal = tup('ok', 'Normal');
const T_hi_High = tup('hi', 'High');
const T_null_No_ascites = tup(null, 'No ascites');
const T_hi_Portal_HTN = tup('hi', 'Portal HTN');
const T_ok_Not_portal = tup('ok', 'Not portal');
const T_info_High = tup('info', 'High');
const T_mid_SBP_risk = tup('mid', 'SBP risk');
const T_info_Low = tup('info', 'Low');
const T_info_Congestion = tup('info', 'Congestion');
const T_info_Vascular = tup('info', 'Vascular');
const T_mid_Grade_1 = tup('mid', 'Small');
const T_hi_Grade_2 = tup('hi', 'Moderate');
const T_hi_Grade_3 = tup('hi', 'Large');
const T_mid_Large = tup('mid', 'Large');
const T_mid_Low = tup('mid', 'Low');
const T_hi_Hepatofugal = tup('hi', 'Hepatofugal');
const T_hi_No_flow = tup('hi', 'No flow');
const T_null_Hepatopetal = tup(null, 'Hepatopetal');
const T_hi_Reversed = tup('hi', 'Reversed');
const T_hi_Stasis = tup('hi', 'Stasis');
const T_mid_Slow = tup('mid', 'Slow');
/** The main portal vein's Slow cut (cm/s): the talks' normal floor, one fact (his OK, 20 Dec 2026; it was 15). */
const PV_SLOW = factValue('velocity.ge-16-cms');
const T_mid_Moderate = tup('mid', 'Moderate');
const T_ok_Small = tup('ok', 'Small');
const T_hi_Low = tup('hi', 'Low');
const T_mid_Falling = tup('mid', 'Falling');
/** The mean arterial pressure under which a fall of MAP_FALL or more from the reading it counts from is a warning, not an improvement. */
export const MAP_WATCH = 80, MAP_FALL = 5;
const T_hi_CSPH = tup('hi', 'CSPH');
const T_mid_Borderline = tup('mid', 'Likely cACLD');
const T_mid_cACLD = tup('mid', 'Suggests cACLD');
const T_mid_Indeterminate = tup('mid', 'Indeterminate');
const T_info_Slow = tup('info', 'Slow');
const T_hi_Fast = tup('hi', 'Fast');
const T_hi_Complete = tup('hi', 'Complete');
const T_hi_Partial = tup('hi', 'Partial');
const T_mid_Minimal = tup('mid', 'Minimal');
const T_ok_Low = tup('ok', 'Low');
// The kidney's readings (the Tests > Kidney card's own rules, src/ui/tests/kidney/model.ts): urine sodium against the target that keeps balance
// (the diet less what leaves by sweat and stool), renin against the healthy patient's.
const T_mid_Retaining = tup('mid', 'Retaining'), T_ok_Meets_target = tup('ok', 'Meets target'), T_mid_Raised = tup('mid', 'Raised');
const T_ok_10 = tup('ok', factText('nsbb.response.primary'));
const T_ok_12_mmHg = tup('ok', factText('nsbb.response.hvpg'));
const T_hi_10 = tup('hi', '<10%');
// (The HVPG's and PPG's bands as their ratings, each with its short word from pressure-cuts.js: { ok: ['ok', 'Normal'], mid: …, hi: … }.)
const bandTups = (/** @type {Record<string, readonly string[]>} */ words) => Object.fromEntries(Object.entries(words).map(([sev, w]) => [/** @type {Record<string, string>} */ (RATE_OF_SEV)[sev],
  tup(/** @type {Record<string, string>} */ (RATE_OF_SEV)[sev], w[0])]));
const HVPG_T = bandTups(HVPG_WORDS), PPG_T = bandTups(PPG_WORDS);
const PV_T = /** @type {Record<string, Rating>} */ ({ ok: T_ok_Normal, caution: T_mid_High, danger: T_hi_Severe });
const NO_RATE = tup(null, '');
/** The urine sodium (mmol/day) that keeps balance, as the engine's kidney defines it (diet less non-urinary loss), and the 3 mmol the Kidney card allows either side (its NAME_MIN). */
export const UNA_TARGET = KIDNEY_CUTS.unaNeed, UNA_TOL = 3;
/** Renin, × the healthy patient's: 1.0 within a tenth either side reads as the healthy reading (the Kidney card prints one decimal). */
export const RENIN_LO = 0.9, RENIN_HI = 1.1;
export const vSize = (/** @type {number} */ v) => (v < 2.5 ? T_ok_None : v < 5 ? T_mid_Small : T_hi_Large);

export const RATE = /** @type {Rates} */ ({
  hvpg: (v) => HVPG_T[hvpgRate(v)],
  ppg: (v) => /** @type {[string, string]} */ (PPG_T[ppgRate(v)]),
  // (EUS-PPG is read on the HVPG's cut-offs, as the EUS-PPG animation says.)
  eus: (v) => HVPG_T[hvpgRate(v)],
  // (A pressure is rated on the number it prints, to a tenth, by the engine's one rounding rule: 4 Dec UI review, I-04.)
  pv: (v) => PV_T[pvSev(v)],
  // The wedged and free pressures have no cut-offs of their own in the guidelines, so each reads as the pressure it stands for: the wedged
  // (sinusoidal, in a healthy liver about the portal) pressure as the portal vein's, the free one as the IVC's, which AASLD 2024 (Box 2) says it
  // should match within 2 mmHg. (Their summary-table arrows use the same numbers: RAW.)
  whvp: (v) => PV_T[pvSev(v)],
  fhvp: (v) => (tenth(v) > 8 ? T_hi_High : T_ok_Normal),
  sin: (v) => (tenth(v) >= 12 ? T_hi_Severe : tenth(v) >= 9 ? T_mid_High : T_ok_Normal),
  saag: (v, f) => (/** @type {number} */ (/** @type {Facts} */ (f).asc) < NO_ASC ? T_null_No_ascites : v >= SAAG_PORTAL ? T_hi_Portal_HTN : T_ok_Not_portal),
  // (Protein is neither good nor bad, except that below 1.5 g/dL it no longer guards against infection.)
  tp: (v, f) => (/** @type {number} */ (/** @type {Facts} */ (f).asc) < NO_ASC ? T_null_No_ascites : v >= TP_HIGH ? T_info_High : v < TP_SBP ? T_mid_SBP_risk : T_info_Low),
  asc: (v) => (v < NO_ASC ? (printsLitres(v) ? T_ok_Trace : T_ok_None) : v < ASC_G2 ? T_mid_Grade_1 : v < 5000 ? T_hi_Grade_2 : T_hi_Grade_3),
  varix: vSize, gv: vSize,
  spleen: (v) => (absentWord('spleen', v) ? NO_RATE : v > 16 ? T_hi_Large : v > 13 ? T_mid_Large : T_ok_Normal),
  plt: (v) => (v < 100 ? T_hi_Severe : v < 150 ? T_mid_Low : T_ok_Normal),
  // (A flow that reads 0.0 is no flow, as with a clotted portal vein: it has no direction.)
  pvFlow: (v) => (v < 0 ? T_hi_Hepatofugal : v === 0 ? T_hi_No_flow : T_null_Hepatopetal),
  // Main portal vein velocity on Doppler: PV_SLOW (16 cm/s) or more normal, slower is slow, under FLOW_CUTS.stasis either way stasis (as the Doppler tool's judgeFlow), backward past it reversed.
  pvVel: (v) => (v <= -FLOW_CUTS.stasis ? T_hi_Reversed : v < FLOW_CUTS.stasis ? T_hi_Stasis : v < PV_SLOW ? T_mid_Slow : T_ok_Normal),
  liver: (v) => (v <= FLOW_CUTS.liverSevere ? T_hi_Severe : v <= FLOW_CUTS.liverLow ? T_mid_Low : T_ok_Normal),
  shunt: (v) => (v >= FLOW_CUTS.shuntLarge ? T_hi_Large : v >= FLOW_CUTS.shuntModerate ? T_mid_Moderate : T_ok_Small),
  // (The blood pressure: low at a mean <65 or a systolic <90 mmHg, Baveno VIII 4.6's two limits for carvedilol.)
  map: (v, f) => (v < KIDNEY_CUTS.mapBeta || /** @type {number} */ (f?.sbp) < KIDNEY_CUTS.sbpBeta ? T_hi_Low :
    v < MAP_WATCH && /** @type {number} */ (f?.mapFrom) - v >= MAP_FALL ? T_mid_Falling : T_ok_Normal),
  sbp: (v) => (v < KIDNEY_CUTS.sbpBeta ? T_hi_Low : T_ok_Normal),
  // (The stent's peak velocity: the Doppler card's own range for a stent, 90 to 190 cm/s for an 8 to 10 mm one and scaled for another diameter, the fingerprint's tipsD / dipsD:
  // stentCuts below; its other readings are numbers only.)
  // (An 8 to 10 mm stent has the reported range, so "Normal" / "Low" / "High". Any other diameter has a band the app scaled itself, which no study validates: it reads
  // "In / Under / Over band" in the neutral tone (the tile's long text names it the provisional model band), never a clinical verdict, stentVelRate below.)
  tipsVel: (v, f) => stentVelRate(v, 'tips', f),
  dipsVel: (v, f) => stentVelRate(v, 'dips', f),
  // (rpp, the abdominal perfusion pressure MAP − IAP, has no rating: no guideline gives it a cut-off, kidney-cuts.js.)
  // Liver stiffness (Baveno VIII): under 10 kPa normal, 10 to 15 suggests cACLD, 15 to 25 borderline (the indeterminate zone), 25 or more
  // CSPH (all suggestive, not proof: the slides' words say "likely").
  // (A congested liver is stiff from pressure, and a vascular one has no scar to read: the cut-offs are for compensated advanced chronic liver disease, so a raised stiffness reads as gray information there; lsm-cuts.js lsmContext. The spleen's rules are off for congestion only.)
  lsm: (v, f) => { const c = lsmContext(f); return c === 'congested' ? T_info_Congestion : c === 'vascular' && v >= LSM_CUTS.unlikely ? T_info_Vascular : v >= LSM_CUTS.ruleIn ? T_hi_CSPH : v >= LSM_CUTS.likely ? T_mid_Borderline : v >= LSM_CUTS.unlikely ? T_mid_cACLD : T_ok_Normal; },
  // Spleen stiffness (Baveno VIII, the 100 Hz probe; ssm-cuts.js): over 55 kPa CSPH, under 40 low (the screening scope can be spared
  // without a beta-blocker), the indeterminate zone between. (A healthy spleen reads about 17; the bar's tick at 25 is the resolution cut-off.)
  ssm: (v, f) => (lsmContext(f) === 'congested' ? T_info_Congestion : v > SSM_CUTS.ruleIn ? T_hi_CSPH : v >= SSM_CUTS.spareScope ? T_mid_Indeterminate : T_ok_Low),
  ra: (v) => (v > 8 ? T_hi_High : T_ok_Normal),
  // The urine sodium that keeps the patient's sodium in balance is the diet less the non-urinary losses (kidney-cuts.js unaNeed, 78 mmol/day);
  // a day within UNA_TOL of it meets it, as the Kidney card's balance line reads it ("Sodium balance is even"), and under it the kidney is retaining.
  // No guideline gives either a cut-off: the model's own balance, so no red.
  // ("Sodium balance is even"), and under it the kidney is retaining. No guideline gives either a cut-off: the model's own balance, so no red.
  una: (v) => (v < UNA_TARGET - UNA_TOL ? T_mid_Retaining : T_ok_Meets_target),
  // Renin as a multiple of the healthy patient's (kidney.js boundRenin): within a tenth of 1 is the healthy reading; below it the model's drive is slack
  // (a beta-blocker's renin block), above it the retaining drive is on. Gray below: information, not a fault.
  renin: (v) => (v < RENIN_LO ? T_info_Low : v < RENIN_HI ? T_ok_Normal : T_mid_Raised),
  // (the renal perfusion pressure and the renal blood flow carry their numbers only: the Kidney card gives them no cut-off, docs/approved/kidney-card.md "Drop the perfusion cut")
  salb: (v) => (v < 3.5 ? T_mid_Low : T_ok_Normal),
  // (A slow rate is no warning on its own: beta-blocked patients aim for 55 to 60, so its band is plain gray.)
  hr: (v) => (v < 60 ? T_info_Slow : v > 100 ? T_hi_Fast : T_ok_Normal),
  ivc: (v) => (v > 8 ? T_hi_High : T_ok_Normal),
  // Portal vein clot, the share of the lumen it fills, in EASL 2025's grades (Table 4): minimal up to half, partial past it, complete.
  clot: (v) => (v >= 0.995 ? T_hi_Complete : v > 0.5 ? T_hi_Partial : v >= 0.05 ? T_mid_Minimal : T_ok_None),
  hb: (v) => (v < TRANSFUSE.lo ? T_hi_Severe : v < 12 ? T_mid_Low : T_ok_Normal),
  // (Where the hemoglobin is heading once the plasma has refilled after a bleed, engine.js RED: read against the same cut-offs, the 7 a transfusion is given at.)
  hbTo: (v) => (v < TRANSFUSE.lo ? T_hi_Severe : v < 12 ? T_mid_Low : T_ok_Normal),
  // Cardiac output and blood volume (22 Oct, Mohammad: any tile should show its normal where it can). The guideline files give no numbers for
  // either, so these are the standard physiology ranges: a resting adult's cardiac output is 4 to 8 L/min (cardiac index 2.5 to 4 L/min/m²), and
  // the blood volume is about 70 mL/kg, 4.5 to 5.5 L for the model's 70 kg adult (±10% of its 5.0 L). Low is the warning (red). High is only
  // information (gray, like a slow heart rate): pregnancy, fever or cirrhosis's hyperdynamic circulation raise both without anything being wrong
  // with the tile's reading itself, so it never reads as a fault.
  co: (v) => (v < 4 ? T_hi_Low : v > 8 ? T_info_High : T_ok_Normal),
  bv: (v) => (v < 4500 ? T_hi_Low : v > 5500 ? T_info_High : T_ok_Normal),
  // The model's encephalopathy risk index (metrics.heRisk: the shunted share of the blood and the liver's lost perfusion, weighted by cirrhosis, 0 to 1): Low under 0.35,
  // Moderate under 0.45, High from there. It is the model's own index, not a clinical score, and its tile says so.
  he: (v) => (v < 0.35 ? T_ok_Low : v < 0.45 ? T_mid_Moderate : T_hi_High),
  // The HVPG response (slide field hvpgResp): the fall from a named slide's HVPG, in percent. Before any bleed a fall of 10% or more, or to 12 mmHg or less, marks a response
  // (fact nsbb.response); after a bleed it is 20% or more, or to 12 mmHg or less (fact nsbb.response.after-bleed; owner, 11 Dec 2026, two rules). This table rates by the 10% rule only:
  // the app asks src/ui/cards/ratings.ts, which reads the slide's own cut.
  // (respAt: the HVPG now, as its tile prints it; the bar's bands read the fall alone.)
  hvpgFall: (v, f) => (v >= 10 ? T_ok_10 : f?.respAt != null && f.respAt <= 12 ? T_ok_12_mmHg : T_hi_10),
});
// Each tile: its name (n: a short one for a narrow tile, three in a row on a tablet or phone), what it is, the unit, the decimals (1 unless d), a scale (x) and which way is better
// (−1 lower, 1 higher) for the colour of a change.
// A reading that the bottom bar and Tests › Readouts show carries its long description too (long: their tiles' hover text and spoken name), so a reading is
// defined once (unification audit, finding 6; moved from dock.js TILES, the words unchanged).
export const TILE = /** @type {Record<string, Tile>} */ ({
  hvpg: { t: 'HVPG', s: 'WHVP − FHVP', u: 'mmHg', better: -1, long: 'Hepatic venous pressure gradient: HVPG = WHVP − FHVP (wedged minus free hepatic venous pressure). Estimates the sinusoidal pressure gradient; normal ≤5 mmHg, CSPH ≥10 mmHg.' },
  ppg: { t: 'PPG', s: 'PV − IVC', u: 'mmHg', better: -1, long: 'Portal pressure gradient: PPG = portal vein pressure − IVC pressure (portal confluence minus suprahepatic IVC), read directly from the model network. Unlike the HVPG, it includes presinusoidal and prehepatic resistance. The line at 6 mmHg is the model\'s reference line, not a guideline cut-off; after a TIPS the gradient is read against the post-TIPS target, under 12 mmHg.' },
  eus: { t: 'EUS-PPG', s: 'Portal − hepatic vein', u: 'mmHg', better: -1 },
  pv: { t: 'Portal vein pressure', n: 'PV pressure', s: 'Pressure', u: 'mmHg', better: -1, long: 'Portal vein pressure at the portal confluence, absolute (model value). Normal ≤10 mmHg.' },
  sin: { t: 'Sinusoidal pressure', n: 'Sinusoids', s: 'Pressure', u: 'mmHg', better: -1 },
  whvp: { t: 'WHVP', s: 'Wedged hepatic vein', u: 'mmHg', better: -1 },
  // (what the wedge shows while a venovenous collateral drains it: the engine's wedgeLeak; words only, never a tile)
  whvpLeak: { t: 'WHVP', s: 'Wedge not isolated', u: 'mmHg' }, hvpgLeak: { t: 'HVPG', s: 'Wedge not isolated', u: 'mmHg' },
  fhvp: { t: 'FHVP', s: 'Free hepatic vein', u: 'mmHg', better: -1 },
  saag: { t: 'SAAG', s: 'Serum − ascitic fluid albumin', u: 'g/dL' },
  tp: { t: 'Ascitic fluid protein', n: 'Protein', s: 'Total protein', u: 'g/dL' },
  asc: { t: 'Ascites', s: 'Volume', u: 'L', x: 0.001, better: -1, long: 'Free intraperitoneal fluid. The word is the size of the volume only: the clinical grade (1 on ultrasound only, 2 moderate symmetric distension, 3 marked distension) comes from the examination, not from the volume.' },
  varix: { t: 'Esophageal varix', n: 'Esophageal varix', s: 'Diameter', u: 'mm', better: -1 },
  gv: { t: 'Gastric varix', n: 'Fundal varix', s: 'Fundal, diameter', u: 'mm', better: -1 },
  spleen: { t: 'Spleen', s: 'Length', u: 'cm', better: -1, long: 'Spleen length. Splenomegaly >13 cm; splenic sequestration lowers the platelet count.' },
  plt: { t: 'Platelets', s: 'Thousands per µL', u: 'K', d: 0, better: 1 },
  pvFlow: { t: 'Portal vein flow', n: 'Portal flow', s: 'Mean', u: 'L/min', long: `Portal blood flow toward the liver, averaged over a few breaths (negative = hepatofugal). With the main portal vein thrombosed it is the flow the cavernoma carries around the clot. Normal ≥0.9 L/min at ${factText('velocity.ge-16-cms')} (Doppler).` },
  pvVel: { t: 'Portal vein velocity', n: 'PV velocity', s: 'Doppler, main portal vein', u: 'cm/s', d: 0, better: 1 },
  liver: { t: 'Liver blood flow, % of healthy', n: 'Liver flow', s: 'Portal + arterial, % of healthy', u: '%', d: 0, better: 1, long: 'Total liver blood flow (portal vein plus hepatic artery), % of the model\u2019s healthy baseline. A model quantity, not liver function.' },
  shunt: { t: 'Blood shunted', n: 'Shunted flow', s: '% of the blood bypassing the liver', u: '%', x: 100, d: 0, better: -1, long: 'Fraction of splanchnic (mesenteric and splenic) venous blood that bypasses the liver through portosystemic collaterals and shunts.' },
  map: { t: 'Blood pressure', n: 'BP', s: 'Systolic/diastolic (mean)', u: 'mmHg', d: 0, bp: true, mean: 'Mean arterial pressure', meanN: 'MAP' },
  // (The systolic alone, for a criteria row or a table column that reads it against Baveno VIII 4.6's 90 mmHg; a slide shows the pressure as map.)
  sbp: { t: 'Systolic pressure', n: 'Systolic', s: 'Arm cuff', u: 'mmHg', d: 0, better: 1 },
  // (The key `rpp` is the quantity's first name; saved decks and shared links write it. It is the abdominal perfusion pressure, MAP − IAP, and no rating, direction or cut-off goes with it: kidney-cuts.js.)
  rpp: { t: 'Abdominal perfusion pressure', n: 'APP', s: 'MAP − IAP', u: 'mmHg', d: 0, long: 'Abdominal perfusion pressure: APP = MAP − IAP (mean arterial pressure minus intra-abdominal pressure), the definition used for the abdominal compartment syndrome. It is not renal perfusion or kidney function: the model has no GFR, creatinine or renal blood flow. No guideline gives it a normal range, so the tile has none.' },
  hr: { t: 'Heart rate', n: 'HR', s: 'Beats per minute', u: '/min', d: 0 },
  lsm: { t: 'Liver stiffness', n: 'LSM', s: 'FibroScan', u: 'kPa', better: -1 },
  ssm: { t: 'Spleen stiffness', n: 'SSM', s: 'FibroScan, 100 Hz probe', u: 'kPa', better: -1 },
  clot: { t: 'Portal vein thrombus', n: 'Thrombus', s: 'Lumen occluded', u: '%', x: 100, d: 0, better: -1 },
  ra: { t: 'Right atrial pressure', n: 'RA', s: 'Pressure', u: 'mmHg', better: -1 },
  salb: { t: 'Serum albumin', n: 'Serum albumin', s: 'Serum', u: 'g/dL', better: 1 },
  ivc: { t: 'IVC pressure', n: 'IVC', s: 'Pressure', u: 'mmHg', better: -1 },
  hb: { t: 'Hemoglobin', n: 'Hb', s: 'Blood', u: 'g/dL', better: 1 },
  hbTo: { t: 'Hemoglobin to come', n: 'Hb after equilibration', s: 'After plasma re-equilibration', u: 'g/dL', better: 1 },
  co: { t: 'Cardiac output', n: 'Cardiac output', s: 'Heart', u: 'L/min' },
  bv: { t: 'Blood volume', n: 'Volume', s: 'Whole blood', u: 'L', x: 0.001 },
  // The kidney's day (fingerprint una, renin, renalPerf, rbf: metrics.kidney, kidney.js kidneyRead), the numbers Tests > Kidney prints.
  una: {
    t: 'Urine sodium', n: 'Urine Na', s: 'Per day', u: 'mmol/day', d: 0, better: 1,
    long: `Sodium the kidney passes in a day, its own plus the diuretic's. The patient is in balance at ${UNA_TARGET} mmol/day (the diet less what leaves as sweat and stool); `
      + 'under it the kidney is retaining sodium, and what is retained goes to the ascites as isotonic fluid (140 mmol a litre).',
  },
  renin: {
    t: 'Renin', n: 'Renin', s: 'Times the healthy patient\u2019s', u: '× normal', d: 1, better: -1,
    long: 'Plasma renin activity as a multiple of the healthy patient\u2019s. The model raises it with the retaining drive (the kidney\u2019s compressed veins and low perfusion, '
      + 'the hepatorenal term), and a beta-blocker lowers it. A model quantity read against the healthy patient, not a laboratory value.',
  },
  renalPerf: {
    t: 'Renal perfusion pressure', n: 'Renal perfusion', s: 'Renal artery − renal vein', u: 'mmHg', d: 0, better: 1,
    long: 'The pressure that drives blood through the kidney: the mean pressure in the renal artery less the pressure in the renal vein. It is not the abdominal perfusion pressure '
      + '(MAP − IAP, the APP tile). No guideline gives it a normal range, so the tile has none.',
  },
  rbf: {
    t: 'Renal blood flow', n: 'Renal flow', s: 'Both kidneys', u: 'L/min', d: 1, better: 1,   // one decimal: the flow is a model quantity that runs the wrong way in tense ascites (F-9, 20 Dec)
    long: 'Blood through both renal arteries. The model narrows the renal arterioles as its retaining drive rises, so the flow falls while the pressure holds. '
      + 'No guideline gives it a normal range, so the tile has none.',
  },
  he: { t: 'HE risk (model)', n: 'HE risk (model)', s: 'Model index, 0 to 1, from shunt fraction and hepatic blood flow; high ≥0.45', u: '', d: 2, better: -1 },
});
// The stents' own readings (the stent cards, src/ui/tool-stent.js; the fingerprint's tips… and dips… keys, engine stentState). Numbers, with one exception:
// the peak velocity is read against the Doppler card's own range for a stent (90 to 190 cm/s, doppler.js PROBES), the tile and the card the same flag. The
// pressure across the stent runs from its portal end to the cava: it is not the PPG (portal vein minus IVC) and never an HVPG, and its name says "Across".
export const STENT_RANGE = [90, 190];
// The range for the stent's own diameter: the reference array itself for 8 to 10 mm (or a fingerprint with no diameter), else a kept list for each stent, written in place.
// (Provisional beyond 8 to 10 mm: stent-geom.js stentBand. A bar's cut-off ticks and a curve's cut-offs are drawn at the reference range; the tile's word and band colours follow its diameter.)
const STENT_CUTS = /** @type {Record<string, number[]>} */ ({ tips: [0, 0], dips: [0, 0] });
export const stentCuts = (/** @type {string} */ k, /** @type {Facts | null | undefined} */ f) => stentBand(/** @type {number | undefined} */ (f?.[`${k}D`]), STENT_RANGE, STENT_CUTS[k]);
const T_info_Within = tup('info', 'In model range'), T_info_Below = tup('info', 'Below model range'), T_info_Above = tup('info', 'Above model range');
/** The stent peak velocity's rating: the reference range's own words for 8 to 10 mm; for a scaled (provisional) band, where it sits against the model band, in the neutral tone. */
const T_info_Reduction = tup('info', 'Planned-narrowing jet'), KINDS = [null, null, null], GATES = [0, 0, 0];   // alloc-rare: made once (read at once)
/** Whether the fastest reading is the deliberate reduction's jet (stent-geom.js reductionJet: every gate over the range sits on the reduction), from the fingerprint's gates. */
export function reductionJetOf(/** @type {string} */ k, /** @type {Facts | null | undefined} */ f, /** @type {number} */ hi) {
  if (!(/** @type {number} */ (f?.[`${k}Red`]) > 0.004)) return false;
  GATES[0] = /** @type {number} */ (/** @type {Facts} */ (f)[`${k}G0`]); GATES[1] = /** @type {number} */ (/** @type {Facts} */ (f)[`${k}G1`]);
  GATES[2] = /** @type {number} */ (/** @type {Facts} */ (f)[`${k}G2`]);
  return reductionJet(GATES, gateKindsOf(/** @type {number} */ (/** @type {Facts} */ (f)[`${k}Stn`]), /** @type {number} */ (/** @type {Facts} */ (f)[`${k}Red`]),
    /** @type {string | undefined} */ (/** @type {Facts} */ (f)[`${k}StnSite`]), /** @type {import('../../../engine/stent-typed.js').GateKind[]} */ (/** @type {unknown} */ (KINDS))), hi);
}
export function stentVelRate(/** @type {number} */ v, /** @type {string} */ k, /** @type {Facts | null | undefined} */ f) {
  const r = stentCuts(k, f);
  if (v > r[1] && reductionJetOf(k, f, r[1])) return T_info_Reduction;   // (a deliberate reduction's jet reads as intended, in the neutral tone, on any band)
  if (r === STENT_RANGE) return v < r[0] ? T_mid_Low : v > r[1] ? T_mid_High : T_ok_Normal;
  return v < r[0] ? T_info_Below : v > r[1] ? T_info_Above : T_info_Within;
}
const stentTiles = (/** @type {string} */ k, /** @type {string} */ name) => ({
  [`${k}Flow`]: { t: `${name} flow`, n: 'Stent flow', s: 'Blood the stent carries', u: 'L/min', long: `Blood carried by the ${name}: the stent's own flow, one number whatever the diameter along it. No guideline gives a cut-off.` },
  [`${k}Dp`]: { t: 'Pressure across the stent', n: 'Across stent', s: 'Portal end − cava', u: 'mmHg', long: `Pressure at the ${name}'s portal end minus the cava, through the stent and the hepatic vein it empties into. Not the PPG, which is the portal vein minus the IVC and also counts the veins around the stent.` },
  [`${k}Bench`]: { t: 'Tube alone', n: 'Tube alone', s: 'Same shunt, fixed 7 mmHg end to end', u: 'L/min', long: `The flow the ${name} would carry when tested on a bench: the whole shunt (the stent's lumen, its ends and its tract into the veins), with a fixed 7 mmHg from its portal end to its hepatic end and no circulation behind it. The dashed line of the stent's curves, against the flow it carries in the patient.` },
  [`${k}Vel`]: { t: 'Stent peak velocity', n: 'Stent peak', s: 'Highest of the three Doppler points', u: 'cm/s', d: 0, long: `The highest peak velocity the Doppler reads at the ${name}'s three points (portal end, mid stent, hepatic vein end), as the Doppler card prints them. The card flags a point under ${STENT_RANGE[0]} or over ${STENT_RANGE[1]} cm/s, the range reported for patent ${factText('tips.stent.range')} stents. For a narrower or wider stent the app scales that range with the stent's diameter and calls it a model band (provisional: no study or guideline gives one), not a normal range.` },
  [`${k}Lumen`]: { t: 'Narrowest lumen', n: 'Lumen', s: 'At the tightest point', u: 'mm', long: `The ${name}'s lumen where it is tightest: its diameter minus the narrowing or clot.` },
  [`${k}LocalPct`]: { t: 'Local losses', n: 'Local', s: 'Share of the drop that is local', u: '%', d: 0, long: `The share of the pressure across the ${name} lost where blood enters and leaves it and where the jet leaves a narrowing, against friction along its length and tract.` },
});
Object.assign(TILE, stentTiles('tips', 'TIPS'), stentTiles('dips', 'DIPS'));
// (the two readings the charts and the abdomen tab name that the table had no tile for; added 3 Dec 2026 so the one table is the only table)
Object.assign(TILE, {
  iap: { t: 'Intra-abdominal pressure', n: 'IAP', s: 'Abdominal pressure', u: 'mmHg', d: 0 },
  aalb: { t: 'Ascitic albumin', n: 'Ascitic albumin', s: 'Ascitic fluid', u: 'g/dL', better: 1 },
});
// Tiles worked out by the presenter rather than read from the live fingerprint: the HVPG response (slide field hvpgResp), the fall
// from a named slide's HVPG.
export const DERIVED_TILE = /** @type {Record<string, Tile>} */ ({ scope: { t: 'Endoscopic view', s: '', u: '' }, hvpgFall: { t: 'HVPG fall', s: 'From the slide named', u: '%', d: 0, better: 1 } });
export const tileOf = (/** @type {string} */ k) => TILE[k] ?? DERIVED_TILE[k];
/** The name of a reading that is shown as ONE number (a graph's line, an axis, a bar, a list of sub-readings): the blood pressure tile is called
 *  "Blood pressure" because it prints systolic/diastolic (mean), but its single number is the mean, so there it is "Mean arterial pressure" ("MAP", short). */
export const numName = (/** @type {string} */ k, short = false) => { const T = tileOf(k); return T?.bp ? (short ? T.meanN : T.mean) : T?.t; };
// After TIPS the gradient across the stent is read against the post-TIPS target, under 12 mmHg (pressure-cuts.js PSG_TARGET; ruling Q11, 3 Dec 2026: 12 is that target and
// never a PPG cut-off before a stent). `short` drops the word "target" for a narrow tile.
export const tipsGoal = (/** @type {number} */ v, short = false) =>
  (psgRate(v) === 'ok' ? ['ok', `Below ${PSG_TARGET} mmHg${short ? '' : ' target'}`] : ['hi', `Above ${PSG_TARGET} mmHg${short ? '' : ' target'}`]);
export const rateOf = (/** @type {string} */ k, /** @type {Facts | null | undefined} */ f) => (RATE[k] && f && f[k] != null ? RATE[k](/** @type {number} */ (f[k]), f) : NO_RATE);
// A value as its tile prints it (the tile's scale and decimals), back in the model's units: a tile's word judges the number it
// shows, so "5.0 L" is Large and "2.5 mm" Small, never the unrounded 4.98 L or 2.49 mm behind them.
// (Each tile's last answer is kept with the number it was made from: a frame that asks again for the same reading makes nothing.)
const shownIn = new Map(), shownOut = new Map();
export const tileShown = /** @type {<T extends number | null | undefined>(k: string, v: T) => T} */ ((k, v) => {
  if (v == null || !Number.isFinite(v)) return v;
  if (shownIn.get(k) === v) return /** @type {typeof v} */ (shownOut.get(k));
  const x = tileOf(k)?.x ?? 1;
  const out = +(+(v * x).toFixed(tileOf(k)?.d ?? 1) / x).toPrecision(12) || 0;   // alloc-rare: only when the tile's reading changes (−0 reads as 0: no flow has no direction)
  shownIn.set(k, v); shownOut.set(k, out);
  return /** @type {typeof v} */ (out);
});
export const rateShown = (/** @type {string} */ k, /** @type {Facts | null | undefined} */ f) =>
  (f && f[k] != null ? rateOf(k, { ...f, [k]: tileShown(k, /** @type {number} */ (f[k])) }) : rateOf(k, f));
// Each tile's scale bar, in the units the tile shows: [from, to, the cut-offs between its coloured bands]. The bands take their
// colour from the tile's own rating, so the bar and the status word always agree. (Every tile has its bands: a tile is left bare only where no normal exists.)
export const SCALE = /** @type {Record<string, Scale>} */ ({
  hvpg: [0, 25, [HVPG_CUTS.amber, HVPG_CUTS.red]], eus: [0, 25, [HVPG_CUTS.amber, HVPG_CUTS.red]], ppg: [0, 25, [PPG_CUTS.amber, PPG_CUTS.red]], pv: [0, 30, [10, 15]], sin: [0, 20, [9, 12]], whvp: [0, 30, [10, 15]], fhvp: [0, 20, [8]],
  saag: [0, 3, [SAAG_PORTAL]], tp: [0, 5, [TP_SBP, TP_HIGH]], asc: [0, 8, [0.15, 1.5, 5]],
  varix: [0, 10, [2.5, 5]], gv: [0, 10, [2.5, 5]], spleen: [8, 22, [13, 16]], plt: [0, 300, [100, 150]],
  pvFlow: [-0.6, 2, [0]], pvVel: [0, 50, [FLOW_CUTS.stasis, PV_SLOW]], liver: [0, 125, [FLOW_CUTS.liverSevere, FLOW_CUTS.liverLow]], shunt: [0, 100, [Math.round(FLOW_CUTS.shuntModerate * 100), Math.round(FLOW_CUTS.shuntLarge * 100)]], map: [40, 120, [KIDNEY_CUTS.mapBeta]], sbp: [60, 160, [KIDNEY_CUTS.sbpBeta]], rpp: [30, 100, []],
  tipsFlow: [0, 3, []], dipsFlow: [0, 3, []], tipsBench: [0, 3, []], dipsBench: [0, 3, []], tipsDp: [0, 16, []], dipsDp: [0, 16, []], tipsVel: [0, 400, STENT_RANGE], dipsVel: [0, 400, STENT_RANGE], tipsLumen: [0, 12, []], dipsLumen: [0, 12, []], tipsLocalPct: [0, 100, []], dipsLocalPct: [0, 100, []],
  lsm: [0, 35, [LSM_CUTS.unlikely, LSM_CUTS.likely, LSM_CUTS.ruleIn]], ssm: [0, 100, [SSM_CUTS.resolved, SSM_CUTS.spareScope, SSM_CUTS.ruleIn]], clot: [0, 100, [5, 50]], ra: [0, 20, [8]], ivc: [0, 20, [8]], salb: [1.5, 5.5, [3.5]], hb: [4, 18, [TRANSFUSE.lo, 12]], hbTo: [4, 18, [TRANSFUSE.lo, 12]], hr: [30, 200, [60, 100]],
  // (Volume and output were a plain bar until 22 Oct. The model's patients run from 3.0 to 8.4 L/min, which the output's scale holds. The volume's
  // 4.5 and 5.5 are three characters wide and the tile's bar is 88 px on a phone with three tiles in a row, so its scale is kept tight: just
  // over a third of the bar between them, and the first well clear of the bar's start, or the two numbers would crowd each other out (the bars
  // drop them within 8 px). A pregnancy's 7.1 L rests against the end, as a platelet count of 380 does.)
  bv: [4.1, 7, [4.5, 5.5]], co: [2, 11, [4, 8]],
  he: [0, 1, [0.35, 0.45]],
  // The kidney's day. Urine sodium: the balance line less the Kidney card's 3 mmol, so the bar's one tick is where the word turns. Renin: the healthy reading's tenth
  // either side; the model's untreated tense ascites reads about 6 and a Budd–Chiari liver 23, past the bar's end. The perfusion pressure and blood flow are plain tracks (no cut-off).
  una: [0, 120, [UNA_TARGET - UNA_TOL]], renin: [0, 12, [RENIN_LO, RENIN_HI]], renalPerf: [30, 110, []], rbf: [0, 2, []],
  // (the abdominal pressure of tense ascites and the ascitic albumin: plain tracks, as the abdominal perfusion pressure; no cut-off is given to either here, the SAAG and the APP are the rated readings. 30 Nov 2026: cited numbers on tiles)
  iap: [0, 30, []], aalb: [0, 4, []],
  hvpgFall: [0, 40, [10]],
});
// A bar's bands: each from a to b (shown units), and m, its middle in the model's units (what the rating reads).
export const bandsOf = (/** @type {string} */ k) => {
  const s = SCALE[k]; if (!s) return null;
  if (!s[2].length) return [];   // (no cut-offs: a plain track)
  const x = TILE[k]?.x ?? 1, e = [s[0], ...s[2], s[1]];
  return e.slice(0, -1).map((a, i) => ({ a, b: e[i + 1], m: (a + e[i + 1]) / 2 / x }));
};
// The figure's "Portal blood" callout: whole-percent shares to the shunts and the liver that always add to 100, and the
// shunt's rating, the same as its data card tile's (ok, mid: amber, hi: red).
// (One kept answer, written in place and read by its caller as it is returned.)
const SPLIT = { shunt: 0, liver: 100, rate: 'ok' };
export const portalSplit = (/** @type {number | null | undefined} */ sh) =>
  { const v = Math.min(1, Math.max(0, +(/** @type {number} */ (sh)) || 0)), s = Math.round(v * 100);
  SPLIT.shunt = s; SPLIT.liver = 100 - s; SPLIT.rate = /** @type {string} */ (RATE.shunt(v)[0]); return SPLIT; };

// The table's columns: the raw pressures shade above normal, the rest by their tile's rating.
// Headers match the pressure chart's axis (PV, WHVP, FHVP, IVC, RA). res: liver resistance as the circuit reads it (liver-res.ts). (PPG ÷ portal flow would also count the collaterals,
// whose resistance rises as propranolol lowers the pressure, and read as if the drug raised the liver's.)
export const COLS = { pv: 'PV', whvp: 'WHVP', fhvp: 'FHVP', ivc: 'IVC', ra: 'RA', hvpg: 'HVPG', eus: 'EUS-PPG', ppg: 'PPG', sin: 'Sinusoids', varix: 'Esophageal varix', gv: 'Fundal varix', asc: 'Ascites', una: 'Urine sodium', liver: 'Liver flow', shunt: 'Shunted flow', saag: 'SAAG', tp: 'Protein', plt: 'Platelets', lsm: 'LSM', ssm: 'SSM', spleen: 'Spleen', map: 'BP', sbp: 'Systolic', rpp: 'APP', iap: 'IAP', hr: 'HR', hb: 'Hb', hbTo: 'Equilibrated Hb', co: 'Cardiac output', bv: 'Volume', he: 'HE risk (model)', pvFlow: 'Flow (Q)', pvVel: 'PV velocity', res: 'Liver R', tipsFlow: 'TIPS flow', dipsFlow: 'DIPS flow', tipsDp: 'Across stent', dipsDp: 'Across stent', tipsVel: 'Stent peak', dipsVel: 'Stent peak', tipsLumen: 'Lumen', dipsLumen: 'Lumen', tipsLocalPct: 'Local', dipsLocalPct: 'Local' };
// Each column's cut-offs (the same as the readouts' status colors), shown on its heading (hover, or a tap under the table) so the legend can stay short.
export const CUT = { pv: '↑ >10, ↑↑ ≥15 mmHg (the model\'s bands)', whvp: '↑ >10, ↑↑ ≥15 mmHg (the model\'s bands)', fhvp: '↑ >8, ↑↑ >16 mmHg', ivc: '↑ >8, ↑↑ >16 mmHg', ra: '↑ >8, ↑↑ >16 mmHg',
  hvpg: '↑ >5, ↑↑ ≥10 mmHg', eus: '↑ >5, ↑↑ ≥10 mmHg (the HVPG\'s lines as a model reference, not validated for the EUS-PPG)', ppg: `↑ >${PPG_CUTS.amber}, ↑↑ ≥${PPG_CUTS.red} mmHg; after a TIPS, the post-TIPS target <${PSG_TARGET} mmHg`, sin: '↑ ≥9, ↑↑ ≥12 mmHg', varix: '↑ 2.5 to 5 mm, ↑↑ ≥5 mm', gv: '↑ 2.5 to 5 mm, ↑↑ ≥5 mm (fundal varix)',
  plt: '↓ <150, ↓↓ <100K', lsm: '↑ 10 to 25, ↑↑ ≥25 kPa (rules in CSPH; in MASLD only with BMI <30)', ssm: `↑ ${SSM_CUTS.spareScope} to ${SSM_CUTS.ruleIn}, ↑↑ >${SSM_CUTS.ruleIn} kPa`, spleen: '↑ >13, ↑↑ >16 cm', liver: '↓ ≤75%, ↓↓ ≤55%', shunt: `↑ ${factText('share.ge-10-pct')}, ↑↑ ${factText('share.ge-30-pct')}`, map: `↓↓ systolic <${KIDNEY_CUTS.sbpBeta} or mean <${KIDNEY_CUTS.mapBeta} mmHg`, sbp: `↓↓ <${KIDNEY_CUTS.sbpBeta} mmHg`, hr: '↑↑ >100 beats/min (slow, <60, is not flagged)', hb: '↓ <12, ↓↓ <7 g/dL', hbTo: '↓ <12, ↓↓ <7 g/dL, after plasma re-equilibration', co: '↓↓ <4 L/min (high, >8, is not flagged)', bv: '↓↓ <4.5 L (high, >5.5, is not flagged)', he: '↑ 0.2 to 0.45, ↑↑ ≥0.45 (the model\'s index, not a clinical score)',
  una: '↓ the kidney retains sodium',
  asc: '↑ grade 1, ↑↑ grade 2 or 3', saag: `↑ ≥${SAAG_PORTAL} g/dL: portal hypertension; ↓ <${SAAG_PORTAL}`, tp: `↑ ≥${TP_HIGH} g/dL, ↓ <${TP_HIGH} (ascitic fluid protein)`, pvFlow: '↓ <0.9 L/min, ↓↓ stasis or reversed; ↑ >1.3 L/min (fasting normal)', pvVel: `↓ ${factText('velocity.lt-16-cms')} (slow), ↓↓ stasis or reversed (main portal vein, Doppler)` };
/** A cut-off as the words write it: a comparison is always a symbol (> < ≥ ≤), never "more than" or "150,000+" (Mohammad, 26 Oct); "{>=10 mmHg}" reads "≥10 mmHg". */
export const cutText = (/** @type {string | number} */ c) => String(c).replace(/^>=\s*/, '≥').replace(/^<=\s*/, '≤').replace(/^([<>≥≤])\s+/, '$1');
// Raw pressures, in whole mmHg: ↑ over the first, ↑↑ over the second. PV and WHVP follow the portal pressure readout (normal 10 or less, high from 15).
export const RAW = /** @type {Record<string, number[]>} */ ({ pv: [PV_CUTS.amber, PV_CUTS.red - 1], whvp: [PV_CUTS.amber, PV_CUTS.red - 1], fhvp: [8, 16], ivc: [8, 16], ra: [8, 16] });
// (14 Dec 2026, his pick "Plain ink for BP and HR": a pressure or a rate moving is neither better nor worse, so its arrow is direction only)
const NEUTRAL_CHANGE = new Set(['pvFlow', 'rpp', 'map', 'sbp', 'hr', ...['tips', 'dips'].flatMap((k) => ['Flow', 'Dp', 'Vel', 'Lumen', 'LocalPct'].map((x) => k + x))]);   // (a stent's readings change with the stent: neither better nor worse)
export const UP_GOOD = new Set(['liver', 'plt', 'map', 'sbp', 'salb', 'hb', 'hbTo', 'pvVel', 'una', 'renalPerf', 'rbf']);   // (higher is better: a low one rates amber or red, an arrow down)
export const PRESS = new Set(['pv', 'whvp', 'fhvp', 'ivc', 'ra', 'hvpg', 'eus', 'ppg', 'sin', 'map', 'sbp', 'rpp', 'iap']);
// The pressures print in whole mmHg in a table, but the three gradients print, and are rated, at one decimal, as their tiles print and rate
// them: a whole number put an HVPG of 9.6 in the table as a red '10' beside an amber 9.6 tile (full app review PC-7, 15 Nov 2026).
export const GRADIENTS = new Set(['hvpg', 'eus', 'ppg']);
export const pressDp = (/** @type {string} */ k) => (GRADIENTS.has(k) ? 1 : 0);
// (the resistance column reads the network the row kept, through the circuit's own selector, liver-res.ts: null when it cannot be read; a row with no network keeps the engine's rih)
const resOf = (/** @type {Facts} */ f) => (f.at?.P && f.at?.Q ? liverResistanceAt(f.at) : f.rih ?? null);
// (typed number for the callers; a reading the row lacks reads undefined or null here)
export const fpv = (/** @type {string} */ k, /** @type {Facts} */ f) => /** @type {number} */ (k === 'ivc' ? f.ivc ?? f.ra : k === 'res' ? resOf(f) : f[k]);
// A cell's direction: against the normal range ('abs': ↑ above, ↑↑ well above or past the red cut-off, ↓ below, a dash within),
// or against a reference patient's value ('rel': the treatments table's baseline, or the row a row names).
// Both read the value as the table prints it, so two cells showing the same number always carry the same arrow.
export function dirAbs(/** @type {string} */ k, /** @type {Facts} */ f) {
  const v = atShown(k, fpv(k, f));
  if (RAW[k]) return v > RAW[k][1] ? 2 : v > RAW[k][0] ? 1 : 0;
  // Portal flow: reduced under 0.9 L/min; stasis (under FLOW_CUTS.stasis) or reversed is past the red line; above the fasting range after a meal or a TIPS.
  if (k === 'pvFlow') return v < -0.02 || (f.pvVel != null && Math.abs(f.pvVel) < FLOW_CUTS.stasis && v < 0.9) ? -2 : v < 0.9 ? -1 : v > 1.3 ? 1 : 0;   // (stasis in the trunk is not stasis of the portal flow when a cavernoma carries it)
  if (k === 'asc') return v < NO_ASC ? 0 : rateOf(k, f)[0] === 'hi' ? 2 : 1;
  // Output and volume: only a low one is flagged (↓↓); a high one is information, as its tile's gray reads it, like a slow heart rate.
  if (k === 'co' || k === 'bv') return rateOf(k, { ...f, [k]: tileShown(k, fpv(k, f)) })[0] === 'hi' ? -2 : 0;
  const r = rateOf(k, { ...f, [k]: v })[0], sign = UP_GOOD.has(k) ? -1 : 1;
  return r === 'hi' ? 2 * sign : r === 'mid' ? sign : 0;
}
// Against the baseline every real change shows (octreotide's half-millimetre, banding's slight rise), so the steps are small.
// (The right-sided pressures, RA and the IVC, take 2 mmHg: a catheter reads them to within that, and a clot in cirrhosis, which fills the plasma
// a little as the ascites forms, moved the right atrium 3.7 to 4.8 and put an arrow on a row that has no cardiac lesion, play-test B16, 16 Nov 2026.)
export const STEP_REL = /** @type {Record<string, number>} */ ({
  pv: .5, whvp: .5, fhvp: .5, ivc: 2, ra: 2, hvpg: .5, eus: .5, ppg: .5, sin: .5, varix: .3, gv: .3, asc: NO_ASC,
  liver: 2, shunt: .05, pvFlow: .15, pvVel: 2, res: 1.5, map: 2, rpp: 2, hr: 2, co: .3, bv: 100, he: .05, hb: 1, hbTo: 1, tipsFlow: .1,
  dipsFlow: .1, tipsDp: .5, dipsDp: .5, tipsVel: 5, dipsVel: 5, tipsLumen: .3, dipsLumen: .3, tipsLocalPct: 3, dipsLocalPct: 3 });   // (hemoglobin: about one unit's worth)
export function dirRel(/** @type {string} */ k, /** @type {Facts} */ f, /** @type {Facts} */ ref) {
  const a = atShown(k, fpv(k, f)), b = atShown(k, fpv(k, ref));
  if (a == null || b == null) return 0;
  const d = a - b, r = Math.abs(d) / Math.max(Math.abs(b), 1e-6);
  // (Ascites is graded, not scaled by its own ratio: from none to a few hundred mL, grade 1 and ultrasound only, is one arrow; two arrows are for the
  // moderate and the tense belly, 1.5 L and over. 16 Nov 2026: 238 mL against none read as two, over a case "with no ascites".)
  if (k === 'asc') return Math.abs(d) < STEP_REL.asc ? 0 : (d > 0 ? 1 : -1) * (Math.max(a, b) >= ASC_G2 ? 2 : 1);
  return Math.abs(d) < (STEP_REL[k] ?? 1) ? 0 : (d > 0 ? 1 : -1) * (r >= 0.4 ? 2 : 1);
}
export const DP = /** @type {Record<string, number>} */ ({
  varix: 1, gv: 1, asc: 1, lsm: 1, ssm: 1, spleen: 1, pvFlow: 1, res: 1, liver: 0, shunt: 2, plt: 0, map: 0, rpp: 0, iap: 1, hr: 0, he: 2,
    pvVel: 0, tipsVel: 0, dipsVel: 0, tipsLocalPct: 0, dipsLocalPct: 0 });
export const atShown = /** @type {<T extends number | null | undefined>(k: string, v: T) => T} */ (
  (k, v) => { if (v == null) return v;
  if (k === 'asc') return /** @type {typeof v} */ (Math.round(v / 100) * 100);
  const d = PRESS.has(k) ? pressDp(k) : DP[k] ?? 1, m = 10 ** d; return /** @type {typeof v} */ (Math.round(v * m) / m); });

// In the comparison table a change is coloured by what it means for the patient: green better, red worse.
// Lower is better everywhere except blood flow to the liver, platelets, albumin and hemoglobin; portal flow, blood pressure and heart rate are neither (NEUTRAL_CHANGE).
// (A portal flow above the fasting range is the gut being fed, not a disease: it keeps neutral ink.)
export const rateAbs = (/** @type {string} */ k, /** @type {number} */ d) => (k === 'pvFlow' && d > 0 ? null : ({ 1: 'mid', 2: 'hi' })[Math.abs(d)] ?? null);
// (Neither is a better or worse change: portal flow above the fasting range is the gut being fed, and the abdominal perfusion pressure has no direction a guideline calls good.)
/** True for a column whose arrow is neither better nor worse (a flow, the pressure product, a stent's readings): it keeps neutral ink, effOf gives it no colour. */
export const neutralChange = (/** @type {string} */ k) => NEUTRAL_CHANGE.has(k);
export const effOf = (/** @type {string} */ k, /** @type {number} */ d) => (d === 0 || NEUTRAL_CHANGE.has(k) ? null : (UP_GOOD.has(k) ? d > 0 : d < 0) ? 'good' : 'bad');

// A what-if (a compare button or slider) follows the live model until the readings it shows have held still for
// LIVE_STEADY ms, never less than LIVE_MIN ms and at most LIVE_MAX: the slow parts of the model (the arterial buffer,
// the baroreflex) take tens of seconds, and a fixed 7 s left the tiles frozen mid-ease (two inflows, "Buffer off").
export const LIVE_MIN = 7000, LIVE_STEADY = 2000, LIVE_MAX = 60000;
// The readings as a what-if's card prints them (its tiles, and the ladder's stations), so a drift too small to show counts as still.
/** The heading a summary row shows over its name (a site's "Intrahepatic · " is left off: its colour says it). */
export const headOf = (/** @type {{ kicker?: string }} */ r) => (r.kicker || '').replace('Intrahepatic · ', '');
/** A row's heading is a repeat when the row above shows the same words in the same site's colour: the table draws it once, over the first (presenter.js summaryTable). */
export const sameHead = (/** @type {{ kicker?: string, site?: string } | null | undefined} */ a, /** @type {{ kicker?: string, site?: string } | null | undefined} */ b) =>
  !!a && !!b && !!headOf(a) && headOf(a) === headOf(b) && (a.site || '') === (b.site || '');
/** The decimals a scale bar's cut-off number prints: the ones the cut-off has (0.15 L, 0.45, 2.5), so it never reads "0.1" or "0.5" beside a tile that says 0.12 or 0.47. */
export const cutDp = (/** @type {number} */ c) => (Math.abs((c * 10) % 1) > 1e-9 ? 2 : Math.abs(c % 1) > 1e-9 ? 1 : 0);
