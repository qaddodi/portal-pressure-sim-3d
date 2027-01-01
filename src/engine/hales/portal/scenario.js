// Scenario parameters, presets and drug effects (blueprint §8.4, §10.1, §10.2).

import { deepFreeze } from '../core/physiology.js';
import { EDGES } from './topology.js';
import { GEOM_RANGE, geomFix, kindOf } from './stent-geom.js';

export function defaultParams() {
  return {   // alloc-rare: builds the parameter record the engine is handed (callers edit their copy); asked when a parameter changes, in the simulation worker, never by a drawn frame
    cirrhosis: 0,                 // macro 0..1 (§8.4)
    liverSize: 1,                 // the liver's size as a share of a whole (standard) liver, 0.2 to 1: a hemiliver graft or a remnant (graft.js). 1 is every patient the model had before
    psvd: 0,                      // porto-sinusoidal vascular disorder 0..1: the portal venules' narrowing and the smaller perisinusoidal step after it (PSVD, psvdZones), no cirrhosis
    nrh: 0,                       // nodular regenerative hyperplasia 0..1: how far the parenchyma has turned to nodules with no septa. A histology the views draw: it moves no pressure and no stiffness (the model has no source for either)
    fibrosis: {                   // user fibrosis brush multipliers (≥ 1)   // alloc-rare: builds the parameter record the engine is handed (callers edit their copy); asked when a parameter changes, in the simulation worker, never by a drawn frame
      R: { pre: 1, sin: 1, post: 1 },   // alloc-rare: builds the parameter record the engine is handed (callers edit their copy); asked when a parameter changes, in the simulation worker, never by a drawn frame
      L: { pre: 1, sin: 1, post: 1 },   // alloc-rare: builds the parameter record the engine is handed (callers edit their copy); asked when a parameter changes, in the simulation worker, never by a drawn frame
    },
    stenosis: {},                 // edgeId → 0..1 lumen narrowing   // alloc-rare: builds the parameter record the engine is handed (callers edit their copy); asked when a parameter changes, in the simulation worker, never by a drawn frame
    stentGeom: {},                // stent edgeId → { len, waist, trans, red }: its hydraulic length, its mid waist's length and tapered ends (cm), and the waist's diameter reduction red (0–0.8; 0: no waist) (stent-geom.js; defaults if unset)   // alloc-rare: builds the parameter record the engine is handed (callers edit their copy); asked when a parameter changes, in the simulation worker, never by a drawn frame
    stenosisSite: {},             // stent edgeId → 'proximal' | 'distal': the end a stent's stenosis sits at (distal if unset; a waist mid stent is stentGeom.red)   // alloc-rare: builds the parameter record the engine is handed (callers edit their copy); asked when a parameter changes, in the simulation worker, never by a drawn frame
    thrombus: {},                 // edgeId → 0..1 occlusion   // alloc-rare: builds the parameter record the engine is handed (callers edit their copy); asked when a parameter changes, in the simulation worker, never by a drawn frame
    splenicRx: 0,                 // 0 none · 1 partial splenic artery embolization · 2 splenectomy · 3 splenic artery ligation (the artery tied, the spleen left in on its collaterals: engine.js SPLENIC_TIE)
    splanchnicTone: 1,            // arteriolar resistance multiplier (<1 = vasodilated)
    meal: 0,                      // how far a meal has taken hold, 0..1 (0 fasting); see MEAL_TONE
    pvWidth: 12,                  // the main portal vein's own width, mm (the model's typical patient 12; healthy adults 9.6 to 11.5 on ultrasound, so a patient's report can set it): a calibre, not a clot, so it adds Poiseuille resistance and raises the Doppler velocity for the same flow (engine.js PV_WIDTH)
    plateletOutput: 1,            // the marrow's platelet output against what the spleen's pooling alone gives (1: the spleen alone; 4 gives 356 at a 15.4 cm spleen); see metrics.js
    anemia: 0,                    // a patient's own further anemia of chronic disease (share of the red cell mass the marrow keeps, taken off RED's): 0 none; 0.18 puts the decompensated preset at Hb 9.5 (a variceal bleeder who arrives anemic)
    systemicTone: 1,
    contractility: 1,
    tr: 0,                        // tricuspid regurgitation 0..1
    pericardial: 0,               // constriction 0..1
    albumin: 4.0,                 // g/dL: the disease's own (albuminOfDisease) until it is set by hand
    albuminSet: false,            // the albumin was set by hand (a slider, a preset, a slide's patch): it stays as set; otherwise it follows the cirrhosis (followAlbumin)
    gestation: 0,                 // pregnancy, weeks (0 = not pregnant); see PREGNANCY in engine.js
    habrStrength: 1,
    apShunt: 0,                   // extra arterioportal shunting 0..1
    respiration: true,
    respDepth: 1,
    pulsatile: true,
    spontaneous: { C5: false, C6: false },   // C5: gastrorenal shunt, an anatomical variant: absent by default (a preset or the user adds it); fundal varices need it   // alloc-rare: builds the parameter record the engine is handed (callers edit their copy); asked when a parameter changes, in the simulation worker, never by a drawn frame
    isolatedGV: false,            // isolated fundal varices (IGV1): the coronary vein never forms esophageal varices
    occludedBy: {},               // closed vessel id → how it was closed: 'brto' (balloon, then sclerosant), 'parto' (a vascular plug, then gelatin sponge) or 'carto' (coils, then sclerosant). A record only: the physics reads `occluded`, and an entry with no closed vessel under it goes (CLOSED_HOW)
    occluded: {},                 // collateral id → true (BRTO / plug)   // alloc-rare: builds the parameter record the engine is handed (callers edit their copy); asked when a parameter changes, in the simulation worker, never by a drawn frame
    tips: { on: false, d: 8 },   // alloc-rare: builds the parameter record the engine is handed (callers edit their copy); asked when a parameter changes, in the simulation worker, never by a drawn frame
    dips: { on: false, d: 8 },   // alloc-rare: builds the parameter record the engine is handed (callers edit their copy); asked when a parameter changes, in the simulation worker, never by a drawn frame
    portocaval: false,
    portocavalSide: false,        // the portocaval shunt made side-to-side: the portal trunk is kept, so the liver can drain back out through it (end-to-side divides it)
    customShunts: {},   // alloc-rare: builds the parameter record the engine is handed (callers edit their copy); asked when a parameter changes, in the simulation worker, never by a drawn frame
    dsrs: false,
    mesocaval: false,
    rex: false,                   // the Meso-Rex bypass: a vein graft from the superior mesenteric vein to the left portal vein (past a clotted trunk)
    balloonEso: false,            // the tamponade tube's esophageal balloon: the second step, filled only on a tube whose gastric balloon is up
    balloonGas: false,            // its gastric balloon, filled in the stomach and drawn up against the cardia: the first step
    anticoag: false,
    diuretics: false,             // spironolactone + furosemide: renal sodium/water loss offsets ascites
    fenestrae: 0,                 // how far the sinusoid lining's pores are opened past what the disease leaves (0: as the disease has it, 1: all open); see starling()
    drugs: { propranolol: false, carvedilol: false, terlipressin: false, octreotide: false },   // alloc-rare: builds the parameter record the engine is handed (callers edit their copy); asked when a parameter changes, in the simulation worker, never by a drawn frame
    nsbbGain: 1,                  // how strongly this patient's portal pressure answers a beta-blocker: 1 the usual (an HVPG fall near 15 to 20%),
                                  // more for a good responder; it scales the splanchnic and sinusoidal parts of propranolol and carvedilol only
    catheter: { vein: null, wedged: false, communication: false, beyond: false },   // communication: a hepatic vein-to-vein branch leaves the wedged segment; beyond: the balloon is re-wedged past it (the catheter study's state, metrics.js measured; no pressure reads either)   // alloc-rare: builds the parameter record the engine is handed (callers edit their copy); asked when a parameter changes, in the simulation worker, never by a drawn frame
    bleeding: false,              // spontaneous variceal rupture (off: varices swell but never tear on their own)
    deterministicRupture: false,
    seed: 1,
  };
}

/** The tube's gastric balloon is up: filled on its own, or carried by the esophageal balloon, which goes on a tube already anchored in the stomach. */
export const gastricUp = (p) => !!(p.balloonGas || p.balloonEso);

// ── β1 blockade: one degree per drug, from which the heart's whole answer follows ─────────────────────────────────────────────────────────────────────────────────────
// A beta-blocker takes the sympathetic drive off the heart through one receptor, so the rate, the force of each beat and the baroreflex's two arms on the heart move
// together, by how far the drug blocks β1 (`b1`: 1 is the blockade the trials titrate to, a resting heart rate down by about a quarter in Bosch 1984). Before
// 5 Dec 2026 the rate and the force were set apart and the reflex's inotropy was not blocked at all: the force fell 8 % and the reflex gave a third of it back as
// the pressure dipped, so propranolol cut the output 7 % where five cohorts measured 17 to 23 % (Bosch 1984 -23 %, Bañares 1999 -22 %, Bañares 2002 -22 %,
// Villanueva 2016 -20 % and -17 %), with the right atrium rising a third of what they saw. Bosch's patients show the force falling too: the output fell
// 23 % while the rate fell 14 %, so the stroke volume fell 10 % although the right atrial and wedge pressures rose 1.8 and 3.6 mmHg.
//   rate     the direct resting-rate loss at full blockade, before the filling and arterial reflex answers are added to it (fitted 8 Dec 2026 (0.18) to the net acute
//            falls: Bosch 1984 -14 %, Bañares 1999 propranolol -16.7 % and carvedilol -10.5 %; literature/pdf/bosch1984.txt:104-111, banares1999.txt:110-117,157-166)
//   ino      the force's fall at full blockade, at the same filling (fitted to the propranolol output falls above)
//   reflexHr the share of the baroreflex's rate answer that β1 carries (the rest is vagal and stays: the 0.4 the drugs had)
//   (the reflex's inotropic arm is all β1, so it is blocked in full: baroContr 1 - b1)
export const BETA1 = { rate: 0.18, ino: 0.3, reflexHr: 0.6 };
/** Carvedilol's share of the shared β1 force loss (BETA1.ino): half (8 Dec 2026, Bañares 1999 and 2002 right atrial pressure +0.9). */
export const CARV_INO = 0.5;
const beta1 = (b1) => ({ b1, hr: 1 - BETA1.rate * b1, contr: 1 - BETA1.ino * b1, baroHr: 1 - BETA1.reflexHr * b1, baroContr: 1 - b1 });

export const DRUGS = {
  // (The β1 change of 5 Dec 2026 moved part of each beta-blocker's portal answer onto the heart: a fall in output now lowers the splanchnic inflow too, so
  // `spl` came down to keep the HVPG falls (propranolol 1.2 to 1.15, carvedilol 1.17 to 1.0), and carvedilol's `sys` rose 0.68 to 0.78 to keep C8's 5 to 8 mmHg
  // fall in mean arterial pressure now that its output falls 12 to 15 %. Carvedilol's β1 degree is 0.95: its rate falls less than propranolol's in the same trials
  // (Bañares 1999: -10.5 % against -16.7 %), part of that the reflex answering its lower pressure. Propranolol's `sys` 1.2 is its β2 blockade in the systemic
  // arterioles, α-tone left unopposed: Bosch 1984 measured the systemic resistance up 25 % with the mean arterial pressure held; at 1.0 the pressure fell
  // 5 % once the output fell as measured.)
  // (`spl` multiplies the gut arterioles' resistance and, by HA_TONE.share as a power, the hepatic artery's (engine.js). Re-fitted on 5 Dec 2026 when the
  // hepatic artery began to take its share: propranolol, carvedilol and octreotide to the HVPG falls they gave before; terlipressin to Narahara 2005,
  // HVPG -19 % with the portal flow -32 % in decompensated cirrhosis.)
  propranolol: { label: 'Propranolol', ...beta1(1), renin: 0, spl: 1.15, sys: 1.2, sin: 1.0,
    info: 'Nonselective beta-blocker. β1 lowers cardiac output; β2 blockade leaves α-constriction unopposed in splanchnic arterioles, so portal inflow falls.' },
  // (8 Dec 2026, Mohammad's card "Match Bañares (+1)": carvedilol's force loss at the same filling is half the shared β1 one (`contr` below). With the whole of it the right
  // atrium rose 1.5 to 1.9 mmHg at once and 2 by two months, as propranolol's does (Bosch 1984 +1.8), where carvedilol's cohorts measured +0.9: Bañares 1999, acute,
  // 4.6 to 5.5 (not significant), and Bañares 2002, 11 weeks, 4.6 to 5.5 with the plasma volume up 11 %. Its α1 arterial and venous dilation unloads the heart, and the
  // output fell less (Bañares 1999: -9.5 %, against propranolol's -22 %). With half: +0.9 at once and at 60 days in CSPH, +1.1 decompensated.)
  carvedilol: { label: 'Carvedilol', ...beta1(0.95), spl: 1.15, sys: 0.72, sin: 0.9, gainMax: 2, contr: 1 - BETA1.ino * 0.95 * CARV_INO,
    info: 'NSBB with α1 blockade: also lowers intrahepatic (sinusoidal) tone, so HVPG falls more than with propranolol, at the cost of lower MAP.' },
  // (gainMax: the responder's gain past which carvedilol's portal answer grows no more. Its sinusoidal part lowers the liver's resistance, and past about 2 the output
  // rose over the untreated patient's (ruling Q1 A); propranolol, with no sinusoidal part, scales on to the gate's 5 (the PREDESCI test's strong responder needs 4.75).)
  // (3 Dec 2026, his ruling Q1 A: a beta-blocker never raises the cardiac output. Carvedilol's `sys` 0.58 and `contr` 0.92 lowered the afterload so far that the
  // output rose 3 % at the usual dose; `contr` 0.82 and `sys` 0.68 keep the 28 Nov fall in mean arterial pressure (C8: 5.9 mmHg, was 6.5) and the HVPG falls, and the output falls a little.)
  // (Since 5 Dec 2026 `contr` comes from BETA1 with the rate; the output now falls 11 to 13 % on carvedilol, the Q1 A rule held with room.)
  // (The baroreflex gives back most of a systemic vasoconstrictor's rise, so `sys` is well above the rise it yields: 5 to 10 mmHg
  // in cirrhosis, a rise of at least 5 mmHg by day 3 marking a response (Nazar 2010, Hepatology 51:219). `spl` sets the HVPG
  // fall near 19 % (Narahara 2005, above), and `baroSlow` the slowing of the heart under 20 beats/min in decompensated cirrhosis (89 to 72).)
  // (6 Dec 2026: `baroSlow` 0.5 was terlipressin's own stand-in for the weak cardiac baroreflex of decompensated cirrhosis; the engine's general
  // arm now carries that (REFLEX.cardiac), and with both the output fell 2 % where the cohorts measured 14. `baroSlow` is 1, and the drug's own
  // action on the heart, the vasopressin analogues' bradycardia and coronary constriction, is `hr` 0.92 and `contr` 0.82: FITTED to Perez-Campuzano
  // 2025, HR -12.5 % and CO -14.3 % at 30 min (model -11.6 and -12.2), which keeps Narahara's HVPG -19 % (-19.4) and portal flow -32 % (-33).)
  terlipressin: { label: 'Terlipressin', hr: 0.92, contr: 0.82, spl: 2.2, sys: 1.9, sin: 1.0, baroHr: 1, baroSlow: 1,
    info: 'Vasopressin analog: strong splanchnic vasoconstriction lowers portal inflow and variceal pressure. Raises systemic resistance, so the mean arterial pressure rises by about 5 to 10 mmHg.' },
  octreotide: { label: 'Octreotide', hr: 1.0, contr: 1.0, spl: 1.25, sys: 1.0, sin: 1.0, baroHr: 1,
    fade: { tauS: 150, keep: 0, recoverS: 3600 },
    info: 'Somatostatin analog: inhibits vasodilatory splanchnic peptides, causing splanchnic vasoconstriction. The fall in portal pressure is brief: it fades within minutes (desensitization), and a continuous infusion does not hold it.' },
  // (`fade`, any drug may declare one: the drug's effect wears off while it is still given (desensitization, tachyphylaxis), engine.js drugCourse. Its whole effect, every
  // multiplier's step away from 1, is scaled by keep + (1 - keep) * exp(-t / tauS) for t seconds on the drug; stopped, the tolerance goes with recoverS.
  // Octreotide (Escorsell 2001, Gastroenterology 120:161, read in full; 6 to 9 per arm, grade C): a 50 ug bolus then 50 ug/h, n 8 (Table 3), HVPG 17.9 to 9.0 at 1 min (-50 %),
  // 16.1 at 5 min (-10 %), 16.9 at 15 and 30 min, 18.2 at 60 min; the bolus alone (Table 2) -54 % at 1 min, -11 % at 5 min; the infusion alone, n 7 (Table 5), no fall at 30, 60, 90 min.
  // tauS: in the two arms above the HVPG fall shrinks about 5-fold from 1 to 5 min, 4 min / ln 5 = 2.5 min. UNCERTAIN (grade C): across the paper's seven arms the 5-min/1-min ratio
  // runs 0.20 to 0.40 (median 0.21), a tau of 2.5 to 4.3 min; the 15 to 30 min tail (-5 %, not significant) is slower than one exponential. And the readings fade at different
  // rates: the WHVP is back above baseline by 5 min, the 5-min HVPG fall is all a still-raised FHVP, and the azygos flow is still 21 to 35 % down at 5 min (a tau of 7 to 24 min).
  // The engine's octreotide acts through splanchnic tone alone (spl), so one tau stands for all of them; its 1-min fall (about -6 %) is far short of the paper's -50 % because the
  // bolus's systemic part (FHVP up 30 to 60 %, MAP up about 20, HR down about 15) is not modelled, not only because spl is small: raising spl to -50 % would drop the WHVP 3 to 5 times
  // more than published. keep 0: no fall left at 60 min (Table 3) or at 30 to 90 min (Table 5); Perez-Campuzano 2025 (grade B,
  // n 12) found -4.9 % at 120 min, not significant (P 0.08), which would be keep about 0.1 of a -50 % peak. recoverS: no source (grade E): a second bolus 30 min after the first gave
  // about 40 % of the first's fall (Escorsell 2001 Table 4), with the drug still in the blood; one hour is a placeholder.)
};

/** What the pregnancy setting (gestation) does, for its controls' info. */
export const PREGNANCY_INFO = 'Weeks of pregnancy. Blood volume and cardiac output rise from the first trimester, and splanchnic vasodilation raises portal inflow, so portal pressure rises and varices enlarge. After 20 weeks the gravid uterus also raises the intra-abdominal pressure. 0 is before pregnancy.';

const P = (patch) => (p) => deepMerge(p, markAlbumin(patch));

// ── Albumin follows the disease unless set by hand (his ruling Q6 A, 3 Dec 2026) ─────────────────────────────────────────────────────────────────────────────────────
// At the default albumin of 4, the ascites FELL as the cirrhosis slider went from 85 to 100 % (0.19 L to 0.00): the sinusoid's reflection rises with the scar and nothing took the
// albumin down with it. A falling albumin is the textbook path to ascites, so a patient whose albumin nobody has set has the disease's own: 4 g/dL to 55 % scar, then falling to
// 2.6 at 95 % and on at the same slope to 2.4 at 100 % (the Work-backward search's same curve, inverse-families.js). (It stopped at 2.6 from 95 %, and once the belly's
// pressure no longer braked the liver's lymph one for one (lymph.js iapShare, 6 Dec 2026) the ascites fell again from 95 to 100 % scar, 5.42 to 5.32 L, as the reflection rose alone.) A slider, a preset or a slide that names an albumin sets it, and it then stays as set.
/** The serum albumin (g/dL) of a liver with cirrhosis slider `c` (0 to 1), when nobody has set it. */
export const albuminOfDisease = (c) => 4 - 3.5 * Math.min(0.45, Math.max(0, (Number.isFinite(c) ? c : 0) - 0.55));
/** A patch that names an albumin sets it by hand (unless it says otherwise). */
/** One non-selective beta-blocker at a time (6 Dec 2026, external review item 8). Propranolol and carvedilol are alternatives, never given together,
 *  and the engine multiplies every drug that is on (drugEffects), so both switches on gave a beta-blockade no patient receives. With both on in `q`
 *  (written in place), the one just switched on stays: the one `prev` did not have. With no such history (a whole record, or both new), carvedilol,
 *  the one Baveno VII prefers. Returns the name switched off, or null when nothing changed. test/nsbb-exclusive.mjs. */
export function oneBetaBlocker(q, prev) {
  const d = q?.drugs;
  if (!isObj(d) || d.propranolol !== true || d.carvedilol !== true) return null;
  const was = prev?.drugs, off = was?.carvedilol === true && was?.propranolol !== true ? 'carvedilol' : 'propranolol';
  d[off] = false;
  return off;
}
function markAlbumin(patch) { return isObj(patch) && Object.hasOwn(patch, 'albumin') && !Object.hasOwn(patch, 'albuminSet') ? { ...patch, albuminSet: true } : patch; }
/** The params `q` (written in place) with the albumin following the disease: kept when it was set by hand, marked as set when it differs from `prev`'s (a whole record whose
 *  albumin a slider moved), else the disease's own plus `given` (0 from the engine: albumin given is grams in its pools, albumin.js). Returns q. */
export function followAlbumin(q, prev, given = 0) {
  if (!q || q.albuminSet === true) return q;
  if (prev && Number.isFinite(prev.albumin) && q.albumin !== prev.albumin) { q.albuminSet = true; return q; }
  // (The disease unchanged: the albumin stays the patient's own level now, which the engine's pools move (given, wearing off), not the disease's formula.)
  if (prev && q.cirrhosis === prev.cirrhosis && Number.isFinite(prev.albumin)) { q.albumin = prev.albumin; return q; }
  q.albumin = Math.min(5, Math.max(1.5, albuminOfDisease(q.cirrhosis) + (given || 0)));
  return q;
}

// A meal's fall in splanchnic arteriolar tone (params.meal 1): a healthy adult's portal flow rises about 50% (1.1 to 1.65
// L/min) and the velocity about 47%, within the 40 to 80% (flow) and 35 to 100% (velocity) that Doppler studies find at
// the 30-minute peak. A deeper fall would take the healthy PPG to the amber 6 mmHg, the model's healthy resistance not
// recruiting sinusoids as flow rises. Gut arterioles that cirrhosis has already dilated (slow.splTone) have less left to
// give, so the meal is blunted by MEAL_BLUNT for each step of that dilation: CSPH's flow rises about 28% and its HVPG
// about 15% (Sabbà 1991, Albillos 2007), compensated cirrhosis's flow about 40%. A stronger blunting would leave the
// cirrhotic gradient rising less than the healthy one. Every meal slide ramps meal 0 to 1
// (/mnt/project-files/review/meal-response/review.md, engine-options.md). 0.58 until 13 Dec 2026: once the hepatic artery narrowed after a meal (10 Dec) the healthy
// postprandial PPG read 5.1 to 5.2, inside the 0.3 mmHg margin of the amber line at 5 that steady-readings holds every preset off, and 0.555 puts it back near 5.3
// with the portal flow still up about 57 % (inside the cited 40 to 80 %), and the meal still leaving the cirrhotic artery within 3 % (ha-meal).
export const MEAL_TONE = 0.555, MEAL_BLUNT = 1.36;

// ── Porto-sinusoidal vascular disorder: one setting, 0 to 1 (params.psvd) ──────────────────────────────────────────────────────────────────────────────────────────
// The resistance sits mostly before the sinusoids (the portal venules: narrowed, muscularized, obliterated in many tracts) with a smaller second step at the sinusoids
// (perisinusoidal change; patchy sinusoidal dilatation, which a lumped sinusoid has no separate term for: the patches average into the one resistance). `psvd` multiplies both
// zones' resistance (zoneMult) by 1 + (M - 1) u^2, M the multiplier at 1; the square gives the low end room (a few venules gone raises the pressure little).
// FITTED 18 Dec 2026 at u = PSVD.cohort to the two catheter-and-EUS means of Santopaolo 2025 (Liver Int 45:e70096, PMID 40251984; 26 PSVD with signs of CSPH): HVPG 5.5 and EUS-guided
// PPG 16.7 (the model's gradients.eus, the left portal vein less the free left hepatic vein; not the portocaval ppg). No fit to Sarin's two steps (14 patients, percutaneous sites that
// are not the model's nodes), none to spleen stiffness, none to liver stiffness: the stiffness is what the HVPG gives it (metrics.js lsmOf). u = 1 is NOT fitted to anything: it is
// twice the cohort's resistance in the venules' and the perisinusoids' own scale, an upper end for the drawing (test/psvd-nrh.mjs prints where it lands). Schistosomiasis keeps its own fibrosis recipe.
// (sin 12.5 until 19 Dec 2026: Mohammad's pick, "trim to 9". At 12.5 the sinusoid read 15 mmHg and the liver's lymph 4.3 mL/min, over the lymphatics' capacity (the liver wept), above the
// decompensated patient's 3.7, with no source for either in PSVD; at 9: sinusoid 13.6, lymph 3.6, HVPG 4.4 (0.4 SD from 5.5), LSM 9.5 against Seijo 2012's 8.4, EUS-PPG unchanged. PSVD is not rare with ascites
// (20 % at diagnosis, J Hepatol 2025, PMID 39181213) but the model's patient has none. Factor sweep: /mnt/project-files/psvd-sinusoid-19dec/findings.md.)
export const PSVD = { pre: 366, sin: 9, power: 2, cohort: 0.7, mild: 0.03, nrh: 0.8 };
const psvdW = (u) => Math.pow(Math.min(1, Math.max(0, u)), PSVD.power);
/** The portal venules' resistance multiplier at PSVD setting u (1 at 0). */
export const psvdPre = (u) => 1 + (PSVD.pre - 1) * psvdW(u);
/** The perisinusoidal resistance multiplier at PSVD setting u (1 at 0). */
export const psvdSin = (u) => 1 + (PSVD.sin - 1) * psvdW(u);

// Each preset: patch applied to defaultParams(), plus chronic days on the disease clock. `facts`: the case's history the model does not hold
// (trial-fit.js), so far only whether the patient has ever decompensated (ascites, a variceal bleed): the Tests card's trials read it (TC-fit-3).
export const PRESETS = [
  { id: 'healthy', group: 'Normal', label: 'Healthy', apply: P({}), days: 0,
    summary: 'Normal adult at rest. HVPG in the normal 1 to 5 mmHg, portal flow ≈ 1.1 L/min, no collateral flow.',
    note: 'Normal adult at rest. HVPG in the normal 1 to 5 mmHg, portal flow about 1.1 L/min.' },
  { id: 'postprandial', group: 'Normal', label: 'Postprandial', apply: P({ meal: 1 }), days: 0,
    summary: 'Meal-induced splanchnic vasodilation increases portal inflow and pressure slightly.',
    note: 'Postprandial splanchnic vasodilation raises portal inflow, so the portal pressure rises slightly.' },
  // (volume 300: the congested mesenteric bed gives back blood to the central circulation by venoconstriction and the sympathetic reflex, so cardiac output stays near normal
  // (4.9 L/min, MAP 92 mmHg, heart rate 63) instead of falling to 3.5 with the splanchnic return blocked; 13 Nov 2026.)
  { id: 'pvt-acute', group: 'Pre-hepatic', label: 'Acute portal vein thrombosis', apply: P({ thrombus: { PV_TRUNK: 1 } }), days: 0, volume: 300,
    summary: 'Occlusive thrombus in the main portal vein. Mesenteric congestion, with part of the blood already leaving by small preformed collaterals; the cavernoma takes weeks to form. The hepatic arterial buffer response maintains liver perfusion. HVPG normal.',
    note: 'Occlusive thrombus in the main portal vein. Small preformed collaterals carry some blood; the cavernoma takes weeks to form.' },
  { id: 'pvt-chronic', group: 'Pre-hepatic', label: 'Chronic PVT (cavernous transformation)', apply: P({ thrombus: { PV_TRUNK: 1 } }), days: 240,
    summary: 'Months after occlusion: periportal collaterals (cavernoma) carry hepatopetal flow around the thrombus.',
    note: 'Months after occlusion, a cavernoma of periportal collaterals carries hepatopetal flow around the thrombus.' },
  { id: 'svt', group: 'Pre-hepatic', label: 'Splenic vein thrombosis (sinistral PH)', apply: P({ thrombus: { SV_CONF: 1 }, spontaneous: { C5: true } }), days: 180,
    summary: 'Left-sided portal hypertension: isolated fundal varices via short gastric veins with a normal portal pressure.',
    note: 'Splenic vein thrombosis. Isolated fundal varices via the short gastric veins, with a normal portal pressure.' },
  { id: 'schisto', group: 'Presinusoidal', label: 'Schistosomiasis / NCPH', apply: P({ fibrosis: { R: { pre: 70, sin: 2.5 }, L: { pre: 70, sin: 2.5 } } }), days: 365,
    summary: 'Presinusoidal resistance: high portal pressure but a near-normal wedged pressure, so HVPG is normal or mildly raised. Varices common; ascites less common, and not from the sinusoids.',
    note: 'Presinusoidal resistance. Portal pressure is high, HVPG normal or near normal. Varices; ascites is less common.' },
  // Porto-sinusoidal vascular disorder: the portal venules narrow and vanish with no cirrhosis (Baveno VIII 8.40 to 8.44), so the resistance sits before the sinusoids as in
  // schistosomiasis, with a smaller step at the perisinusoids: a high portal pressure, an HVPG a few mmHg, a big spleen. One setting, params.psvd, at the cohort's fitted value (PSVD
  // above); until 18 Dec 2026 it was schistosomiasis's recipe a little lighter (fibrosis pre 50, sin 2.2). The deck's second presinusoidal patient.
  { id: 'psvd', group: 'Presinusoidal', label: 'Porto-sinusoidal vascular disorder', apply: P({ psvd: PSVD.cohort }), days: 365,
    summary: 'Narrowed portal venules and no cirrhosis: high portal pressure and splenomegaly, a low or only mildly raised WHVP and HVPG beside a far higher EUS-guided portal gradient. Varices common; ascites less common, and not from the sinusoids.',
    note: 'Narrowed portal venules without cirrhosis. Splenomegaly, a low HVPG beside a high portal gradient. Varices can form; ascites is less common.' },
  // Nodular regenerative hyperplasia WITHOUT portal hypertension (18 Dec 2026): Wanless's 2,500 autopsies found NRH in 2.6 %, with portal hypertension in only 4.7 % of those (PMID 2189821, abstract),
  // so most NRH is a histology and not a patient with varices. Nodules with no septa (params.nrh, a drawing: it moves no pressure) over portal venules narrowed too little to raise the
  // pressure (psvd PSVD.mild); the pressures read as a healthy liver's (test/psvd-nrh.mjs holds that).
  { id: 'nrh', group: 'Presinusoidal', label: 'Nodular regenerative hyperplasia, no portal hypertension', apply: P({ psvd: PSVD.mild, nrh: PSVD.nrh }), days: 365,
    summary: 'Diffuse small nodules of regenerated liver with no fibrous septa, found on biopsy or imaging. The pressures, the spleen and the platelets are normal: most NRH never causes portal hypertension.',
    note: 'Nodules with no septa and normal pressures: most nodular regenerative hyperplasia causes no portal hypertension.' },
  { id: 'cirr-comp', facts: { decompensated: false }, group: 'Sinusoidal', label: 'Compensated cirrhosis', apply: P({ cirrhosis: 0.4 }), days: 365,
    summary: 'Mild sinusoidal portal hypertension (HVPG over 5 and under 10 mmHg). No varices yet.',
    note: 'Mild sinusoidal portal hypertension. HVPG over 5 and under 10 mmHg, no varices yet.' },
  { id: 'csph', facts: { decompensated: false }, group: 'Sinusoidal', label: 'Clinically significant PH', apply: P({ cirrhosis: 0.6 }), days: 365,
    summary: 'HVPG ≥10 mmHg: collaterals begin to open and small varices form.',
    note: 'HVPG ≥10 mmHg. Collaterals open and small varices appear.' },
  // MASLD cirrhosis with CSPH in an obese patient: part of the intrahepatic resistance sits before the sinusoids (the portal
  // venules and the perisinusoidal scar), so the wedged pressure under-reads the portal pressure. The cirrhosis setting gives the
  // sinusoidal block and a presinusoidal multiplier of 4 adds the resistance the catheter cannot see: an HVPG just over the CSPH line and a PPG a few mmHg higher, small
  // varices, no ascites (Baveno VIII 2.5: in MASLD-related cACLD the HVPG may underestimate the true portal gradient). Its readings are the engine's: test/golden.mjs.)
  { id: 'masld-csph', facts: { decompensated: false }, group: 'Sinusoidal', label: 'MASLD cirrhosis, HVPG underestimates', apply: P({ cirrhosis: 0.6, fibrosis: { R: { pre: 4 }, L: { pre: 4 } } }), days: 365,
    summary: 'Obese MASLD cirrhosis with CSPH: part of the resistance is presinusoidal, so the HVPG underestimates the portal pressure gradient by a few mmHg. Small varices, no ascites.',
    note: 'Obese MASLD cirrhosis. HVPG underestimates the portal pressure gradient by a few mmHg. Small varices, no ascites.' },
  { id: 'cirr-decomp', facts: { decompensated: true }, group: 'Sinusoidal', label: 'Decompensated cirrhosis', apply: P({ cirrhosis: 0.85, albumin: 2.5, diuretics: true }), days: 540,
    summary: 'HVPG ≥15 mmHg, large varices, ascites, splenomegaly, hyperdynamic circulation.',
    note: 'HVPG ≥15 mmHg. Large varices, ascites, splenomegaly and a hyperdynamic circulation.' },
  // The patient the TIPS slides and the Tests card start from: the sickest cirrhosis the model has (severity 100%) with the default stent (8 mm, uniform, covered) in
  // place from the first day, so the 540 days are the years on a shunt and the readings are settled (a stent switched on after them would leave the ascites and the
  // right atrium mid-transient: 1.3 L still to clear). No pressure is tuned for it: it is the cirr-decomp patient's rule at severity 1 with `tips` on (17 Nov 2026).
  { id: 'cirr-decomp-tips', facts: { decompensated: true }, group: 'Sinusoidal', label: 'Decompensated cirrhosis + TIPS', apply: P({ cirrhosis: 1, albumin: 2.8, diuretics: true, tips: { on: true, d: 8 } }), days: 540,
    summary: 'Decompensated cirrhosis at full severity with an 8 mm covered TIPS in place for good: the portal pressure falls and the ascites clears, with the hyperdynamic circulation and the low albumin left.',
    note: 'Severity 100% with an 8 mm covered TIPS: portal pressure down, ascites cleared, hyperdynamic circulation remains.' },
  // (Cirrhosis 0.84, not 0.95 (ENG-5, 15 Nov 2026): at 0.95 the PPG rested on the line it then had at 12. The PPG has no line there now (ruling Q11 A, 3 Dec 2026), and 0.84 keeps
  // the portal flow reversed with the HVPG clear of its lines: test/steady-readings.mjs. 0.9 from 7 Dec 2026: with the kidney reading the sinusoid-to-cava
  // gradient and the diuretics refit, the patient on diuretics is dry and its bedside HVPG read 12.0, on the bleeding line; 0.9 reads 12.5. 0.97 from 25 Dec 2026: with
  // the spleen's larger share of the inflow (topology.js) feeding the reversed vein's collaterals, 0.9 read 12.0 again; 0.97 reads 12.5, portal flow -0.72 L/min.)
  { id: 'cirr-hepatofugal', facts: { decompensated: true }, group: 'Sinusoidal', label: 'Cirrhosis with reversed portal flow', apply: P({ cirrhosis: 0.97, apShunt: 1, albumin: 2.6, diuretics: true, spontaneous: { C6: true } }), days: 540,
    summary: 'Cirrhosis with raised sinusoidal resistance and arterioportal shunting: the portal vein reverses and drains the liver into collaterals.',
    note: 'Raised sinusoidal resistance plus arterioportal shunting. Portal flow reverses into collaterals.' },
  { id: 'gastric-varix', facts: { decompensated: true }, group: 'Sinusoidal', label: 'Cirrhosis with gastrorenal shunt', apply: P({ cirrhosis: 0.9, albumin: 3.0, diuretics: true, spontaneous: { C5: true }, isolatedGV: true }), days: 450,
    summary: 'Isolated fundal varices (IGV1), fed by the short and posterior gastric veins, decompress into the left renal vein through a gastrorenal shunt (the BRTO target); no communication with the coronary vein.',
    note: 'Isolated fundal varices (IGV1) drain through a gastrorenal shunt into the left renal vein: the BRTO target.' },
  // The synthetic patient starts with compensated CSPH, then `now` introduces
  // gestation after the disease run-in. The scar index is calibrated to keep
  // the representative patient compensated at 24 weeks (validation/parameters.json).
  // (0.58 from 10 Dec 2026: the pregnant heart's pump capacity now follows the fall in resistance (PREGNANCY.contr), which moves more blood through the gut, and at 0.6 the
  // HVPG read 12.10, within 0.3 of the red line at 12 (test/steady-readings.mjs). 0.58 gives 11.6, a PPG of 14.0 and a portal vein of 21.6, the readings it had (11.7, 13.8, 21.8).)
  { id: 'pregnancy', facts: { decompensated: false }, group: 'Sinusoidal', label: 'Cirrhosis in pregnancy', apply: P({ cirrhosis: 0.58 }), days: 365, now: { gestation: 24 },
    summary: 'Compensated cirrhosis at 24 weeks of pregnancy. A larger blood volume, a higher cardiac output and splanchnic vasodilation raise portal inflow and enlarge the varices. Move the weeks on the heart card.',
    note: 'Compensated cirrhosis at 24 weeks. Higher blood volume and portal inflow enlarge small varices.' },
  // (Central-vein resistance 37: at 32 (15 Nov, ENG-5) and at 34 (3 Dec, engine review M2) SOS rested on the CSPH line at 10, and its HVPG read amber or red with the last tenth.
  // No preset rests within 0.3 of a line it is coloured by: test/steady-readings.mjs. Past 37 the settled state's right hepatic vein, squeezed by the larger
  // belly, swung at the TIPS junction and test/junction-table.mjs failed, until the solver's damping (4 Dec 2026); at 43 it held on 6 Dec, before the caval gap.)
  // (35 from 6 Dec 2026: with the liver's lymph refitted (lymph.js iapShare 0.6, kfHep 0.775) 37 left SOS 6.7 L of ascites and an HVPG of 13.6, where it had 4.0 L and 12.8;
  // 35 gives 4.0 L, 12.5 and a PPG of 14.5, the reading it had. An acute, healthy liver's ascites rides on the lymph threshold: 34 gives 3.8 L and 12.3, 36 gives 6.0 L and 13.3.)
  // (38 from 6 Dec 2026, kidney thread lane 1: with the ascites layer refitted under Shear's ceiling and the liver's tissue at the belly's whole pressure (lymph.js),
  // 35 read an HVPG of 11.8, within 0.3 of the red line at 12, and 3.4 L; 38 gives 12.4, a PPG of 14.8 and 4.2 L, the readings it had (12.5, 14.5, 4.0 L).)
  { id: 'sos', group: 'Postsinusoidal', label: 'Sinusoidal obstruction syndrome', apply: P({ fibrosis: { R: { post: 38 }, L: { post: 38 } } }), days: 21,
    summary: 'Central-vein resistance: high WHVP and HVPG, hepatomegaly, ascites.',
    note: 'Resistance at the central veins. High WHVP and HVPG, hepatomegaly, ascites.' },
  // Budd-Chiari, the hepatic veins' or the IVC's (Baveno VIII 8.22: any hepatic venous outflow obstruction), is past its diagnosis at the preset's day, so
  // its ascites is treated, and as in cirrhosis (EASL 2016, vascular liver diseases: "the same treatment recommendations as for ascites and portal hypertension
  // in cirrhosis"): diuretics, as every decompensated cirrhosis preset has. Baveno VIII 8.31 to 8.35 put this medical management first, before TIPS.
  // Anticoagulation, the other first-line step, is on from the diagnosis, the preset's day (`now`: 6 Dec 2026, external review; Baveno VIII and EASL 2016 anticoagulate
  // every Budd-Chiari patient once diagnosed). It starts there, not at the clot's onset: on from day 0 it lysed the clot's fresh share, 38 % of each vein, and
  // emptied the belly by day 60, a recanalization no cohort shows. From day 60 the veins stay blocked: the engine (CLOT_LYSIS) clears only fresh clot, and
  // these veins have been shut 60 days (established hepatic vein occlusion rarely reopens: Mitchell 1982, quoted by Orloff 2000, "spontaneous resolution
  // of hepatic vein occlusion rarely if ever occurs"; 180 days on it lowers each clot 0.02, test/anticoag-clot.mjs). Untreated, the patient filled to 8.9 L (belly 18.4 mmHg, lower IVC
  // 15.8) against the 6.6 L Orloff 2000 measured at surgery; treated, 7.7 L. test/preset-therapy.mjs; concessions bcs-ivc-ascites, bcs-c9-drift, bcs-c9-belly.
  { id: 'budd-chiari', group: 'Post-hepatic', label: 'Budd–Chiari (hepatic vein occlusion)', apply: P({ thrombus: { RHV_IVC: 1, MHV_IVC: 1, LHV_IVC: 1 }, diuretics: true }), days: 60, now: { anticoag: true },
    summary: 'All three hepatic veins occluded: only the caudate veins drain the liver (caudate hypertrophy), massive ascites.',
    note: 'All three hepatic veins occluded. Only the caudate veins drain the liver; massive ascites.' },
  { id: 'ivc-web', group: 'Post-hepatic', label: 'IVC web', apply: P({ stenosis: { IVCS_RA: 0.6 }, diuretics: true }), days: 90, volume: 800,
    summary: 'Suprahepatic IVC stenosis: Budd–Chiari physiology plus lower-body venous congestion.',
    note: 'Suprahepatic IVC stenosis. Budd–Chiari physiology plus lower-body venous congestion.' },
  // The cardiac patients are past diagnosis at 60 days, so their congestion is treated: diuretics are first-line for it in heart failure (Mohammad's
  // ruling, 6 Dec 2026, "Yes diuretics"; concession cardiac-ascites-untreated closed). Untreated they carried 7.5 L (right heart failure) and 3.4 L
  // (constriction) of ascites; treated, 1.9 L and 0.9 L. test/preset-therapy.mjs.
  { id: 'rhf', group: 'Cardiac', label: 'Right heart failure + TR', apply: P({ contractility: 0.25, tr: 0.9, diuretics: true }), days: 60, volume: 1300,
    summary: 'High RA pressure is transmitted back: FHVP and WHVP both rise so HVPG stays normal; the portal vein becomes pulsatile.',
    note: 'High right atrial pressure is transmitted back. FHVP and WHVP both rise, so HVPG stays normal; portal flow is pulsatile.' },
  // (volume 1150 with the pericardium limiting the heart's filling (engine.js PERICARDIAL_FILL): RA about 16 mmHg, cardiac output 3.9, MAP 89, ascites about 3 L untreated (0.9 L on diuretics since 6 Dec 2026), HVPG normal; 13 Nov 2026.)
  { id: 'constrictive', group: 'Cardiac', label: 'Constrictive pericarditis', apply: P({ pericardial: 0.9, diuretics: true }), days: 60, volume: 1150,
    summary: 'Pericardial constraint raises RA pressure; congestive hepatopathy without an HVPG rise.',
    note: 'Pericardial constriction raises RA pressure. Congestive hepatopathy without a rise in HVPG.' },
];

/**
 * A patient made at run time ("Yours", from Work backward), as a PRESETS entry: a params patch, the disease days and the volume a failing heart keeps.
 * Read from storage or a link, so the patch is sanitized as it is applied: a value no control can reach never gets into the model.
 */
export function presetFromPatch({ id, label = '', group = 'Yours', patch = {}, days = 0, volume = 0, now = null, summary = '', note = '' }) {
  const d = Math.min(1500, Math.max(0, Number.isFinite(days) ? days : 0)), v = Math.min(3000, Math.max(0, Number.isFinite(volume) ? volume : 0));
  return { id, group, label, apply: (p) => sanitizeParams(deepMerge(p, markAlbumin(patch))), days: d, volume: v, ...(now ? { now } : {}), summary, note };
}
/** Put a run-time patient in the list the menu, the worker and a deck read (the same id replaces its older entry); forgetPreset takes one out. Never a built-in. */
export function registerPreset(def) {
  const pr = presetFromPatch(def), i = PRESETS.findIndex((x) => x.id === pr.id);
  if (i >= 0 && PRESETS[i].group !== 'Yours') return null;
  if (i >= 0) PRESETS[i] = pr; else PRESETS.push(pr);
  return pr;
}
export function forgetPreset(id) {
  const i = PRESETS.findIndex((x) => x.id === id && x.group === 'Yours');
  if (i >= 0) PRESETS.splice(i, 1);
  return i >= 0;
}

// Allowed range of each numeric parameter (the controls' own ranges). Hand-edited links and console calls
// are clamped to these, so a value no control can reach never turns the model into NaN.
const RANGES = {
  cirrhosis: [0, 1], liverSize: [0.2, 1], psvd: [0, 1], nrh: [0, 1], splenicRx: [0, 3], splanchnicTone: [0.4, 2.5], systemicTone: [0.4, 2.5],
  contractility: [0.25, 1.6], tr: [0, 1], pericardial: [0, 1], albumin: [1.5, 5], habrStrength: [0, 2],
  apShunt: [0, 1], respDepth: [0, 3], gestation: [0, 40], fenestrae: [0, 1], meal: [0, 1], pvWidth: [7, 16], plateletOutput: [0.25, 4], anemia: [0, 0.4], nsbbGain: [0, 5], seed: [0, 2 ** 31],
};
/** Every numeric parameter's range (test/param-ranges.mjs checks that each numeric default has one; a page's import check reads these). */
export const PARAM_RANGES = Object.freeze(Object.fromEntries(Object.entries(RANGES).map(([k, r]) => [k, Object.freeze([...r])])));
const RANGE_LIST = Object.entries(RANGES), LOBES = ['R', 'L'], ZONES = ['pre', 'sin', 'post'], CLAMPED = ['stenosis', 'thrombus'], SITES = ['proximal', 'mid', 'distal'], SWITCHED = ['tips', 'dips'];
const num = (v, lo, hi, def) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : def);
// A switch is a real boolean or nothing: `!!'false'` is true, and a hand-edited link or an imported scenario must never turn a procedure or a drug on
// because a non-empty string, an array or a 1 arrived (R07, external production review, 15 Nov 2026). Anything else takes the parameter's own default.
const bool = (v, def) => (typeof v === 'boolean' ? v : def);

/** A copy of params with every value of the wrong type replaced by its default and every number clamped to its range. Only real booleans switch a
 *  treatment, a drug or a procedure on; a key the model has no parameter for is dropped, at every depth the model's own records have. */
export function sanitizeParams(p) { return sanitize(p, null); }

/** THE gate for a patient's parameters: every message of the host that takes them (init, setParams, preset, sequence, whatIf, whatIfOf, restore, morph, a time-lapse's ramp)
 *  runs what it was given through here, so the same patch gives the same patient whichever way it came in. `patch` is merged over `base` when there is one (the sequence's
 *  slide patches, a what-if's change); a whole parameter record has no base. Returns the accepted params; acceptParamsReport also says what was repaired. */
export function acceptParams(patch, base) { return sanitize(base ? deepMerge(base, markAlbumin(patch)) : patch, null, base); }
export function acceptParamsReport(patch, base) { const repairs = []; return { params: sanitize(base ? deepMerge(base, markAlbumin(patch)) : patch, repairs, base), repairs }; }
/** A time-lapse's params on day d of n: each ramped key eased linearly from its first value to its last (a dotted key names a nested param: 'fibrosis.R.post').
 *  A ramp over a switch (a deck's `tips.on: [0, 1]`) is the switch coming on the first day its value is above 0: the numbers it has always read, now a real boolean. */
export function rampAt(ramp, d, n) {
  const dflt = rampDefaults ||= defaultParams();
  return ramp.reduce((o, [k, [a, b]]) => {   // alloc-rare: runs in the simulation worker (its own thread and heap), not on the page's render thread; only while a time-lapse ramp is under way
    const path = k.split('.'), last = path.pop();   // alloc-rare: only while a time-lapse ramp is under way
    let at = o, d0 = dflt;
    for (const p of path) { at = at[p] ||= {}; d0 = isObj(d0) ? d0[p] : undefined; }   // alloc-rare: only while a time-lapse ramp is under way
    const v = a + (b - a) * Math.min(1, d / n);
    at[last] = isObj(d0) && typeof d0[last] === 'boolean' ? v > 0 : v;
    return o;
  }, {});   // alloc-rare: only while a time-lapse ramp is under way
}
let rampDefaults = null;
/** A ramp (entries of [key, [from, to]]) with its two ends accepted as any other parameters are: a key the model has no parameter for is left out, a value out of range is
 *  clamped. The days between are a mix of the two ends, so they are in range too and need no check of their own. `base`: what the ramp is merged over. Returns the ramp and what it repaired. */
export function acceptRampReport(ramp, base) {
  const repairs = [], ends = [0, 1].map((k) => acceptParamsReport(rampAt(ramp, k, 1), base)), dflt = rampDefaults ||= defaultParams();
  const at = (o, path) => path.reduce((x, n) => (isObj(x) ? x[n] : undefined), o);
  for (const r of [...ends[0].repairs, ...ends[1].repairs]) if (!repairs.some((q) => q.path === r.path)) repairs.push(r);
  const out = ramp.flatMap(([key, ft]) => {
    const path = key.split('.');
    if (typeof at(dflt, path) === 'boolean') return typeof ft[0] === 'number' && typeof ft[1] === 'number' ? [[key, ft]] : [];   // (a switch: kept as the numbers it was given, rampAt turns each day into on or off)
    const a = at(ends[0].params, path), b = at(ends[1].params, path);
    return typeof a === 'number' && typeof b === 'number' ? [[key, [a, b]]] : [];
  });
  for (const [key] of ramp) if (!out.some(([k]) => k === key) && !repairs.some((r) => r.path === key)) repairs.push({ path: key, was: 'ramp', now: 'dropped' });
  return { ramp: out, repairs };
}
/** A snapshot (a restore, a morph's target, a what-if's patient) with its params accepted; the rest of it is the engine's own and goes as it is. */
export function acceptSnapshot(snap) { return snap && typeof snap === 'object' && 'params' in snap ? { ...snap, params: acceptParams(snap.params) } : snap; }

/** Like sanitizeParams, and the list of what it repaired: { params, repairs: [{ path, was, now }] }, each path a readable field ("tips.on", "drugs.carvedilol")
 *  so a caller can say what an imported scenario lost. `was` is the value as it came (an object or array is named by its type, not copied). */
export function sanitizeParamsReport(p) { const repairs = []; return { params: sanitize(p, repairs), repairs }; }

const seen = (v) => (Array.isArray(v) ? 'array' : v && typeof v === 'object' ? 'object' : v);   // alloc-rare: only while a repair is being reported
function sanitize(p, rep, prev = null) {
  const d = defaultParams();
  const fixed = (path, was, now) => { if (rep) rep.push({ path, was: seen(was), now }); return now; };   // alloc-rare: only while a repair is being reported
  const out = isObj(p) ? deepMerge(d, p) : d;
  // (A whole record from before the albumin followed the disease (a saved state, an old link) has no albuminSet: an albumin other than the disease's own was set by hand.)
  if (isObj(p) && !Object.hasOwn(p, 'albuminSet') && Object.hasOwn(p, 'albumin')) out.albuminSet = Math.abs(num(out.albumin, 1.5, 5, 4) - albuminOfDisease(num(out.cirrhosis, 0, 1, 0))) > 1e-9;
  if (rep && !isObj(p) && p != null) fixed('', p, 'defaults');
  for (const k of Object.keys(out)) if (!Object.hasOwn(d, k)) { fixed(k, out[k], 'dropped'); delete out[k]; }   // B7: a key the model has no parameter for is not carried (a renamed or hand-added one)   // alloc-rare: checked when parameters are set, in the simulation worker
  for (const [k, [lo, hi]] of RANGE_LIST) { const v = out[k], n = num(v, lo, hi, d[k]); out[k] = n; if (rep && n !== v) fixed(k, v, n); }
  out.splenicRx = Math.round(out.splenicRx);
  for (const k of Object.keys(d)) {   // alloc-rare: checked when parameters are set, in the simulation worker (a few tiny key lists), never by a drawn frame
    if (typeof d[k] === 'boolean') { if (typeof out[k] !== 'boolean') out[k] = fixed(k, out[k], d[k]); }
    else if (isObj(d[k]) && !isObj(out[k])) out[k] = fixed(k, out[k], d[k]);
  }
  for (const lobe of LOBES) {
    if (!isObj(out.fibrosis[lobe])) out.fibrosis[lobe] = fixed(`fibrosis.${lobe}`, out.fibrosis[lobe], d.fibrosis[lobe]);
    for (const z of ZONES) { const v = out.fibrosis[lobe][z], n = num(v, 1, 80, 1); out.fibrosis[lobe][z] = n; if (rep && n !== v) fixed(`fibrosis.${lobe}.${z}`, v, n); }
    pruneTo(out.fibrosis[lobe], d.fibrosis[lobe], `fibrosis.${lobe}`, fixed);
  }
  pruneTo(out.fibrosis, d.fibrosis, 'fibrosis', fixed);
  for (const k of CLAMPED) for (const id of Object.keys(out[k])) { const v = out[k][id], n = num(v, 0, k === 'stenosis' ? 0.95 : 1, 0); out[k][id] = n; if (rep && n !== v) fixed(`${k}.${id}`, v, n); }   // alloc-rare: checked when parameters are set, in the simulation worker (a few tiny key lists)
  // (A stent's stenosis is at an end, proximal or distal; a narrowing mid stent is its waist, stentGeom.red: stent-geom.js. A saved state from
  // before 17 Nov 2026 may hold a stenosis 'mid': it is the same focal narrowing as a waist of PINCH of the length, so it is carried over as one, with the abrupt ends it always had.)
  for (const id of Object.keys(out.stenosisSite)) if (out.stenosisSite[id] === 'mid' && STENT_EDGE.has(id)) {   // alloc-rare: checked when parameters are set (a few tiny key lists)
    const kind = kindOf(STENT_EDGE.get(id)), sten = num(out.stenosis[id], 0, 0.95, 0), g = isObj(out.stentGeom[id]) ? out.stentGeom[id] : {};
    if (sten > 0) out.stentGeom[id] = { ...geomFix({ trans: 0, ...g }, kind), red: Math.max(num(g.red, 0, 1, 0), Math.min(GEOM_RANGE.red[1], sten)) };   // alloc-rare: the same check
    fixed(`stenosisSite.${id}`, 'mid', sten > 0 ? 'waist' : 'dropped');
    delete out.stenosis[id]; delete out.stenosisSite[id];
  }
  for (const id of Object.keys(out.stenosisSite)) if (!SITES.includes(out.stenosisSite[id])) { fixed(`stenosisSite.${id}`, out.stenosisSite[id], 'dropped'); delete out.stenosisSite[id]; }   // alloc-rare: checked when parameters are set, in the simulation worker (a few tiny key lists),
  // A stent's geometry is a record of three lengths (cm), clamped, with the waist and its ends fitted inside the stent (stent-geom.js geomFix).
  for (const id of Object.keys(out.stentGeom)) {   // alloc-rare: checked when parameters are set, in the simulation worker (a few tiny key lists), never by a drawn frame
    const v = out.stentGeom[id], kind = kindOf(STENT_EDGE.get(id));
    if (!kind || !isObj(v)) { fixed(`stentGeom.${id}`, v, 'dropped'); delete out.stentGeom[id]; continue; }
    const n = geomFix(v, kind);
    for (const f of ['len', 'waist', 'trans', 'red']) if (rep && v[f] !== undefined && n[f] !== v[f]) fixed(`stentGeom.${id}.${f}`, v[f], n[f]);
    out.stentGeom[id] = n;
  }
  for (const k of SWITCHED) {
    pruneTo(out[k], d[k], k, fixed);
    out[k].on = typeof out[k].on === 'boolean' ? out[k].on : fixed(`${k}.on`, out[k].on, d[k].on);
    const v = out[k].d, n = num(v, 6, 12, 8); out[k].d = n; if (rep && n !== v) fixed(`${k}.d`, v, n);
  }
  // A custom shunt is a diameter: a number of 4 to 16 mm. A string, a true or anything else that merely reads as "on" is not a diameter, so there is no shunt.
  for (const id of Object.keys(out.customShunts)) {   // alloc-rare: checked when parameters are set, in the simulation worker (a few tiny key lists), never by a drawn frame
    const v = out.customShunts[id];
    if (typeof v === 'number' && Number.isFinite(v) && v > 0) out.customShunts[id] = num(v, 4, 16, 10);
    else { if (v) fixed(`customShunts.${id}`, v, 'dropped'); delete out.customShunts[id]; }
  }
  pruneTo(out.catheter, d.catheter, 'catheter', fixed);
  out.catheter.wedged = typeof out.catheter.wedged === 'boolean' ? out.catheter.wedged : fixed('catheter.wedged', out.catheter.wedged, false);
  for (const k of ['communication', 'beyond']) out.catheter[k] = typeof out.catheter[k] === 'boolean' ? out.catheter[k] : fixed(`catheter.${k}`, out.catheter[k], false);
  if (out.catheter.vein != null && typeof out.catheter.vein !== 'string') out.catheter.vein = fixed('catheter.vein', out.catheter.vein, null);
  pruneTo(out.drugs, d.drugs, 'drugs', fixed);
  for (const k of Object.keys(out.drugs)) if (typeof out.drugs[k] !== 'boolean') out.drugs[k] = fixed(`drugs.${k}`, out.drugs[k], d.drugs[k]);   // alloc-rare: checked when parameters are set, in the simulation worker (a few tiny key lists), never by a drawn frame
  // (One beta-blocker at a time, against the params the patch lands on. A whole record has no history here, so the engine's setParams decides it against the
  // patient's own params: the host hands whole records from the page, and deciding here would always keep carvedilol, whichever switch was just pressed.)
  if (prev) { const off = oneBetaBlocker(out, prev); if (off) fixed(`drugs.${off}`, true, false); }
  keepKnown(out.stenosis, ANY_EDGE); keepKnown(out.thrombus, ANY_EDGE); keepKnown(out.stenosisSite, ANY_EDGE); keepKnown(out.occluded, ANY_EDGE);   // B7
  keepKnown(out.customShunts, CUSTOM_EDGE); keepKnown(out.spontaneous, SPONTANEOUS_EDGE);
  // A vessel switched by id (a plug, an anatomical variant) is true or false; a truthy string would close a collateral or add a shunt (the engine reads these as switches).
  for (const k of ['occluded', 'spontaneous']) for (const id of Object.keys(out[k])) {   // alloc-rare: checked when parameters are set, in the simulation worker (a few tiny key lists)
    if (typeof out[k][id] === 'boolean') continue;
    fixed(`${k}.${id}`, out[k][id], Object.hasOwn(d[k], id) ? d[k][id] : 'dropped');
    if (Object.hasOwn(d[k], id)) out[k][id] = d[k][id]; else delete out[k][id];
  }
  // How a vessel was closed is a record for the words (which procedure), not a switch: a known vessel closed one of the ways named, and only while it is shut in `occluded` (a reopened vessel does not keep the name of the plug that was in it; that is not a repair). Anything else is not carried.
  for (const id of Object.keys(out.occludedBy)) {   // alloc-rare: checked when parameters are set, in the simulation worker (a few tiny key lists)
    const how = out.occludedBy[id];
    if (ANY_EDGE.has(id) && CLOSED_HOW.has(how)) { if (out.occluded[id] !== true) delete out.occludedBy[id]; continue; }   // (a vessel opened again, a procedure's "before": its record goes with it, with nothing to report)
    fixed(`occludedBy.${id}`, how, 'dropped'); delete out.occludedBy[id];
  }
  return out;
}
// A record the model owns keeps only the keys it defines: an extra one is not a parameter, and must not ride along to be read as a switch.
function pruneTo(o, tpl, path, fixed) { for (const k of Object.keys(o)) if (!Object.hasOwn(tpl, k)) { fixed(`${path}.${k}`, o[k], 'dropped'); delete o[k]; } }   // alloc-rare: checked when parameters are set, in the simulation worker, never by a drawn frame

const CLOSED_HOW = new Set(['brto', 'parto', 'carto']);
// B7: the ids under stenosis, thrombus, stenosisSite, occluded, customShunts and spontaneous are vessels of the model; a link's other ids are dropped.
const ANY_EDGE = new Set(EDGES.map((e) => e.id));
const STENT_EDGE = new Map(EDGES.filter((e) => kindOf(e)).map((e) => [e.id, e]));
const CUSTOM_EDGE = new Set(EDGES.filter((e) => e.shunt === 'custom').map((e) => e.id));
const SPONTANEOUS_EDGE = new Set(EDGES.filter((e) => e.variant || e.spontaneous).map((e) => e.id));
function keepKnown(o, ids) { if (isObj(o)) for (const k of Object.keys(o)) if (!ids.has(k)) delete o[k]; }   // alloc-rare: checked when parameters are set, in the simulation worker, never by a drawn frame
function isObj(x) { return x && typeof x === 'object' && !Array.isArray(x); }
// (Keys that would reach an object's prototype are skipped, and only the base's own keys are merged into, so a
// hand-made share link cannot change Object.prototype.)
const UNSAFE = new Set(['__proto__', 'constructor', 'prototype']);
export function deepMerge(base, patch) {
  const out = structuredClone(base);
  (function merge(o, p) {
    for (const k of Object.keys(p)) {
      if (UNSAFE.has(k)) continue;
      if (isObj(p[k]) && Object.hasOwn(o, k) && isObj(o[k])) merge(o[k], p[k]);
      else o[k] = structuredClone(p[k]);
    }
  })(out, patch);
  return out;
}

// Constant tables, frozen all the way down (core/physiology.js deepFreeze; test/frozen-constants.mjs).
for (const t of [BETA1, DRUGS, PSVD]) deepFreeze(t);
