// Lumped-parameter hemodynamic engine (blueprint §7).
// Pure JS, no DOM: runs in a Web Worker, on the main thread, or in Node tests.

import { terlipressinIV } from './terlipressin.js';
import { deepFreeze } from '../core/physiology.js';
import { FRAME, NODES, EDGES, CAVAL_GAP, CAVAL_LIFT, dopplerK, dMinOf, edgePresent, isOccluded, partOf, PORTOSYSTEMIC_EDGES, SPLANCHNIC_ARTERIES, stentReadsOf, hvpgBesideShunt, PSG_SHUNTS, psgShuntOn, isCoveredStent, CAUDATE_ON_IVC, JUNCTION_PIECES, ARTERIAL_PLEXUS } from './topology.js';
import {
  clamp, tubeResistanceFactor, tubeResistanceOnAreas, veinFlow, ChokeTable, tetheredResistanceFactor, tubeArea, volumeOf, ptmOf, complianceAt, lumenFactor,
  HEART, heartFlow, fillShape, systoleShape, systoleDone, raWave, iapFromAscites, makeRng, ARTERY, pulseOf,
} from '../core/physiology.js';
import { defaultParams, DRUGS, PRESETS, deepMerge, MEAL_TONE, MEAL_BLUNT, gastricUp, followAlbumin, albuminOfDisease, oneBetaBlocker, psvdPre, psvdSin } from './scenario.js';
import { detectEvents } from './events.js';
import { STENT_CLOSED_D } from './stent-ease.js';
import { stentParts, geomOf, geomDefault, kindOf, benchFlow, BENCH_DP, endSiteOf, END_U } from './stent-geom.js';
import { stentStillHeld } from './flow-cuts.js';
import { shuntShareOf } from './shunt-share.js';
import { LYMPH, tissueP, gutTissueP, sinusoidPull, hepLymphOf } from './lymph.js';
import { DisplayMean, holdAt, BREATH_S } from './display-mean.js';
import { hvBlocked, psgSev } from './pressure-cuts.js';
import { REFILL_TAU_S } from './hb-refill.js';
import { KID, kidneyStart, kidneyEnsure, kidneyDay, kidneyTap, kidneyAscites, kidneyAlbumin, kidneyTransfer, kidneyBleed, kidneyInfused, startColloid, colloidStep, colloidSeconds, ageColloid, renalToneOf } from './kidney.js';
import { ALB, VMAX, albuminStep, albuminSync } from './albumin.js';

const KNEE = { artery: [1e9, 1], plexus: [1e9, 1], bed: [14, 10], portal: [14, 10], vein: [14, 6], hepvein: [10, 3], heart: [10, 4], liver: [9, 2], wedge: [9, 5], varix: [30, 10] };
/** An arterioportal shunt's whole conductance (mL/s per mmHg, before the blood's viscosity), artery to portal branch: it opens with cirrhosis and the extra
 *  shunting (params.apShunt). Each lobe has one of each: the diffuse shunt through its arterial plexus (topology AP_R, AP_L) and the fistula (AF_R, AF_L). */
const apConductance = (s, extra) => 0.5 * (0.05 * s * s * s + 0.1 * extra);
/** The diffuse arterioportal shunt's feeding arterioles' share of its conductance (topology ARTERIAL_PLEXUS): with its outlet's, ap, the whole in series. */
const AP_FEED = ARTERIAL_PLEXUS.ap / (ARTERIAL_PLEXUS.ap - 1);
/** The vessel graph a snapshot's arrays (V, P, Q and the rest) are laid out in: its node and edge ids, hashed (FNV-1a). restore() reads a snapshot of this
 *  graph as it is, one of the graph before the arterial plexus (GRAPH_BEFORE_PLEXUS) by its ids, and refuses any other: the arrays go by position, and a
 *  snapshot of another graph read as this one put each vessel's blood in its neighbour's place. */
const GRAPH_ID = (() => {
  let h = 0x811c9dc5;
  for (const c of NODES.map((n) => n.id).join(',') + '|' + EDGES.map((e) => e.id).join(',')) { h ^= c.charCodeAt(0); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16);
})();
/** What the arterial plexus added to the graph (topology ARTERIAL_PLEXUS, 7 Dec 2026): a snapshot without a graph id and this much shorter is from before it. */
const GRAPH_BEFORE_PLEXUS = { nodes: ['PBP_R', 'PBP_L'], edges: ['PBP_RS', 'PBP_LS', 'AF_R', 'AF_L'] };
/** The longest step the live (not quiet) clock takes in one piece, seconds. */
export const MAX_LIVE_DT = 0.1;
/** settleQuick's most quiet 5 s steps, and the largest pressure move (mmHg, any node, one step) that still counts as moving: the screens print a tenth. */
export const SETTLE_QUICK_STEPS = 10;
export const SETTLE_QUICK_TOL = 1e-5;
/** settle()'s own test of "still": the largest pressure move (mmHg, any node) its last 10 s step may make. The same number as SETTLE_QUICK_TOL (a tenth of a mmHg is what the
 *  screens print; every preset settles to under 4e-9, test/settle-reports.mjs), so it asks no more of settle than settleQuick asks of the disease clock. */
export const SETTLE_TOL = 1e-5;
/** The small-step fallback of settle() and settleQuick() (M5 of the 20 Dec 2026 audit): the long closing steps of a relaxation (10 s, 5 s) can fall into a cycle of two where
 *  the conductances are steep (cirrhosis 1 with a 6 mm TIPS 90% narrowed behind a clot of 0.89 in the portal trunk: PVH 24.10 and 24.16 on alternate steps, 0.062 mmHg a step,
 *  for ever, and a one-step test of "still" can never pass). When the last three steps swing, so that each move undoes the one before (SWING_COS), the relaxation goes on in
 *  steps of SETTLE_FINE_DT seconds, at most SETTLE_FINE_STEPS of them, until the move of a step, scaled to the 10 s step SETTLE_TOL is stated for, is under SETTLE_TOL.
 *  It never runs for a state that settled or that is only moving one way. When it ends still moving, the settle says `unresolved: true` (and counts in `unsettled`): bounded, not silent. */
export const SETTLE_FINE_DT = 2;
export const SETTLE_FINE_STEPS = 600;
/** The forward flow (mL/s, all the PSG shunts together) under which a shunt is taken as not working and protects no varix (shuntProtects): 0.5 mL/s,
 *  30 mL/min, a numerical floor well under a stenosed stent's flow (a 10 mm TIPS 70 % narrowed carries 14 mL/s), not a fitted constant. */
export const SHUNT_FLOW_MIN = 0.5;
/** The band (mmHg) over which a held-open crossing at the diaphragm hands over from draining to its chest end to draining to the hiatus's pressure. */
const HIATUS_BAND = 1.5;
export const KD = { vein: 0.03, diode: 0.03, collateral: 0.08 };
const EXT_OVERRIDE = { IVC_IS: 'abd', CAUD: 'dia' };
// The hepatic veins (RHV, MHV, LHV: topology.js) and the caudate veins open into the cava at the diaphragm, partly in the belly and partly in the
// chest. Their outside pressure ('dia') is DIA.share of the belly's standing pressure above rest, with the belly's breath and strain as before; the
// liver's own vessels ('liv': sinusoids, central veins, wedge) take the whole standing pressure (engine review F-11, 5 Dec 2026). With the whole belly's
// pressure on it (share 1) the outlets collapsed in tense ascites, the free hepatic pressure tracked the belly one to one, and the HVPG fell
// with the volume and rose after a tap; with none (share 0) the free pressure did not follow the belly at all. In Luca 1994 (Hepatology
// 20:30, n = 10, 8.7 L drained) the free pressure fell 12.1 to 5.6 mmHg as the belly's pressure fell by about 8.5 (a tense belly is
// 18.5 mmHg, IQR 18 to 22, and 10 after a tap: PMC12147347, n = 18), about three quarters. share is FITTED to Luca's free pressures and the
// HVPG's fall with the tap (rows tap.hvpg, rest.fhvp.tense, tap.fhvp: calibration, not validation; validation/parameters.json DIA.share). With the
// IVC-to-atrium gap (topology.js CAVAL_GAP) the veins' collapse point is read in the frame this was fitted in (computeG, liftE), so the 0.6 fit stands.
// The model's numbers for those rows (and rest.hvpg.tense, tap.co) are validation/REPORT.md's, never typed here. (0.75, Luca's own three quarters,
// fitted the free pressure better but let the HVPG fall as the belly filled once the collapse point was read in that frame: independent review, 6 Dec 2026.)
// In the one belly-to-chest frame (topology.js FRAME) the share is the hiatus's: the crossing's outside pressure between belly and chest. Refitted
// jointly with the frame (re-base variant B, 6 Dec 2026, with FRAME.pcrit -2.5 and THORAX.share 0.2): 0.6, read by the veins' outlets ('dia') and the
// hiatus through one formula (diaExt). 0.45 let the caudate grow as test/caudate-ivc.mjs asks but held the decompensated tense output
// up so a tap lowered it, and the ostial reference fell onto the solved cava (test/chest-share.mjs, test/sampling-sites.mjs). The caudate's root was
// elsewhere: its veins were held at their resting resistance as the cava is (tetherE); draining as their own Starling resistor it grows at 0.6.
export const DIA = { share: 0.6 };
// The quiet breath's belly swing (computeExt: iapResp, +1 mmHg at respDepth 1) as each part of the belly's contents sees it. Phenomenological: the two shares are FITTED to a
// direction and a size, not measured. gut: the share the splanchnic beds (INT, COL, SPL, STO) and every portal-kind vein (the SMV, IMV, splenic, left gastric and portal veins and their
// branches) take; liver: the share the liver's own vessels ('liv': plexus, sinusoids, central veins, wedge compartments) take. The hepatic veins, the cava, the kidneys and the chest take the
// whole swing, as before. Before this the gut and the portal veins took all of it and the liver none, which was wrong twice. SIZE: the healthy main portal vein swung 57 % of its mean peak to peak
// (15.5 of 27.4 cm/s, 18.6 to 36.3), compensated cirrhosis 33 % and decompensated 22 %, the right portal vein 67 %, the SMV and splenic vein about 40 %. Sugano 1999 (PMID 10535490, phase-contrast
// MR, relative to normal breathing) measured portal flow after MAXIMAL inspiration -24.6 +- 8.3 % and after maximal expiration +11.8 +- 9.4 % in healthy controls (-13.5 +- 4.5 % and +5.9 +- 11.5 % in
// cirrhosis), mostly in velocity: bounds on the whole range of the breath (36 % peak to peak healthy, 19 % cirrhotic), so a quiet breath must swing well inside them. DIRECTION: portal flow is
// LOWER in inspiration and higher in expiration (Smith 1985, PMID 3907280: "maximum flow occurring during expiration"; Hsia 2000, PMID 11082378: "normal PV flow was higher in expiration";
// Sugano), and the model had it the other way, flow rising with the belly's swing (correlation +0.98 with the inspiratory swing): the gut was squeezed and the liver, which sees none, was not,
// so the squeeze drove blood into it. With the liver taking a larger share than the gut the squeeze is a back-pressure on the liver's side, and flow falls in inspiration. Shares 0.05 and 0.3 give
// the healthy main portal vein 24 % peak to peak (the component at the breath's frequency), compensated cirrhosis 13 % and decompensated 10 % (cirrhosis attenuated, as Sugano's), flow falling in inspiration (test/portal-breath.mjs); an outside review proposed 10 to 20 %
// (not a validated reference interval; 24 % is inside the maximal-maneuver bound, 36 %, and the model's cirrhotic 13 % inside the cirrhotic one, 19 %). Not changed: the mean of any flow (the breath has none), the hepatic veins' and the cava's swing, the heart's own beat.
export const BREATH_BELLY = { gut: 0.05, liver: 0.3 };
// The heart's beat in the liver. The atrial wave (core/physiology.js raWave, plus and minus 2.5 mmHg) reached the portal vein through the hepatic veins and the sinusoids at a tenth of a mmHg or
// less (the sinusoids' pressure moved 0.05 mmHg), so the heart's own ripple in a healthy portal vein was 3 % peak to peak (beat PI 0.032 with the breath held, 0.022 to 0.024 in cirrhosis);
// what the Doppler card read as its phasicity (PI 0.27) was the slope of the breath inside each beat. A healthy portal vein is "slightly pulsatile" in all 54 healthy subjects (Barakat 2004,
// PMID 15238399) and "more triphasic than biphasic but less pulsatile" in 11 volunteers (Abu-Yousef 1992, PMID 1608087); an outside review (14 Dec 2026) asked for 3 to 6 % either side of
// the mean. The liver sits against the heart and the diaphragm and moves with the beat: share of the atrial wave is added to the outside pressure of the liver's own vessels ('liv').
// Phenomenological, FITTED to that ripple, not measured: 0.03 gives the healthy main portal vein a beat PI of about 0.09 (+-4 %), compensated cirrhosis 0.05 and decompensated 0.035, fibrosis: a liver at full cirrhosis takes (1 - 0.8) of it, so the vein flattens as the
// liver stiffens (test/portal-beat-cirrhosis.mjs asks the beat never to grow with cirrhosis; test/portal-breath.mjs). Hepatic vein and cava waves do not change (their peak to peak moved under 1 cm/s).
export const BEAT_LIVER = { share: 0.03, fibrosis: 0.8 };
const BREATH_BEDS = new Set(['INT', 'COL', 'SPL', 'STO']);
// The hepatic veins a catheter reads (hvpgTrue): each vein's free node, its wedge compartment's stagnant column and leak (topology.js WC_x, WL_x) and the
// piece of vein at its ostium whose occlusion decides whether a catheter can reach it from the cava. HV_ACCESS: shut, an ostium this occluded cannot be
// entered (the reading is unavailable); narrow, one this occluded is read with a caveat (the free pressure then sits upstream of the narrowing). Model
// choices: no source gives a cut-off for an ostium a catheter can pass.
export const HV_WEDGE = Object.freeze({
  R: { hv: 'RHV', col: 'WC_R', leak: 'WL_R', ostium: 'RHV_IVC' },
  M: { hv: 'MHV', col: 'WC_M', leak: 'WL_M', ostium: 'MHV_IVC' },
  L: { hv: 'LHV', col: 'WC_L', leak: 'WL_L', ostium: 'LHV_IVC' },
});
export const HV_ORDER = Object.freeze(['R', 'M', 'L']);
// A hepatic vein-to-vein (venovenous) collateral behind a wedged balloon (24 Dec 2026, Mohammad's card "Model it in the circuit"; wedgeLeak below). The balloon
// isolates `share` of the vein's own bed; the collateral, L mm long and d mm wide, drains it into the next hepatic vein by Poiseuille's law, mu Pa.s. Only
// d^4 / (L share) counts, so L and share are assumed (no source measures any of the three) and d is FITTED: the decompensated patient's wedge then shows the part of its
// gradient that severe shunts left in Ma 2020 (PMID 33261743: HVPG 8.27 against a portal gradient of 23.45). WEDGE_WAY: a vein's sinusoids, its own venules, the ways out
// that share those sinusoids, and the vein the collateral opens into.
export const WEDGE_LEAK = Object.freeze({ share: 0.5, L: 40, d: 1.85, mu: 0.0035 });
const WEDGE_WAY = Object.freeze({
  R: { sin: 'SIN_RR', own: 'POST_R_RHV', all: ['POST_R_RHV', 'POST_R_MHV', 'CAUD'], to: 'MHV' },
  M: { sin: 'SIN_RR', own: 'POST_R_MHV', all: ['POST_R_RHV', 'POST_R_MHV', 'CAUD'], to: 'RHV' },
  L: { sin: 'SIN_LL', own: 'POST_L_LHV', all: ['POST_L_LHV', 'POST_L_MHV'], to: 'MHV' },
});
export const HV_ACCESS = Object.freeze({ shut: 0.95, narrow: 0.5 });
// The reflex in decompensated cirrhosis. Three parts; only the first is scaled by the chronic vasodilation (`vaso`, 0 healthy to 1 at a
// splanchnic tone of 0.55, as mapSetOf and RESERVOIR.chrono):
// - `cardiac`: the arterial baroreflex's arm on the heart (its rate and force) weakens, to 1 - cardiac of healthy at full vasodilation.
//   Baroreflex sensitivity is a quarter of healthy controls' in cirrhosis (Møller 2007, Am J Physiol Heart 292:H2966, n 105: median 3.7
//   against 14.3 ms/mmHg), lower with the disease; as a fraction of the rate (RR about 700 ms at 85 bpm against 950 ms at 63) that is
//   about 0.37 of control for the whole cohort, less for Child C, so a decompensated arm of 0.1 to 0.25 (cardiac 0.75 to 0.9). With the
//   full arm a tap slowed the heart 2 bpm and a TIPS 5.7 (patients: -1, Luca 1994, Ruiz-del-Arbol 1997; +9.5, Huonker 1999, +2,
//   Colombato 1996), and any fall in the systemic resistance came back as output. The arm on the vessels is kept
//   whole: the forearm's answer to noradrenaline is normal in cirrhosis (Helmy 2000, Gastroenterology 118:565; its lower-body suction
//   response is smaller with refractory ascites, so this is a simplification). 0.9: 0.8 and 0.9 give the same rows within a few tenths,
//   and 0.9 keeps propranolol's portal fall inside its band. The cohort is alcoholic (autonomic neuropathy confounds it), and the scaling
//   by `vaso` carries it to non-cirrhotic portal hypertension without data of its own.
// - `iap`: a belly over intra-abdominal hypertension (`iapFrom`, 12 mmHg, the WSACS threshold, Kirkpatrick 2013, Intensive Care Med
//   39:1190: a definition only) drives the renin-angiotensin and sympathetic systems through the kidney's compressed veins and parenchyma,
//   as a fall in pressure does, by `iap` of the drive per mmHg above it, up to `iapCap` mmHg above it. In dogs a raised belly pressure
//   raises renin and aldosterone (Bloomfield 1997, J Trauma 42:997) and, held, the systemic pressure (Bloomfield 2000, Int J Obes 24:819).
//   In tense ascites renin and noradrenaline fall within the hour a tap takes the belly's pressure off (Luca 1994, Hepatology 20:30: PRA 19
//   to 6.8, noradrenaline 1749 to 1034, MAP 79 to 74, the output up 11 %, the rate unchanged); with a girdle holding the belly's pressure a
//   tap changes nothing and the resistance falls when the girdle is let down (Cabrera 2001, Gut 48:384), so the fall follows the pressure,
//   not the fluid. (Kravetz 1997, n 12, saw no significant change in MAP: the evidence on its size is split.) Ruiz-del-Arbol 1997 found the same fall in
//   pressure and resistance (1195 to 995) with no change in renin, aldosterone or noradrenaline at 1 h, and an arteriolar dilation they
//   could not explain by them; so this term is a lumped stand-in for two mechanisms, the hormones' withdrawal and that dilation. Unscaled by `vaso`: the link is seen outside cirrhosis.
//   Renin and the sympathetic drive saturate, so the excess is capped (`iapCap`, 8 mmHg, at a belly pressure of 20: with no cap 12 L of
//   ascites sat at a MAP of 101 and a tap took 12.6 off). FITTED to the three tap cohorts together, not one (0.04: -5.5 at 9 L; Luca -5 +/- 3,
//   n 10, Ruiz-del-Arbol -8, n 22, Kravetz not significant, n 12: weighted by n, with Kravetz's as 0, -5.1).
// - `stretch`: a stretched right atrium speeds the heart (the Bainbridge reflex, beats/min per mmHg of the atrium's transmural pressure above
//   the patient's own at rest, blood.fillRef), which in humans offsets the baroreflex's slowing when the central veins fill (Cui 2013, Am J
//   Physiol Heart 305:H378, indirect). After a TIPS the MAP rises and the rate does not fall: +9.5 with RA +5.9 at 5 min (Huonker), +2 with
//   +3.7 (Colombato), unchanged at 1 week (Busk 2018, n 25). The cohorts disagree on the rise. It is the heart's answer to a drive to speed it, so cirrhosis blunts it as it does the reflex's
//   (RESERVOIR.chrono), and the response is small and saturates (it is smallest when the rate is already high): at most `stretchCap` beats.
//   The TIPS-derived gain is the advanced cirrhosis end of the interpolation. The healthy end is Di Donato 1982's own measurement, 14 beats
//   over 9.1 mmHg of filling on a litre of dextran, read in beats as measured rather than rescaled to the patient's own resting rate (which
//   halved it at the model's 62 and left a litre SLOWING the healthy heart). The pressure and filling references are set when a preset is done
//   (blood.fillRef): an engine with no preset, or a snapshot from before it, has none and no stretch term.
export const REFLEX = { cardiac: 0.9, iap: 0.045, iapFrom: 12, iapCap: 8, stretch: 2.3, stretchCap: 15 };
// The hepatic artery takes a share of a drug's splanchnic vasoconstriction (HA_TONE.share, as a power of the drug's factor on the gut arterioles):
// the adenosine of the hepatic arterial buffer, washed out less as the portal flow falls, blunts the hepatic artery's answer to a constrictor
// (Lautt, Am J Physiol 1985 and later), so it constricts, but less than the mesenteric arterioles. With none (the buffer alone, before 5 Dec 2026)
// terlipressin in decompensated cirrhosis cut the portal flow 50 to 69 % with the portal venules reversed and the HVPG barely moved; with the
// whole (share 1) the portal flow fell no more than the HVPG and a bleeding patient's portal vein ran faster on it. share is FITTED to the one
// study that measured both in the same patients, Narahara 2005 (Jpn J Portal Hypertens 11:243, n = 10, 1 mg IV): HVPG -19.4 % and portal
// venous flow -32.5 %; 0.5 gives -18.5 % and -32.4 % in decompensated cirrhosis, -20 % in compensated cirrhosis and CSPH (Escorsell 1997: HVPG -16 %
// at 1 mg, -21 % at 2 mg; Jeong 2002, n = 31: -28 %, portal velocity -31 %). Mohammad's ruling, 5 Dec 2026: terlipressin follows Narahara.
// (It also narrows the hepatic artery for carvedilol, whose alpha-1 blockade should rather widen it: the drugs' arteriolar tone is one number, `spl`.)
export const HA_TONE = { share: 0.5 };
// The gut's (splanchnic) and the liver's arterioles keep their flow as tense ascites fills the belly. Once the belly's standing pressure closes the
// hepatic veins' outlets (DIA, ivcAtHepaticVeins) it lifts the pressure the whole portal bed drains into, and the gut's driving pressure falls by as
// much; left passive, the inflow fell 14 to 27 % from 6 to 12 L, and the HVPG and the PPG fell with it (independent review F1, 5 Dec 2026: up to 0.44
// and 0.83 mmHg), where the portal flow is unchanged 24 h after a large tap (Sagarad 1998, Dig Dis Sci 43:2470, n 11) and so is the hepatic blood flow
// one hour after (ICG: Luca 1994, Hepatology 20:30, n 5, 1326 to 1236 mL/min; Ruiz-del-Arbol 1997, Gastroenterology 113:579, n 22, 927 to 1013). The
// arterioles autoregulate: the lift is added back to their driving pressure (computeG: R x dp / (dp + lift)).
//   The lift is the outlets' outside pressure above the cava's, read against the patient's resting cava: the higher of the cava now and blood.ivcRef,
// the cava's pressure across the chest's as it follows the cava over `tau` while the patient is at rest and holds it through a bleed, the volume it
// leaves short, or a strain (followIvcRest), so a bleed or a strain that empties the cava does not enlarge it (independent review of 5 Dec 2026, F3:
// keyed to the cava's own pressure, a 2 L bleed with 9 L of ascites raised the gut's inflow 24 %). At rest it is the cava's own, whatever set the
// patient (a preset, a slider, a restored state: re-review of 5 Dec 2026). `tau` is a lag that keeps the reference continuous, not fitted: 30 s, the
// order of the gut's own autoregulation, which takes about a minute to settle (assumption). A high cava (right heart failure, constriction, an IVC web)
// holds the outlets open and gives none. It is the sinusoids' lift, which the belly raises more than the outlets: `wedge`, the wedged pressure's fall over
// the free pressure's with a tap, pooled by patients from the two studies that measured both, Luca 1994 (8.5 / 6.5 = 1.31, n 10) and Ruiz-del-Arbol
// 1997 (7.5 / 7.5 = 1.00, n 22): (10 x 1.31 + 22 x 1.00) / 32 = 1.10. Not fitted to the rule. It starts at about 5.5 to 7 L, so moderate ascites is as before. Not the kidney's or
// the limbs' arterioles (tone 'systemic'): a tense belly lowers the renal flow, and a tap restores it (Luca 1994: creatinine 1.0 to 0.8 within the hour).
// The belly's standing pressure reaches the chest (one belly-to-chest frame, step 1; design spike 6 Dec 2026, plans/pressure-frame/DESIGN.md): the calm pleural
// pressure rises by `share` of the belly's standing pressure above rest (5 mmHg), so a tense belly raises the right atrium's absolute pressure while
// it lowers its transmural one (less filling), and a tap does the reverse. Ruiz-del-Arbol 1997 (n 22, 8 L tap): RA 5.7 to 4.0 and wedge 7.7 to 5.8 at
// 1 h, which the authors put on "a decrease in intrathoracic pressure"; cardiac output +7.7 % (Luca 1994: +11 %). ICU series put abdomino-thoracic
// transmission at 20 to 80 % (WSACS, Kirkpatrick 2013; not yet in the literature folder), so 0.15 sits below that range: test/ascites-hvpg-rule bounds it
// (more share lowers the decompensated HVPG as the belly fills, against Luca 1994), and the full re-base revisits it. FITTED jointly with REFLEX.iap
// to the tap rows (tap.ra.1h.ruiz, tap.co, tap.map): 0.25 overshot the tense RA (7.1 against Ruiz's 5.7). Mohammad, 6 Dec 2026: "ok do that" (build
// the chest share at 0.15, refitted jointly with the reflex constant; the full belly re-base waits for the joint calibration). Refitted in the one
// belly-to-chest frame (re-base variant B, 6 Dec 2026) to 0.2, nearer the ICU series' 20 %: at 0.15 with the hiatus held open below the belly
// (FRAME.pcrit -2.5) the right atrium fell 0.16 mmHg from 6 to 8 L and a decompensated tap lowered the output (test/chest-share.mjs); 0.2 passes
// both, with test/ascites-hvpg-rule and test/belly-venous-return.
export const THORAX = { share: 0.2 };
export const BELLY_LIFT = { wedge: 1.10, tau: 30 };

// A study-only override. Never mutate the default drug table or the patient's
// ongoing prescription when constructing a separate acute endpoint.
const bolusPatch = (d) => ({ DRUGS: { terlipressin: { ...d, bolus: true } } });
const ivResistancePatch = (d) => {
  const sysIV = 1.649;
  return { DRUGS: { propranolol: { sys: sysIV, spl: sysIV * d.spl / d.sys } } };
};
// The drugs that lower the portal pressure within seconds (holdVarices: they do not regrade a varix until it has remodelled).
const VASO_DRUGS = ['propranolol', 'carvedilol', 'terlipressin', 'octreotide'];
const STRAIN_RISE = 1.5, STRAIN_FALL = 1.5, STRAIN_MAX = 30;   // (seconds: a strain builds, lets go and is held at most this long)
// (Tcrit 150 → 170 with the IVC-to-atrium gap, topology.js CAVAL_GAP: the portal pressures rest 1.5 mmHg higher, and the tear point keeps the wall a cirrhotic varix has at
// HVPG 12 at the bleed cut, test/bleed-wall.mjs.)
export const VARIX = { Tcrit: 170, r0Healthy: 1.0, rMax: 6.0, w0: 1.0, open: 7.0, k: 0.35, kBlocked: 0.4, kGV: 0.4, openGV: 5.0, mature: 0.3, tauRegress: 60, tauCut: 90, tauFall: 45, tauReopen: 8 };
// (tauRegress: days for a held grade size to remodel to the varix now, holdVarices; tauCut: days for the esophageal varices to shrink once a Warren shunt has cut their feeder, varixTarget.)
// (tauFall: the time constant, in days of the disease clock, of the FALL of a varix's resting size. The size the pressure sets still
// rises at once (a bleed's surge, a meal, a Valsalva strain, a worse scar), but a fall in the pressure, from a drug, a TIPS or a cured
// cause, lets the wall remodel back over weeks: a first-order lag, slow.vRest, applied in varixTarget and stepped in slowStep with
// exp(-days / tauFall), so it does not depend on the size of the time step. Banding, BRTO and coils do not wait for it: they close the
// varix rather than relieve its pressure.)
/** Seconds the tube's gastric balloon must press on the tear before the bleed counts as stopped: a little over the 2.4 s it takes the tube to go
 *  in and the balloon to fill and be drawn up on screen (balloon-eso.js BALLOON_MS; tests/tamponade-bleed.test.js holds the two together). */
export const BALLOON_SEAL_S = 3;
/** Rupture hazard per day as a function of T/Tcrit (§7.5). */
const ruptureHazardPerDay = (x) => (x <= 1 ? 0 : 0.01 * Math.pow((x - 1) / 0.25, 3));
// regressExtra: days added to a remodelled collateral's shrink-back with advanced cirrhosis (RELAX.advLow to advHigh, as the spleen and the vasodilation),
// so 120 days in a compensated liver and 840 in a decompensated one (Mohammad's OK, 26 Nov 2026). The shunts of advanced cirrhosis stay open long after
// the pressure behind them falls (they persist after a TIPS and after a transplant), and a beta-blocker's fall in HVPG holds for months: carvedilol 19.3 %
// at 90 days (Hobolth 2012, PMID 22401315), 19 % long term (Banares 2002, PMID 12447861); with a 120-day shrink-back the decompensated patient's 20.8 %
// fell to 13.6 % by 3 months as the shunts closed and the blood went back through the liver. No source measures how fast a collateral shrinks; a model choice.
const COLLATERAL = { open: 7.5, span: 14, tauGrow: 50, tauRegress: 120, regressExtra: 720, acute: 0,
  acuteClot: 0.15 };   // acute: a clotted portal trunk opens the small pre-existing bypass veins this far (PV about 30 mmHg, not 46)
// The caudate lobe in hepatic venous outflow block (Budd-Chiari). Its short veins open straight into the cava below the hepatic veins' ostia, so when the three
// hepatic veins are shut it drains the liver alone and hypertrophies as the rest atrophies (caudate enlargement in about 50 to 75 % of Budd-Chiari). What drives
// it is its veins' share of all the blood leaving the liver's tissue (forward through the hepatic and caudate veins, or back through the portal vein when a shunt
// below the liver drains it that way), never the flow's own size: a congested liver whose veins are all open (an IVC web, a failing heart) grows none, and a
// portocaval, mesocaval or DIPS shunt that drains the liver again lets it shrink back ("after a successful shunt procedure the caudate lobe may return to its
// previous volume", Tilanus 1995). The enlarged lobe dents the retrohepatic cava behind it (topology.js CAUDATE_ON_IVC); on that stretch the narrower of the
// dent and the vein's own collapse under the belly governs (computeG), so where tense ascites has already flattened the cava the dent adds nothing. How much it
// matters is the evidence's: with the hepatic veins alone blocked the caval pressure is 4 to 12 mmHg and the caudate's compression is of no haemodynamic
// relevance unless it closes more than 75 % of the diameter (Tilanus, Br J Surg 1995;82:1023); in Orloff's 51 such patients the IVC was 62 to 160 mm saline
// (4.6 to 11.8 mmHg), "moderately compressed" by the caudate, "usually not clinically significant". So the lumbar-azygos route (C9) is the caval block's (an
// IVC web, a caval clot), and opens here only with severe compression (test/caudate-ivc.mjs pins both ends; Mohammad's ruling, 5 Dec 2026).
// - share at rest: the topology's own (0.8 of 25 mL/s, 3 %); target size = 1 + grow x the share's rise toward all of it.
// - grow: the lobe's volume at full takeover, times its own (a model choice: no volumetry was read; 2.5 times).
// - squeeze: the share of the cava's front-to-back diameter the lobe takes at full growth, set to Orloff's "moderate" (0.5); the dent deepens as the lobe's
//   thickness, the cube root of its volume. The dented stretch keeps its wall's perimeter (an ellipse, Poiseuille: flattenedR).
// - tauGrow, tauRegress: days (a model choice, of the order of the liver's regrowth after resection; 30 days to grow, 90 to shrink back).
// - mu: the blood's viscosity at the engine's own hematocrit, Pa.s (3.5 mPa.s, a physiology text's whole-blood figure); the dent's resistance is the dented
//   stretch's Poiseuille resistance, added to the vein's calibrated one, so how much a dent matters is the vein's own geometry's, not a multiple of the
//   lumped IVC's calibrated drop (which a multiple made matter from about 55 % of the diameter, where the evidence gives 75 %; independent review, 5 Dec 2026).
export const CAUDATE = { grow: 1.5, squeeze: 0.5, tauGrow: 30, tauRegress: 90, mu: 0.0035 };
/** The resistance of a round vein flattened to an ellipse whose short axis is beta of its round diameter, its wall's perimeter kept (Ramanujan's perimeter),
 *  over the round vein's: Poiseuille in an ellipse of semi-axes a and b, (a^2 + b^2) / (2 a^3 b^3) for a unit round radius. 1 at beta 1; 3.2 at 0.5, 22 at 0.25. */
export function flattenedR(beta) {
  if (!(beta < 1)) return 1;
  const b = Math.max(beta, 0.02), per = (a) => 3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b));
  let lo = 1, hi = 1.6;   // (the long semi-axis: per() rises with it, and 2 is the round vein's perimeter over pi)
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (per(m) < 2) lo = m; else hi = m; }
  const a = (lo + hi) / 2;
  return (a * a + b * b) / (2 * a * a * a * b * b * b);
}
/** The portal trunk's occlusion (a clot or a narrowing, 0 to 1) over which the pre-existing bypass veins open, from none to COLLATERAL.acuteClot. */
const CLOT_OPEN = [0.4, 0.8];
// (The stents' hydraulics, the TIPS, the DIPS and a drawn stent, live in stent-geom.js: stentConductance below.)
/** mmHg of hepatic venous rise the sinusoids still dilate with (a tense belly, a little fluid); only a congested outflow beyond it is taken off. */
const CONGESTED_FROM = 4;
/** The cirrhosis slider (0 to 1) from which the sinusoids no longer swell with congestion at all: a healthy liver's congested sinusoids do (congestive hepatopathy), a scarred one's do not, in between by degrees. */
const SCARRED_FROM = 0.3;
/** The part of a hepatic venous rise that is congestion: nothing under CONGESTED_FROM, then all of it from twice that, by a smooth step (no kink for the solver). */
const congestedRise = (rise) => { const x = Math.min(1, Math.max(0, (rise - CONGESTED_FROM) / CONGESTED_FROM)); return rise * x * x * (3 - 2 * x); };
// A stent's conductance from its geometry (stent-geom.js stentParts: the tract, the wall, the device's entrance and exit, the waist's jet and
// inlet; the one calculation the Doppler, the figure and the cards read too). With no geometry set it is the stent the model always had.
const PARTS = { tract: 0, wall: 0, waistWall: 0, entry: 0, jet: 0, inlet: 0, jetEnd: 0, jetWaist: 0, wallEnd: 0, wallWaist: 0, total: 0 };   // alloc-rare: made once (computeG's parts, read at once)
const GEOM = { len: 0, waist: 0, trans: 0, red: 0 };   // alloc-rare: made once (computeG's geometry, read at once)
const stentConductance = (kind, d, q, visc, s, p, id) => 1 / stentParts(kind, d, q, visc, s, geomOf(p, id, kind, GEOM), PARTS, END_U[endSiteOf(p, id)]).total;
const BLOOD_BASE = 5000, HCT_BASE = 0.42;
const PREGNANCY_HCT = HCT_BASE * 0.7;
// Pregnancy volume already moved by the vessel ramp. Match addVolume's
// silent plasma accounting without putting the volume into the veins twice.
function bookPregnancy(blood, mL) {
  blood.preg = (blood.preg || 0) + mL;
  blood.ref = (blood.ref ?? BLOOD_BASE) + mL;
  blood.rbc += mL * PREGNANCY_HCT;
  if (blood.own != null) blood.own += mL * PREGNANCY_HCT;
}
const BLEED_FLOOR = 0.6;   // the share of the reference blood volume an instant loss (hemorrhage) leaves the patient: see hemorrhage
/** The blood volume (mL) the salt and water a patient gives up (retain, negative) cannot take them below: BLEED_FLOOR (Mohammad's pick for a bleed) of the healthy 5,000 mL, a number that
 *  does not move with the patient's own reference (it moves with every silent change, so a floor on it would let two removals go lower than one). And the volume the patient
 *  cannot be given past, retain's ceiling: twice the healthy volume, a bound with no source figure (from there the model reads a right atrium over 100 mmHg), as renalToneOf's. */
export const VOLUME_FLOOR = BLEED_FLOOR * BLOOD_BASE, VOLUME_CEIL = 2 * BLOOD_BASE;
const TWIN_DRIFT = 0.02;   // mmHg: how far the live HVPG or FHVP may move from where a settled twin was read before it is settled again (_twinRead)
// How long the volumes a hidden relaxation moved take to come across to the live model (s): the worker's tick.
const CARRY_S = 0.033;
// The beat's pause (s): a gap in the beat longer than this ends it. lvEject starts the next beat afresh, and the blood the lungs and the
// ventricle held (lv.vp, lv.vv) goes back into the circulation first (lvRelease). Kept, it leaked: each restart begins mid-beat and ejects blood
// the ventricle never filled, so the store went a few mL further below zero at every pause while the veins held that blood, and bloodVolume
// (which counts the store) read nothing wrong. A history's daily live look paused the beat once a day: the right atrium of a portal vein
// thrombosis climbed from 2.7 to 11 mmHg in two months, with the ascites it pushed out (Mohammad, 26 Nov 2026; test/beat-pause.mjs).
const BEAT_GAP_S = 0.5;
// Albumin given (an infusion, with a large tap) is grams added to the plasma (albumin.js), and it wears off as the albumin is catabolized there: the
// pool's fractional catabolism gives the half-life of about 19 days (Peters, All About Albumin, 1996). It replaces the g/dL rule that wore off on its
// own clock (ALB_GIVEN, 26 Nov 2026), retired with the kidney's landing.
// Anticoagulation does not dissolve a clot: it lets the body's own fibrinolysis clear what is still fresh (and stops a clot extending, which the engine does not
// model: no clot here grows by itself). A clot organizes (fibroblasts and collagen grow into it over weeks), and an organized clot is a scar that neither
// heparin nor warfarin removes (Orloff 2000, Budd-Chiari: "There is no evidence that the use of either heparin or warfarin produces dissolution of established
// thrombosis"). So the engine keeps, for every clot, the share of it still fresh (slow.clotFresh, in the clot's own units of occlusion, 0 to 1). Clot laid
// down since the last day step (the clot parameter rose: a preset's clot, one drawn or added at the bedside) is fresh; the fresh part organizes with the
// e-folding `organizeDays`, on anticoagulation or off; on anticoagulation the fresh part is also cleared at the vein's own rate, k = share / (1 − share) / τ,
// so a clot anticoagulated from its first day (a preset's day 0 is the day of diagnosis) loses `share` of itself and then no more. Plessier 2010 (acute
// non-cirrhotic PVT, anticoagulated at diagnosis, p 213): recanalized at a year, the portal vein or both its branches 38 % (none after the sixth month on
// treatment), the splenic vein 54 %, the superior mesenteric vein 61 % (`shareAt`); none of the four started 34 to 76 days after diagnosis recanalized
// the portal vein; Baveno VIII 9.6, "recanalisation correlates with early initiation of anticoagulation". A vein without its own figure (the hepatic veins, a
// stent) takes the portal vein's. The model is one typical patient, so a fresh total portal clot falls to the cohort's mean lumen, 1 − 0.38 = 0.62 occlusion,
// in about two months (the fresh part's e-folding, 1 / (k + 1/τ), 13 days), and a clot a preset has carried for 60 days or more (Budd-Chiari, chronic PVT,
// splenic vein thrombosis) has under 6 % of itself fresh and loses under 3 % of its occlusion. It was 0.006 a day off every clot, fresh or old: all three
// hepatic veins of the Budd-Chiari preset reopened in 167 days and its 7.5 L of ascites went (Mohammad, 6 Dec 2026; test/anticoag-clot.mjs).
// (organizeDays 21: a model choice inside the evidence: venous thrombus organizes over 2 to 4 weeks, and Plessier's late starters (34 to 76 days after diagnosis)
// recanalized none: started on day 34 a total portal clot loses 0.08 of its occlusion, on day 76 0.01; at 30 days the day-34 start lost 0.12. What it leaves
// out (concession clot-lysis-scope): Plessier found no difference between heparin started 7 or 7 to 30 days after the first symptoms (before the model's
// day 0); the splenic and mesenteric veins went on recanalizing after six months; in cirrhosis recanalization is more frequent and a partial clot can clear
// without anticoagulation.)
export const CLOT_LYSIS = Object.freeze({ organizeDays: 21, share: 0.38, shareAt: Object.freeze({ SV_CONF: 0.54, SV_MID: 0.54, SMV_CONF: 0.61 }) });
/** The rate (per day) anticoagulation clears vein `id`'s fresh clot at: the one that clears its `share` of a clot treated from its first day (CLOT_LYSIS). */
export const clotLysisPerDay = (id) => { const sh = CLOT_LYSIS.shareAt[id] ?? CLOT_LYSIS.share; return sh / (1 - sh) / CLOT_LYSIS.organizeDays; };
// A vein whose flow its upstream pressure alone sets (past its choke, or collapsed at its outlet: physiology.js veinFlow) is solved as a waterfall, its
// flow drawn from the upstream node against the pressure outside, while its inlet is more than WF_INLET mmHg above that pressure. Below it the inlet is
// itself closing and the flow is small: the vein is solved as a conductance across both ends that carries the same flow.
const WF_INLET = 0.5;
// (A vein's choke as its inlet pressure changes, for each vein's references and stiffness, one table for every engine: physiology.js ChokeTable.)
const CHOKES = new Map();
const chokeTable = (refUp, refDn, kd) => {
  const key = `${refUp}/${refDn}/${kd}`;
  let t = CHOKES.get(key);
  if (!t) CHOKES.set(key, (t = new ChokeTable(refUp, refDn, kd)));
  return t;
};
// A live change's numbers (a narrowing, a stent's width, a leak) ease in with this time constant (s) of model time, so a
// slider that sends a new value every frame moves the model, and every Doppler trace, without a step at each frame.
export const PARAM_EASE_S = 0.15;
// Numbers that are choices, not amounts: they change at once.
const NO_EASE = new Set(['seed', 'splenicRx', 'catheter']);
const STENT_SWITCH = ['tips', 'dips'];   // (the stents whose switch opens and closes through their width: easeParams)
// (The surgical shunts, a switch each: put in or taken out, the shunt opens or closes through a share of its conductance, and the veins it ties off close or open with it
// (engine review L4, 3 Dec 2026: they and the learner's own stents came in and went in one step, where the TIPS eases; Mohammad, 16 Nov: nothing pops).)
const SURGICAL_SWITCH = ['portocaval', 'mesocaval', 'dsrs', 'rex'];
// The value a number missing from params stands for while it eases: 0, or a stent geometry's default length (stent-geom.js geomDefault).
const GEOM_D = { len: 0, waist: 0, trans: 0, red: 0 };   // alloc-rare: made once (missingAs's default, read at once)
const missingAs = (path, k) => {
  // (a stent of the learner's own put in or taken out opens or closes through its width, from or to STENT_CLOSED_D, as a TIPS does)
  if (path.length === 1 && path[0] === 'customShunts') return STENT_CLOSED_D;
  if (path.length !== 2 || path[0] !== 'stentGeom') return 0;
  const e = EDGES.find((x) => x.id === path[1]), kind = kindOf(e);
  return kind ? geomDefault(kind, GEOM_D)[k] ?? 0 : 0;
};
/** The hepatic arterial buffer's extra answer to a portal inflow wholly lost (see the buffer, step): times the habr, at a full loss, over the linear term. */
// A quiet step's conductances are taken again at the halfway pressures while its solved pressures move by more than PICARD_TOL mmHg, PICARD_MAX solves at most (stepOnce).
const PICARD_TOL = 0.01, PICARD_MAX = 6;
// The IVC-to-atrium gap (topology.js CAVAL_GAP) is a drop the cohorts measured as a MEAN: FHVP − RA, each read as a pressure averaged over beats and breaths.
// Lumped into the cava's resistance it held the mean but tripled the resistance between the atrium and the hepatic veins (IVCS_RA 0.008 → 0.034 mmHg·s/mL),
// and with the suprahepatic cava's compliance that is a low-pass of time constant 0.1 s, longer than the atrial kick: the healthy right hepatic vein lost its
// a-wave reversal (min velocity −7.6 → −0.2 cm/s, S 40 → 28) and read biphasic where every healthy liver reads triphasic (Mohammad, 6 Dec 2026, "Restore the
// triphasic hepatic vein Doppler"). So the gap rides the mean flow: on a live step an edge that carries it drops gapR × the flow averaged over GAP_TAU seconds
// (a few beats, so the beat and most of the breath pass through it), and its lumen alone carries the instant's flow. On a quiet step the flow is its own mean and
// the gap is the resistance it was, so every settled reading is what it was. test/caval-gap.mjs (the mean gap), test/hv-triphasic.mjs (the a wave).
// (It is a mean-flow drop, not a lumen: within a beat the cava's flow can turn back toward the liver while the cava's pressure still sits above the atrium's by
// less than the gap, as it does at the a wave (about 14 % of the healthy beat). Read the instant's drive across such an edge as ΔP − gapOff, gapGl its
// conductance, never ΔP alone. In circuit terms the gap is its resistance with a compliance of GAP_TAU / gapR in parallel: passive, and stable.)
export const GAP_TAU = 3;
// (A solve whose pressures moved more than PICARD_SHRINK of the solve before's halves its damping, down to PICARD_ALPHA_MIN of the way.)
const PICARD_SHRINK = 0.7, PICARD_ALPHA_MIN = 1 / 16;
// A step is a swing when its pressures' change points back along the step before's: their cosine below -SWING_COS.
const SWING_COS = 0.5;
const SHARE_E = { shunted: 0, stentQ: 0, sinusoid: 0, share: 0 };   // alloc-rare: made once (slowStep reads its share at once)
export const HABR_FULL = 1.0;
// The buffer's last part is eased (16 Dec 2026, his pick B on the review's ENG-05; test/tips-width-monotone.mjs). `loss` is the fraction of the healthy portal inflow gone, and once the stent
// has taken all of it the flow into the liver turns back: the loss then runs past 1 by the reversed flow over the healthy inflow. The old loss stopped at 1 where the inflow reached zero, so
// the eighth-power term climbed from 0.5 to 1 across a stent only 0.05 mm wider and the arterial blood it let into the sinusoids lifted the portal gradient 0.2 to 0.4 mmHg while the wider stent
// lowered it (15 of 20 presets; csph 8.77 to 9.11 mmHg from 6.15 to 6.25 mm). Above HABR_KNEE the loss now bends to 1 smoothly, with its slope falling to zero at 2 - HABR_KNEE (a quadratic: no
// kink), so the gain reaches its full value only as the flow reverses (about a fifth of the healthy inflow), not where it stops. Up to the knee the loss is exactly as it was (the partial
// losses of a drug, a narrow stent), and from 2 - HABR_KNEE on it is exactly 1: a 8 to 12 mm stent's artery (Patel 2001, Foshager 1995, Ferral 1993; the HABR_FULL note) is unchanged.
export const HABR_KNEE = 0.8;
/** The portal-blood loss the buffer reads, from x = the healthy inflow less the (signed) inflow, over the healthy inflow: x up to HABR_KNEE as it is, then eased to 1 (see HABR_KNEE). */
export function bufferLoss(x) {
  if (!(x > 0)) return 0;
  if (x <= HABR_KNEE) return x;
  if (x >= 2 - HABR_KNEE) return 1;
  const d = x - HABR_KNEE;
  return x - (d * d) / (4 * (1 - HABR_KNEE));
}
/** The share of the way a first-order lag of time constant tau closes in t (the exact exponential, never the Euler step min(1, t / tau)): so a long step and many short ones
 *  agree, on every slow process of the disease clock (engine review L2, 3 Dec 2026: eight of them stepped by Euler, the rest exactly). */
export const lag = (t, tau) => 1 - Math.exp(-t / tau);
const HR_REST = 60;   // resting heart rate (/min); the contractility reference is scaled to it so cardiac output is unchanged
// Reference sigmoid slope in mL/beat/mmHg (constant rate and force, open inlet).
// Levine et al. 1991, PMID 1884438, measured 2.7 mL/beat/mmHg in nonathletes
// against wedge pressure. Using RA pressure increments as a proxy is a model
// assumption. Use one adult compliance for all patients (Andreu et al. 2002,
// PMID 11867179, controls 1.33 mL/mmHg/kg, assumed 70 kg). It sets the volume
// scale for a rise by one sigmoid width, never a limit on measured pressure.
const REST_FILL = 1 / (1 + Math.exp((HEART.P50 - 3) / HEART.s));
const REST_SV_GAIN = 60 / HR_REST * HEART.Qmax * REST_FILL * (1 - REST_FILL) / HEART.s;
const FILL_VOLUME_SCALE = 1.33 * 70 * HEART.s;
const FILL_SLOPE_RATIO = 2.7 / REST_SV_GAIN;
const PERICARDIAL_FILL = 0.6;   // constriction limits diastolic filling: the heart's pump capacity falls by this share at full constraint (as the tricuspid term below; 13 Nov 2026, constrictive pericarditis reaches RA 15+ with a low-normal output)
// Compensation for blood loss, calibrated to the ATLS hemorrhage classes (ATLS 10th ed., 2018): under 15 % lost the
// vital signs barely change, 15–30 % raises the heart rate with the pressure held, 30–40 % brings hypotension, and over
// 40 % is severe shock. Two reflexes the arterial baroreflex alone misses:
// - the venous reservoir: sympathetic venoconstriction (mostly splanchnic and skin veins) moves unstressed blood into
//   the stressed volume, so most of a moderate loss is made up from it (Gelman 2008, Anesthesiology 108:735);
//   k: share of the deficit refilled, max: reservoir limit (mL), tau: seconds; cirrhotic vasoplegia (vascular
//   hyporeactivity to vasoconstrictors) blunts it by up to `cirr`;
// - the volume afferent (cardiopulmonary receptors and the narrowing pulse pressure): drives the sympathetic tone
//   per fraction of the patient's own volume lost, before the mean pressure falls. Halved from 1.5 on 25 Dec (his ruling): the
//   volunteer studies (Johnson 2014, Tomo 2021) rise less than the ATLS classes the first value was fitted to.
export const RESERVOIR = { k: 0.72, max: 1700, tau: 20, cirr: 0.5, afferent: 0.5, chrono: 0.4 };
// Extra venous capacitance of cirrhosis, mL per mmHg of rising filling pressure at full splanchnic vasodilation; it grows with the square of the vasodilation.
// Fitted jointly, 21 Dec 2026, to Umgelter 2008, Hadengue 1992 and Andreu 2002 at an assumed 70 kg (validation/EVIDENCE.md, "Venous capacitance in cirrhosis").
const VENOUS_RESERVE_C = 90;
// Seconds over which the filling pressure a load is judged against (blood.loadRef) follows the atrium while the volume is the patient's own.
const LOAD_REF_TAU = 30;
// mL of ascites within which a snapshot's outside pressures are the saved engine's own (restore): a step moves it far less, a blend or an edit far more.
const EXT_ASC_OWN = 1;
// How fast the spleen and the splanchnic vasodilation RELAX when the portal pressure falls (a TIPS, a shunt, a drug), in days of the
// disease clock (doc 4.3, 8 Nov 2026). Both build up quickly (spleen 45 days, vasodilation 30) and let go at that pace without
// advanced cirrhosis (a Rex bypass, an anticoagulated portal vein clot, a presinusoidal block, a compensated liver). With advanced
// cirrhosis (`advanced` below: 0 at a scar of 0.6, 1 from 0.85) the spleen is fibrocongestive, with hyperplastic red pulp that does not
// shrink back as the pressure falls, and the vasodilation is kept up by the portosystemic shunting and the liver disease, not by the
// portal pressure alone. So after a TIPS the platelets rise only modestly over months, and the heart rate and cardiac output do not drop
// to a healthy patient's within weeks (they did: 70 to 56 beats/min and 6.7 to 5.1 L/min in 60 days in ten-years). The fall's time
// constant is `base + advanced * extra`. These are model choices with no source figure, tuned to relax plausibly. Only the tone is
// held here: the plasma volume is the kidney's (kidney.js), which keeps or lets go of sodium on its own lagged drive.
// Partial splenic artery embolization infarcts a share of the spleen's tissue (about 50 to 70 % of its volume is the usual aim) and the dead tissue is absorbed over weeks:
// the length shrinks by the cube root of what is left and the platelets, which the spleen was pooling, climb with it (play-test, 16 Nov 2026: "embolization does not
// change the spleen"). It moves on the disease clock like every other change of an organ's size, so it shows in a time-lapse, not in the first minute at the bedside.
export const SPLEEN_INFARCT = { share: 0.6, tauDays: 14 };
// A large spleen carries more blood. Its arterial bed and its venules grow with the organ, so the splenic artery's resistance and the red pulp's outflow
// resistance fall as (length / past) ^ power: nothing up to 13 cm, 1.4 times the bed at 18.5 cm. Until 23 Dec 2026 the spleen kept a healthy bed at
// every size, so its inflow was 27 % of the splanchnic inflow in every patient (0.46 L/min in decompensated cirrhosis) and closing the splenic artery lowered the portal
// pressure gradient 9 %. Flow MRI measures 0.94 L/min in the splenic artery in cirrhosis with portosystemic shunting against 0.87 in the superior mesenteric
// artery (Brunsing 2021, J Magn Reson Imaging 53:1410, table 4), Doppler 708 mL/min in the splenic vein (Nishida 1987, Hepatology 7:442), and a balloon in
// the splenic artery lowers the gradient by a median 20 %, more the larger the spleen (Luca 2006, Liver Transpl 12:1237). power is fitted to the MRI flow
// (decompensated cirrhosis 0.92 L/min) and checked against the occlusion (validation rows spleen.*). The flow rises less than the volume (length cubed).
// The spleen takes that flow out of the same splanchnic inflow: the hyperdynamic inflow was fitted as a total (cardiac output, azygos flow, the portal flow
// after a TIPS, the drugs' responses: rows Mohammad has bound), so the gut's arterioles give up the conductance the spleen's bed gains (SPLEEN_TO_GUT, the healthy
// spleen's inflow over the gut's), as far as there is vasodilation to give up: at most the chronic splanchnic tone to the power -give, so nothing with no
// vasodilation (a splenic vein clot enlarges the spleen and the gut keeps its inflow). give is a model choice: at 1, exactly a healthy gut's tone, the limit
// cut in on carvedilol, where the tone recovers before the spleen shrinks, and a bound row left its interval. Added to the total instead, six bound rows did.
// The superior mesenteric artery then reads 0.60 L/min in decompensated cirrhosis, a healthy gut's, under Brunsing's 0.87 and near Nishida's mesenteric
// vein (475 mL/min): an open miss, row spleen.flow.sma.shunting.brunsing.
// A bed's venules carry its share as its arterioles do (computeG, bedVeinE), the gut's as the spleen's. With the gut's arterioles alone narrowed its capillary
// pressure fell 1 mmHg, the gut made less lymph, and the decompensated patient held less ascites and a higher output (the full tier, 24 Dec 2026: untreated
// ascites 5.99 L under its 6 L bar, the gastric varix patient's output after a TIPS 6.1 % under untreated against Mohammad's 5 %). And the grown spleen
// holds as much more blood as its bed is larger (liverStiff): a larger bed with a healthy spleen's reservoir passed the splenic artery's pulse into the
// portal vein, whose beat then grew as the liver stiffened (test/portal-beat-cirrhosis.mjs).
// 25 Dec 2026 (his card "Fix the gut-to-spleen split", option A): the healthy splenic limb carries 7 of the 15 mL/s the gut, spleen, stomach and colon share, not 5
// (topology.js), so a healthy spleen reads 0.42 L/min against 0.44 on flow MRI (Brunsing table 4, controls) and the bed law was fitted again. past is where the
// bed starts to grow: in cirrhosis without portosystemic shunts the splenic artery carried a control's flow (0.38 against 0.44 L/min, p = 0.11, same table), so the
// compensated patient's 12.9 cm spleen keeps a healthy bed; power then holds the decompensated spleen at 0.94 L/min (it was from 11 cm at power 1.3 on the old split).
// from stays the healthy spleen's length, which the liver's share of tone counts volumes from (SPLEEN_TONE, spleenTone). The flows named above are those of
// 23 Dec; on this split the decompensated mesenteric artery reads 0.56 L/min, still the open miss.
export const SPLEEN_BED = { from: 11, past: 13, power: 1, give: 1.5 };
// An enlarged spleen also raises the cirrhotic liver's own resistance, and taking it out of the circulation lowers it: after laparoscopic splenectomy the portal
// vascular resistance fell 21 % with the HVPG 25 % down, and endothelin-1 fell in peripheral and hepatic venous blood (Kawanaka 2014, Br J Surg 101:1585, 59
// patients, HVPG in 18); right after partial embolization the HVPG fell 22 % (Ishikawa 2021, J Gastroenterol 56:382, 68 patients) with the portal flow 16 % down
// (the same unit, Intern Med 60:1331), more than the lost inflow gives, and the response followed the volume of spleen left perfused. So the cirrhotic rise of the
// sinusoids' resistance carries a share for the perfused spleen above a healthy one's volume: perVolume of it for each healthy spleen's volume of extra spleen
// (volume as the length cubed), counted up to upTo extra volumes, the spleens those cohorts had (about 540 to 690 mL). A patient's settings hold that share
// already, so nothing moves until a share of the spleen is embolized (SPLEEN_INFARCT.share, at once: the tissue stops being perfused) or the spleen is out
// (spleenTone). Fitted to Kawanaka's 25 % at 8 days (CSPH: HVPG 25 % down, the sinusoids' cirrhotic resistance 21 %; the lost inflow alone gives 15 %); his ruling,
// 23 Dec 2026, card "Grow flow and relax the liver".
export const SPLEEN_TONE = { perVolume: 0.14, upTo: 3 };
// A tied splenic artery does not leave the spleen without blood: the short gastric, left gastroepiploic and dorsal pancreatic arteries feed it past the tie. With a balloon
// in the artery the pressure beyond it fell only 43 % (range 22 to 59) while the portal pressure gradient fell 18 % within minutes (Luca 2006, Liver Transpl 12:1237, table 2);
// after ligation the splenic tissue flow fell 57 % (Sato 2001, Hepatogastroenterology 48:831) and with a balloon the splenic vein's flow fell 66 % (Nishida 1987, Hepatology
// 7:442). R is the artery's resistance with the tie on, fitted to the flow left (38 % in CSPH and 40 % in decompensated cirrhosis). left is the share of the spleen still
// perfused, that same flow, which the liver's share of tone reads (SPLEEN_TONE, spleenTone): the gradient then falls 18 % in decompensated cirrhosis and 20 % in CSPH,
// Luca's mean and median (read while left was chosen: a calibration row). Until 1 Jan 2027 the tie shut the artery as splenectomy does (x 80, 1 % of the flow left) with no relief;
// his card of that day, "Fix the model, then offer it". The collaterals do not grow with time here: no study gives a rate.
export const SPLENIC_TIE = { R: 3, left: 0.38 };
// What drives the hyperdynamic circulation (the chronic splanchnic and systemic vasodilation and the plasma expansion, slowStep): the larger
// of the portal hypertension, (PPG − 6) / 14, and the share of the liver-bound blood that bypasses the liver (shunt-share.js). The gradient
// starts it (shear and stretch in the splanchnic vessels release nitric oxide); the shunting keeps it up, because the gut's vasodilators
// (nitric oxide, glucagon, endotoxin) reach the systemic circulation without passing the liver (Groszmann, Hepatology 1994; Iwakiri &
// Groszmann, Hepatology 2006). With the gradient alone as the drive, a TIPS (PPG 18 to 8, shunt share 0.57 to 0.87 in decompensated
// cirrhosis) relaxed the vasodilation and took the plasma volume back over weeks, so the cardiac output FELL 11 % by 2 months, where
// patients' rises: cardiac index +18 % at 2 months (Colombato 1996, n 15), cardiac output +17 % at 1 month (Quiroga 1995, n 16), with the
// systemic resistance falling further. The shunting drives from `shareFrom` of the liver-bound blood (no drive below it) to the full drive
// when all of it bypasses the liver, as a PPG of 20 is. shareFrom 0.3 is a model choice (independent review, 5 Dec 2026): from 0 a splenic
// vein clot at PPG 3.7 (share 0.22) turned hyperdynamic, and after a TIPS the kept plasma volume refilled a trace of ascites for years.
export const HYPERDYNAMIC = { shareFrom: 0.3 };
export const RELAX = { spleenBase: 45, spleenExtra: 165, toneBase: 30, toneExtra: 60, advLow: 0.6, advHigh: 0.85 };
// Lymph formation, its capacity and the belly's small brake: lymph.js (LYMPH, tissueP, gutTissueP, sinusoidPull, hepLymphOf), shared with the fluid card.
// The peritoneum takes ascites back (slow.ascites > 0): through the diaphragm's lymphatics and the peritoneal capillaries, up to `bulk` mL/min
// as the first liters spread over it (`bulkL` per mL), and more as the belly's pressure rises (`kIap` per mmHg above rest), which drives
// that uptake. With diuretics the kidneys draw more back (`water`, up to `waterMax`). Tense ascites settles where the take-back meets
// the overflow.
// ceil (mL/min, with the kidney): the peritoneum takes back no more than Shear 1970 measured at most, 930 mL in 24 h (NEJM 282:1391, PMID 4910836:
// the largest absorption in patients with ascites); the take-back saturates toward it (ceil·tanh(raw/ceil)). Without it the take-back ran 1.7 L/day at
// 3 L and 4.0 at 9 L, and with the kidney's books closed a TIPS emptied the belly in a week (kidney spike, 6 Dec 2026). Exported for the joint fit.
// Diuretics act on the kidney (kidney.js), not on the peritoneum: the peritoneum's own diuretic draw (PERIT.water, up to 0.9 mL/min) is retired with
// the kidney's landing (6 Dec 2026), as are the fixed urinary sodium that capped the refill (ASC_FILL) and the 45-day hold of the overflow (ASC_HOLD,
// now the kidney's lagged drive, KID.tauH). The belly fills by the Starling balance; the water and sodium it takes come out of the plasma and the
// interstitium (kidney.js kidneyDay), and the kidney decides how much the body keeps.
/** The most a day's sub-step of the belly may move, mL (slowStep: a numerical device, not a ceiling on the fill). */
export const ASC_SUB_ML = 250;
/** A dry belly whose lymph made is within this share of what the lymphatics carry is stepped in quarter days like a filling one (slowStep): the overflow can begin inside the day. */
const ASC_NEAR_CAP = 0.75;

// Crystalloid distribution. The bag stores its eventual 25% vascular share.
// Excess is the remaining transient plasma expansion, in actual mL. The
// 0.072/min outward rate is for awake subjects (Ringer, PMID 38153873).
// For a 1:3 equilibrium, k12 + k21 = k12 / 0.75. Use the mean dose in
// the central-only group (397 mL, PMID 39263627 Table 1) as a scale.
// The linear increase above that scale and transfer to saline are hypotheses.
const SALINE_RATE = 0.072 / (0.75 * 60), SALINE_SCALE = 397;
const salineRate = (expansion) => SALINE_RATE * Math.max(1, expansion / SALINE_SCALE);
// (Refit 24 Dec 2026, his ruling "Yes, at the belly": the 6 Dec values (0.3, 1/2000, 0.24) ran at Shear's maximum from 2.5 L up and emptied a belly in two weeks after a TIPS.
// Fitted with LYMPH.base and adaptFrac to the presets' bellies and Quiroga 1995's month: validation/parameters.json PERIT.bulk.)
// turn (per day): the share of the belly's fluid exchanged a day, for its protein only (albumin.js): Akay 2008 (PMID 18940718) found 4.5 +/- 4.5 mL/min of dextran
// reabsorbed, in proportion to the volume; at a tense 9 L that is 0.72 of the belly a day, several times the net take-back above.
export const PERIT = { bulk: 0.11, bulkL: 5.75e-5, kIap: 0.0075, ceil: 930 / 1440, turn: 0.72 };
// Protein in lymph and ascites (Kedem–Katchalsky sieving per bed, then a peritoneal mass balance).
// From the literature: the sinusoidal reflection coefficient for albumin, low in a fenestrated liver (lymph
// about 85 % of plasma) and about 0.55 once cirrhosis capillarizes it (lymph about 52 %, PMID 1214504);
// the gut capillary's, high (0.9). Tuned so the textbook taps come out: PS (diffusive leak, mL/min), the
// gut's basal lymph, the share of hepatic lymph that weeps off the liver into the peritoneum, and how much
// protein the diuretic-driven peritoneal reabsorption holds back.
// sigPerit: the peritoneal capillaries' reflection coefficient for albumin (albumin.js keeps the ascitic protein as grams and holds a copy).
const PROT = { sigHep0: 0.15, sigHepCirr: 0.45, sigGlob: 0.1, sigGut: 0.9, psHep: 0.8, psGut: 0.3, gutBase: 1, hepWeep: 0.25, sigPerit: 0.3 };
/** Filtrate-to-plasma ratio across a membrane at steady state: (1 − σ) / (1 − σ·e^(−Pe)), Pe = Jv(1 − σ)/PS. */
const sieve = (sig, jv, ps) => (1 - sig) / (1 - sig * Math.exp(-Math.max(0, jv) * (1 - sig) / ps));

/** A healthy spleen's arterial inflow over the gut's (the other splanchnic arterioles'): what the gut gives up for each healthy bed the spleen gains (SPLEEN_BED). */
const SPLEEN_TO_GUT = (() => { const a = EDGES.filter((e) => e.tone === 'splanchnic'), spl = a.find((e) => e.id === 'A_SPL').Q; return spl / (a.reduce((t, e) => t + e.Q, 0) - spl); })();
/** Splenic artery resistance multiplier: none, partial embolization (about 60 % infarct), splenectomy (no inflow). A tied artery's is SPLENIC_TIE.R. */
const SPLENIC_RX_R = [1, 2.5, 80];
/** Systemic share of the chronic splanchnic vasodilation (fraction of the splanchnic tone drop). */
const SYS_DILATION = 1.0;
// The arterial pressure the baroreflex defends, and how far it gives way to the chronic vasodilation of portal hypertension:
// the reflex is reset to the lower pressure of the hyperdynamic circulation (MAP in the low 80s in decompensated cirrhosis,
// about 88 compensated; AASLD 2024 portal hypertension guidance, hyperdynamic circulation) rather than restoring 93 mmHg
// whatever the disease. Bleeds, fluids and drugs move the pressure from that lower baseline.
const MAP_SET = 93, MAP_DROP = 14;
// Pregnancy (params.gestation, weeks; 0 = not pregnant, and then none of this applies). At its full extent, from about
// 30 weeks: splanchnic and systemic arteriolar tone fall by a quarter and 30 %, the heart's pump capacity rises by the share the vasodilation takes off its load (`contr`, below) and it beats
// 15 /min faster (the rate only, as the chronic drive in cirrhosis), and blood volume grows by about 1.8 L (30–50 % in
// pregnancy): `stressed` mL raises venous filling, the rest (`plasma`) fills veins that widen to hold it, so the right
// atrial pressure stays normal, and is mostly plasma (`rbc`: its red cell share), so the hemoglobin falls (the
// physiological anemia). From 20 weeks the growing uterus raises intra-abdominal pressure, by `iap` mmHg at term.
// Red cells and plasma over hours and weeks (the hemoglobin's own clocks):
// - transcapillary refill: whole blood is lost, so the first hemoglobin after a bleed is the old one; plasma then moves in from
//   the tissues (and the kidneys hold salt and water) until the volume is the patient's own again, diluting the red cells left:
//   the hemoglobin falls over the next 24 to 72 hours. The same exchange takes the plasma of a unit given on top of a full
//   circulation back out, so a unit raises the hemoglobin by about 1 g/dL once it has settled, not the 0.4 it adds at once.
//   `refillTau`: seconds, one time constant (about 90 % back by a day; hb-refill.js REFILL_TAU_S, which the app's Hb plot reads too);
// - the anemia of chronic liver disease (marrow suppression, chronic loss, shortened red cell life, hypersplenism): the
//   red cell mass the marrow keeps is a share of the healthy one, lower with the cirrhosis and the spleen's size; small, because the
//   plasma expansion already dilutes (26 Dec, his ruling; Simbrunner 2020: 12.0 at HVPG 18.8, Villanueva 2016: 13.7 to 14.7). `marrowDays`: the anemia's own time constant;
// - after a bleed or a transfusion the red cell mass returns to the patient's own: the marrow makes up a loss over weeks
//   (`upDays`, slower the sicker the liver), and transfused cells above it are cleared as they age (`downDays`).
// blood.rbc keeps the red cell mass as a healthy marrow would hold it (mL; the true mass is marrow × rbc, slow.marrow), and blood.own
// is the mass the marrow restores it to. The chronic anemia is the calibration's own (every preset was tuned at its hematocrit), so
// the blood's viscosity reads rbc (hctEq): only a change from the patient's own (a bleed refilled, a transfusion) thins or thickens it.
export const RED = { refillTau: REFILL_TAU_S, cirr: 0.05, spleen: 0.002, spleenFrom: 12, min: 0.6, marrowDays: 60, upDays: 30, downDays: 60 };
// `contr` is derived from `sys` so the two cannot part: the heart carries the extra output at the filling pressure it had, which is what was
// measured (Clark et al., Am J Obstet Gynecol 1989 [PMID 2603895], ten women at 36 to 38 weeks against 11 to 13 weeks postpartum: systemic resistance
// down, output and pulse up, and no significant change in central venous pressure, wedge pressure, mean pressure or stroke work; Clapp and Capeless,
// Am J Cardiol 1997 [PMID 9399724]: output +2.2 L/min and resistance -500 dyn.s.cm-5 at 24 weeks). With the capacity up by only 20 % against a load
// down 30 %, the output the vasodilation asks for was met by a higher atrial pressure (validation pregnancy.ra.*: +0.64 to +0.83 mmHg against 0 within 0.3,
// 10 Dec 2026); capacity up by 1 / (1 - sys) - 1 (0.43) holds it. (The gut's own dilation, `spl`, still lifts the CSPH patient's atrium by 0.7.)
const PREG_SYS = 0.3;
export const PREGNANCY = { spl: 0.25, sys: PREG_SYS, contr: 1 / (1 - PREG_SYS) - 1, hr: 15, stressed: 300, plasma: 1500, rbc: 0.2, iap: 4, tau: 5, mapDrop: 8 };
// mapDrop approximates the gestational MAP depression with the existing gestational ramp (Sanghavi and Rutherford [PMID: 25223771]).
/** How far pregnancy has changed the circulation, 0..1: fast in the first trimester, complete by about 30 weeks. */
export const pregnancyLevel = (weeks) => { const x = clamp((weeks || 0) / 30, 0, 1); return x * (2 - x); };
/** The uterus's share of the late rise in intra-abdominal pressure, 0 until 20 weeks, 1 at 40. */
const uterusLevel = (weeks) => Math.pow(clamp(((weeks || 0) - 20) / 20, 0, 1), 1.5);

// The constant tables an engine can be given its own values of (constructor `constants`): each is read inside the class as this.K.<name>,
// never as the module's table, so the override reaches every read. To make another table tunable, add it here and route its reads the same
// way. (Code review item 4, 6 Dec 2026: tests had varied REFLEX, CAUDATE and DRUGS by overwriting the shared tables, which every engine in
// the process then read; the tables are frozen now, core/physiology.js deepFreeze.)
export const TUNABLE = Object.freeze({ REFLEX, CAUDATE, DRUGS, KID, ALB, PERIT, FRAME, DIA, THORAX, LYMPH, HA_TONE, BELLY_LIFT });
const MODULE_K = Object.freeze({ ...TUNABLE });
function constantsOf(patch) {
  if (patch == null) return MODULE_K;
  const bad = Object.keys(patch).filter((k) => !Object.hasOwn(TUNABLE, k));
  if (bad.length) throw new Error(`Engine constants: ${bad.join(', ')} cannot be set per engine (tunable: ${Object.keys(TUNABLE).join(', ')})`);
  return Object.freeze(Object.fromEntries(Object.entries(TUNABLE).map(([k, t]) => [k, patch[k] ? deepFreeze(deepMerge(t, patch[k])) : t])));
}

/** The compartments a vessel can lie in (extFor's kinds), and each one's place in the outside pressures one computeG pass reads (readEdgeState). */
const OUTSIDE = ['none', 'abd', 'thor', 'liv', 'dia', 'hiatus', 'eso', 'gas'], OUT = Object.fromEntries(OUTSIDE.map((x, i) => [x, i]));
/** The vessels a surgical shunt ties, and the way it opens in their place (tiedG). */
const TIED = new Set(['PV_TRUNK', 'SV_MID', 'LGV_CONF', 'V_STO_SG']);
/** What the caudate's dent adds to a vein's resistance: the dented stretch's own (rp) times how far the dent (caudR) narrows it past the vein's state (tube factor t). */
const dentR = (rp, caudR, t) => (rp > 0 ? rp * Math.max(0, caudR - t) : 0);
/** A vein's tube factor t with the share `held` of it at its resting width, in series. */
const inSeries = (held, t) => (held > 0 ? held + (1 - held) * t : t);

export class Engine {
  // (Declared for the type checker, never reset: the hidden copy relaxHidden() settles and the unbanded twin of the bands' ratio are made on first use and kept
  // across a reset; _paramsOf and _V0 live on that copy: the params it was last set to, and its volumes before a relax.)
  /** @type {Engine | undefined} */ _hidden;
  /** @type {Engine | undefined} */ _nbTwin;
  /** @type {Engine | undefined} */ _nsTwin;
  /** @type {object | null | undefined} */ _paramsOf;
  /** @type {Float64Array | undefined} */ _V0;
  /** @type {Float64Array[] | undefined} */ _sqRing;   // (the starting pressures of a relaxation's last four steps: _ring4)
  /** @type {Float64Array | undefined} */ _sqF;   // (the small-step fallback's pressures before its last step)
  /** What the last settle() or settleQuick() found: `{ converged, residual, steps }` (residual: the largest pressure move, mmHg, of its last step). Not saved in a snapshot. @type {{ converged: boolean, residual: number, steps: number, fine?: number, unresolved?: boolean } | undefined} */ lastSettle;
  /** How many settle() and settleQuick() calls this engine has made that ended still moving (the relaxation gave up with the pressures not at rest). Not saved in a snapshot. */ unsettled = 0;
  /** How many disease-clock fluid steps ended with the belly held at the most it holds (VMAX): a flat ascites curve there is the cap, not physiology. Not saved in a snapshot. */ bellyCapped = 0;

  /** @param {{ params?: object, seed?: number, constants?: object }} [opts] `constants`: this engine's own values for a TUNABLE table (a patch,
   *  deep-merged over the module's frozen table), for a counterfactual in a test, a spike or a sensitivity run; every other engine keeps the
   *  module's. The hidden copy and the twins this engine makes take the same. A table not in TUNABLE throws (it would be ignored). */
  constructor({ params, seed, constants } = {}) {
    this.constantsPatch = constants ?? null;
    this.K = constantsOf(constants);
    this.nodes = NODES;
    this.edges = EDGES;
    this.N = NODES.length;
    this.E = EDGES.length;
    this.ni = Object.fromEntries(NODES.map((n, i) => [n.id, i]));
    this.ei = Object.fromEntries(EDGES.map((e, i) => [e.id, i]));
    this.kSPL = this.ni.SPL;
    this.kPVT = this.ei.PV_TRUNK;   // (the portal trunk, whose width is the patient's own: params.pvWidth)
    // (Each splanchnic bed's venules, every piece of them, by the bed they drain: 1 the spleen's, which grow with it, 2 the gut's, which give up what it takes: SPLEEN_BED.)
    const bedOf = new Map(EDGES.filter((e) => e.tone === 'splanchnic').map((e) => [e.to, e.id === 'A_SPL' ? 1 : 2]));
    this.bedVeinE = Uint8Array.from(EDGES, (e) => (e.kind === 'vein' && bedOf.get(EDGES[this.ei[e.part ?? e.id]].from)) || 0);
    this.A = new Float64Array(this.N * this.N);
    this.b = new Float64Array(this.N);
    this.G = new Float64Array(this.E);
    this.Q = new Float64Array(this.E);
    this.P = new Float64Array(this.N);
    this.V = new Float64Array(this.N);
    this.ext = new Float64Array(this.N);
    this.Cn = new Float64Array(this.N);
    this.wf = new Int8Array(this.E);     // waterfall flag: +1 f→t, −1 t→f
    this.wfx = new Float64Array(this.E); // waterfall external pressure
    this.wfw = new Float64Array(this.E); // near the collapse point: the collapsed share of the flow (see computeG)
    this.wfo = new Float64Array(this.E); // and the open vein's conductance over the collapsed one's
    // (What one computeG pass reads for every vessel, written in place by readEdgeState.)
    this._edge = { spl: 1, sys: 1, renal: 1, lift: 0, caudR: 1, ext: new Float64Array(OUTSIDE.length) };
    // (What one step's parts hand each other, written in place: the pump, the sources and sinks, and the count of the solves; stepOnce.)
    this._pump = { a0: 0, dQh: 0, ej: -1 };
    this._src = { on: false, gb: 0, bi: -1, inf: 0, shift: 0, deferred: 0, albumin: false, qb: 0 };
    this._again = { valves: 0, solves: 0, alpha: 0.5, dLast: Infinity };
    this.vx = new Float64Array(this.E);  // a vein's external pressure (set by computeG)
    this.liftN = Float64Array.from(NODES, (n) => CAVAL_LIFT[n.id] ?? 0);
    this.liftE = Float64Array.from(EDGES, (e) => Math.min(CAVAL_LIFT[e.from] ?? 0, CAVAL_LIFT[e.to] ?? 0));
    this.wfPrev = new Int8Array(this.E); // the waterfall state of the step before

    // Static node constants
    this.nodeC = NODES.map((n) => n.C);
    this.nodeK = NODES.map((n) => KNEE[n.kind] || KNEE.vein);
    this.Pbase = Float64Array.from(NODES.map((n) => n.P));

    // Static edge constants
    this.Rbase = new Float64Array(this.E);
    // (BREATH_BELLY: the share of the quiet breath's belly swing taken off each belly node's outside pressure: 1 - gut on the splanchnic beds and the portal-kind veins, 0 on every other node.)
    this.breathOff = Float64Array.from(NODES, (n) => (n.ext === 'abd' && (n.kind === 'portal' || BREATH_BEDS.has(n.id)) ? 1 - BREATH_BELLY.gut : 0));
    this.edgeExt = [];
    this.edgeF = new Int32Array(this.E);
    this.edgeT = new Int32Array(this.E);
    EDGES.forEach((e, k) => {
      const f = this.ni[e.from], t = this.ni[e.to];   // (a shunt drawn onto the middle of a vein is joined to the junction node it is drawn at: topology.js JUNCTION_ROWS)
      this.edgeF[k] = f; this.edgeT[k] = t;
      if (e.Q) this.Rbase[k] = (NODES[f].P - NODES[t].P) / e.Q;
      else if (e.R) this.Rbase[k] = e.R;
      this.edgeExt[k] = EXT_OVERRIDE[partOf(e.id)] || NODES[f].ext;
      if ((e.Q || e.R) && !(this.Rbase[k] > 0)) throw new Error(`Non-positive baseline resistance on ${e.id}`);
    });
    // A vein cut by junctions (topology.js JUNCTION_ROWS): the calibrated resistance of the whole vein, which a clot or a narrowing of it adds on the piece marked `clot` (computeG).
    const hostSum = new Map();
    EDGES.forEach((e, k) => { if (e.part) hostSum.set(e.part, (hostSum.get(e.part) || 0) + this.Rbase[k]); });
    // (An edge that carries the IVC-to-atrium gap, topology.js CAVAL_LIFT: its lumen's own resistance is the drop less the gap, so a web narrows that much alone.)
    this.hostR = Float64Array.from(EDGES, (e, k) => (e.part ? hostSum.get(e.part)
      : e.Q && CAVAL_LIFT[e.from] > CAVAL_LIFT[e.to] ? this.Rbase[k] - (CAVAL_LIFT[e.from] - CAVAL_LIFT[e.to]) / e.Q : this.Rbase[k]));
    // (The gap's share of such an edge's resistance, which rides the mean flow on a live step, GAP_TAU: gapR its resistance now (computeG), gapQ the flow's mean.)
    this.gapShare = Float64Array.from(EDGES, (e, k) => (!e.part && this.hostR[k] < this.Rbase[k] ? 1 - this.hostR[k] / this.Rbase[k] : 0));
    // (topology.js FRAME step 3: the veins and collaterals that leave the belly for the chest (crossE); each is a Starling resistor against the
    // belly's absolute pressure, its collapse point REST.abd + pcrit above the belly's rise (liftE), its tube law referenced to its absolute
    // transmural pressure at rest; the caval gap is the waterfall's step, no longer a share of any edge's resistance.)
    const BELLY = new Set(['abd', 'liv', 'dia', 'gas']), CHEST = new Set(['thor', 'eso']);
    this.crossE = Uint8Array.from(EDGES, (e, k) => ((e.kind === 'vein' || e.kind === 'diode' || e.kind === 'collateral')
      && BELLY.has(this.edgeExt[k]) && CHEST.has(NODES[this.edgeT[k]].ext) ? 1 : 0));
    // (Every piece of a vein whose last piece crosses (the retrohepatic cava, the hepatic veins cut by junctions) lies in the same hiatus: one collapse law
    // along the vein, so no piece upstream collapses against a higher outside pressure than the crossing itself.)
    { const hosts = new Set(EDGES.filter((e, k) => this.crossE[k]).map((e) => partOf(e.id))); EDGES.forEach((e, k) => { if (e.kind !== 'collateral' && hosts.has(partOf(e.id))) this.crossE[k] = 1; }); }
    // (tetherE: the crossings the caval foramen's tendon holds open, the cava and the hepatic veins' ostia fused to it. Not the caudate veins (topology
    // `venules`: a vein that drains a lobe's tissue straight into the cava): they open into the cava's wall below the hepatic veins' ostia, outside the
    // foramen, so they keep their own collapse law, a Starling resistor against the same tendon-held segment's collapse point (liftE), and widen as they
    // fill. Held at their resting resistance they carried 12.6 mL/s at 32 mmHg in Budd-Chiari, the portal vein took the rest of the liver's outflow back,
    // the caudate grew to 2.2 times against its 2.5 at full takeover and the belly held 9.3 L (test/caudate-ivc.mjs, test/saag-posthepatic.mjs; 6 Dec 2026).)
    this.tetherE = Uint8Array.from(EDGES, (e, k) => (this.crossE[k] && e.kind !== 'collateral' && !e.venules ? 1 : 0));
    {
      for (let k = 0; k < this.E; k++) {
        if (!this.crossE[k]) continue;
        // (The crossing itself, the hiatus, sits between belly and chest: its outside pressure is DIA.share of the belly's standing rise and the rest of
        // the chest's (diaExt), as Luca 1994 measured the free hepatic pressure following about three quarters of the belly's fall with a tap.)
        this.edgeExt[k] = 'hiatus';
        if (EDGES[k].kind !== 'collateral') {
          this.liftE[k] = this.K.FRAME.REST.abd + this.K.FRAME.pcrit;
          // (Calibration by construction with the law the solve uses: a held-open crossing whose chest end rests below the hiatus's pressure drains
          // to that pressure (computeG), so its resting resistance is the drop from its belly end to the hiatus at the resting flow, not to its chest end.)
          const e = EDGES[k], Pf = NODES[this.edgeF[k]].P, Pt = NODES[this.edgeT[k]].P, xa = this.liftE[k];
          if (this.tetherE[k] && e.Q && Pf > xa && Pt < xa) this.Rbase[k] = this.hostR[k] = (Pf - xa) / e.Q;
        }
      }
    }
    this.gapEdges = EDGES.map((_, k) => (this.gapShare[k] > 0 ? k : -1)).filter((k) => k >= 0);
    this.gapR = new Float64Array(EDGES.length); this.gapGl = new Float64Array(EDGES.length); this.gapOff = new Float64Array(EDGES.length); this.gapQ = null;
    // The caudate lobe (CAUDATE): each piece of the cava's share that lies behind it (caudOn), the vessels the liver's blood leaves its tissue by (caudEdge;
    // the caudate veins, caudK, are one) and the caudate veins' share of that outflow at rest, from the topology's flows (caudS0).
    // (The host's pieces in order from its `from` end, JUNCTION_PIECES, each its `share` of the vein's length; a host not cut is one piece.)
    // caudRp: the Poiseuille resistance (mmHg.s/mL, at the blood's own viscosity: computeG multiplies the hematocrit's in) of the round open stretch of each
    // piece that lies behind the lobe: its length is its share of CAUDATE_ON_IVC.cm, the vein's diameter the topology's (d, mm).
    this.caudOn = new Float64Array(this.E); this.caudRp = new Float64Array(this.E);
    { let at = 0;
      const span = CAUDATE_ON_IVC.to - CAUDATE_ON_IVC.from;
      for (const id of JUNCTION_PIECES[CAUDATE_ON_IVC.host] ?? [CAUDATE_ON_IVC.host]) {
        const k = this.ei[id], a = at, b = at + (EDGES[k].share ?? 1); at = b;
        const over = Math.max(0, Math.min(b, CAUDATE_ON_IVC.to) - Math.max(a, CAUDATE_ON_IVC.from));
        this.caudOn[k] = over / (b - a);
        const L = (over / span) * CAUDATE_ON_IVC.cm / 100, r = EDGES[k].d / 2000;   // (m)
        this.caudRp[k] = (8 * this.K.CAUDATE.mu * L) / (Math.PI * r ** 4) * 1e-6 / 133.322;   // (Pa.s/m^3 to mmHg.s/mL)
      } }
    // WHAT HOLDS THE CAVA OPEN, PIECE BY PIECE (20 Dec 2026, thread "Fix tense-belly output with joint refit"). The tendon holds the foramen and the
    // ostia fused to it (tetherE), and the liver's groove holds the retrohepatic cava behind the caudate (caudOn): both keep their resting resistance at
    // any belly pressure. The cava BELOW the liver has nothing holding it: it lies free in the belly, so it keeps its own outside pressure (the belly's)
    // and obeys the collapsible-vein law every other abdominal vein obeys (bellyE). Tethered along its whole length, as it was until today, the cava
    // carried the squeezed belly's blood into the chest unimpeded: the model's output ROSE as the belly filled (ascites.co wrong-dir in four stages) and
    // a tap did not move it (tap.co -0.09 % against Luca 1994's +11 %), where Luca's own account of the tap is this piece ("paracentesis by decreasing
    // intraabdominal pressure increases venous return, which enhances central blood volume and cardiac output"), and a massive belly obstructing the
    // cava is older still (Ranninger 1965, Lawrence 1958, both cited there).
    // (Held in PROPORTION, not all or nothing: a piece is held over the share of its length the groove covers (caudOn) and free over the rest, two
    // segments in series (bellyHeld, computeG). Whole-piece rules made the anatomy depend on where the shunt table happens to cut the cava: IVC_IS_3 is
    // 22 % in the groove, and holding it whole cost the tap's output a point; independent senior review, 20 Dec 2026.)
    this.bellyE = Uint8Array.from(EDGES, (e, k) => (this.tetherE[k] && partOf(e.id) === 'IVC_IS'
      && !CHEST.has(NODES[this.edgeT[k]].ext) && this.caudOn[k] < 1 ? 1 : 0));
    this.bellyHeld = Float64Array.from(EDGES, (e, k) => (this.bellyE[k] ? this.caudOn[k] : 0));
    // (Their frame goes back with them: the tether loop above had given every crossing piece the hiatus's outside pressure and the crossing's own collapse
    // offset (FRAME.pcrit, fitted for the tendon). A freed piece takes the belly's outside pressure and the lift its own ends carry, like the iliac and
    // renal veins beside it; independent senior review, 20 Dec 2026, which found it collapsing 1 mmHg later than every other abdominal vein.)
    for (let k = 0; k < this.E; k++) if (this.bellyE[k]) {
      this.tetherE[k] = 0; this.edgeExt[k] = NODES[this.edgeF[k]].ext;
      this.liftE[k] = Math.min(CAVAL_LIFT[EDGES[k].from] ?? 0, CAVAL_LIFT[EDGES[k].to] ?? 0);
    }
    // (Each vein's reference pressures over its collapse point, and the tube law's area at them: fixed with liftE, so read once, not at every computeG.)
    this.refUpE = Float64Array.from(EDGES, (e, k) => this.Pbase[this.edgeF[k]] - this.liftE[k]);
    this.refDnE = Float64Array.from(EDGES, (e, k) => this.Pbase[this.edgeT[k]] - this.liftE[k]);
    this.areaUpE = Float64Array.from(EDGES, (e, k) => tubeArea(this.refUpE[k], KD[e.kind] ?? 0.03));
    this.areaDnE = Float64Array.from(EDGES, (e, k) => tubeArea(this.refDnE[k], KD[e.kind] ?? 0.03));
    // (Each vessel's compartment as its place in OUTSIDE, once edgeExt is final; and which vessels a surgical shunt can tie.)
    this.outE = Uint8Array.from(this.edgeExt, (x) => OUT[x]);
    this.tiedE = Uint8Array.from(EDGES, (e) => (TIED.has(e.id) ? 1 : 0));
    // (The liver's tissue is its nodes of kind 'liver', the sinusoids and central veins; every vessel with one end there carries blood into or out of it, and
    // caudEdge holds +1 where its flow leaves the tissue forward (to the hepatic veins, the caudate veins), -1 where it leaves only by running backward (the
    // portal venules and arterioles, which drain the liver when a shunt below it reverses the portal vein).)
    const inLiver = (i) => NODES[i].kind === 'liver';
    // (and caudOut, for each such vessel, the node outside the tissue it joins: the outflow is counted net at each of those, so blood that leaves by one
    // vessel and comes back in by another to the same vein, the left lobe's out through the middle hepatic vein and back into the right's, counts once.)
    this.caudEdge = Int8Array.from(EDGES, (e, k) => (e.kind === 'wedge' || inLiver(this.edgeF[k]) === inLiver(this.edgeT[k]) ? 0 : inLiver(this.edgeF[k]) ? 1 : -1));   // (not the wedge's stagnant columns)
    this.caudOut = Int32Array.from(EDGES, (e, k) => (this.caudEdge[k] === 1 ? this.edgeT[k] : this.caudEdge[k] === -1 ? this.edgeF[k] : -1));
    this.caudNet = new Float64Array(this.N);
    this.caudK = EDGES.findIndex((e) => e.id === 'CAUD');
    { let c = 0, t = 0;
      EDGES.forEach((e, k) => { if (this.caudEdge[k] !== 1) return; const q = e.Q ?? (NODES[this.edgeF[k]].P - NODES[this.edgeT[k]].P) / this.Rbase[k]; t += q; if (k === this.caudK) c = q; });
      this.caudS0 = c / t; }
    // A vein that drains a lobe's tissue straight from its central veins (topology `venules`: the caudate veins) passes the central venules of that tissue
    // first, as the lobe's own venules (that edge) do; venR is the share of its resting resistance that is those venules (their resting drop over the
    // vein's), which a lesion of the lobe's central venules (zoneMult 'post': sinusoidal obstruction, cirrhosis) multiplies as it does theirs, with the widening a congested outflow gives them (computeG, venuleMult;
    // in series with the vein's own law, not scaled by it: independent review of the monotone vein law, 6 Dec 2026). So a diffuse
    // lesion of the venules leaves the caudate's share of the outflow where it was, and only a block of the hepatic veins themselves, below the venules,
    // hands the outflow to the caudate (CAUDATE). Without it the caudate veins bypassed the obstruction in sinusoidal obstruction syndrome, which the
    // obstruction spares in no lobe, and the lobe grew there (1.20 times, caudate-ivc).
    this.venR = Float64Array.from(EDGES, (e, k) => {
      if (!e.venules) return 0;
      const v = EDGES.find((x) => x.id === e.venules), dv = NODES[this.ni[v.from]].P - NODES[this.ni[v.to]].P, de = NODES[this.edgeF[k]].P - NODES[this.edgeT[k]].P;
      return this.Rbase[k] * dv / de;
    });
    this.venLobe = EDGES.map((e) => (e.venules ? EDGES.find((x) => x.id === e.venules).lobe : null));
    this.collaterals = EDGES.map((e, k) => (e.kind === 'collateral' ? k : -1)).filter((k) => k >= 0);
    this.chokes = new Array(2 * this.E).fill(null);   // (each vein's ChokeTable for each way its flow can run: waterfallOf)
    this.veins = EDGES.map((e, k) => (e.kind === 'vein' || e.kind === 'diode' ? k : -1)).filter((k) => k >= 0);
    this.diodes = EDGES.map((e, k) => (e.kind === 'diode' ? k : -1)).filter((k) => k >= 0);
    // The covered stents (the TIPS, the DIPS and every Viatorr-like stent from a portal branch into a hepatic vein: isCoveredStent), and for each hepatic
    // vein node the piece of it that opens into the cava (its ostium), found by following the vein down to the cava: heldOstia.
    this.coveredStents = EDGES.map((e, k) => (isCoveredStent(e) ? k : -1)).filter((k) => k >= 0);
    this.ostiumOf = new Int32Array(this.N).fill(-1);
    for (let i = 0; i < this.N; i++) {
      if (NODES[i].kind !== 'hepvein') continue;
      let n = i;
      for (let hop = 0; hop < 4; hop++) {
        const k = EDGES.findIndex((e, j) => e.kind === 'vein' && this.edgeF[j] === n);
        if (k < 0) break;
        if (EDGES[k].to === 'IVCS') { this.ostiumOf[i] = k; break; }
        n = this.edgeT[k];
      }
    }

    this.params = params ? structuredClone(params) : defaultParams();
    oneBetaBlocker(this.params, null);
    this.reset(seed ?? this.params.seed);
  }

  // ───────────────────────── the stay clock ─────────────────────────
  /** Seconds since this patient began: the bedside seconds (`t`) plus 86400 for every disease day (and `f * 86400` for a fraction of one).
   *  Bookkeeping only: no reading, event or random draw reads it. It is `t` plus a running total, so every place that puts `t` back after
   *  a numerical relaxation (settle, relax, settleQuick, finishInfusions) puts it back too. */
  get clockS() { return this.t + this.daysS; }
  /** A new stay starts: the bedside seconds, the day counter and the disease days' seconds all go back to zero. */
  restartClock() { this.t = 0; this.day = 0; this.daysS = 0; }

  // ───────────────────────── state ─────────────────────────
  reset(seed = 1) {
    this.fault = '';   // (a step that threw; step)
    this.t = 0;
    this.day = 0;
    this.daysS = 0;
    this.rng = makeRng(seed);
    this.baro = 1; this.baroMap = 1; this.MAPf = 93; this.habr = 1;
    // Display filters start over from the new state (a non-finite run must not leak into the next patient).
    this.Pf = this.Qf = this.extf = null; this.iapf = undefined; this._held = null; this.COf = this.pvQm = this.pvVm = undefined; this.vitM = null; this.qpm = null; this.qsm = null; this.qFast = null; this.gapQ = null;
    this._hiddenOn = false; this._carry = null; this._ease = null; this._open = null;
    this.hr = HR_REST;
    this.slow = {
      d: Object.fromEntries(this.collaterals.map((k) => [EDGES[k].id, dMinOf(EDGES[k])])),
      r0: { VAR: VARIX.r0Healthy, GV: VARIX.r0Healthy },
      vRest: { VAR: null, GV: null },   // (the resting size the pressure gave a varix, lagged on its fall: VARIX.tauFall, varixTarget)
      vHold: { VAR: null, GV: null },   // (the size a varix is graded at while a drug's fall in pressure has not yet remodelled it: varixGraded)
      vCut: null,   // (the radius, mm, the esophageal varices keep while they shrink after a Warren shunt has cut their feeder: varixTarget)
      drugD: {},   // (each fading drug's tolerance, 0 none to 1 full: drugCourse)
      spleen: 11,
      splTone: 1,
      marrow: 1,   // (the share of the healthy red cell mass the marrow keeps, see RED)
      lymphCap: this.K.LYMPH.base,
      ascites: 0,
      ascAlb: null, ascGlob: null,   // ascitic albumin and globulin, g/dL (null: no fluid yet)
      caudate: 1,   // (the caudate lobe's volume, times its own: CAUDATE)
      clotFresh: {}, clotSeen: {},   // (each clot's still-fresh share and the clot as the last day step left it, occlusion 0 to 1: CLOT_LYSIS, clotStep)
    };
    // ref: the patient's own blood volume (the reflexes measure a loss against it), inf0: infused when it was set,
    // shift: blood the venous reservoir has moved into the circulation (counted out of bloodVolume, which is the
    // whole volume).
    // refill: plasma the tissues moved in since (out, below zero). (A paracentesis's underfilling is the kidney's, kidney.js: no held volume here.)
    this.blood = { rbc: BLOOD_BASE * HCT_BASE, lost: 0, infused: 0, ref: BLOOD_BASE, inf0: 0, shift: 0, refill: 0, own: BLOOD_BASE * HCT_BASE };
    this.bleed = { active: false, site: null, G: 0, clot: 0, total: 0 };
    this.infusions = [];
    this.valsalva = { until: -1, start: -1 };
    this.pi = { vmax: -Infinity, vmin: Infinity, cycleStart: 0, value: 0, lastPh: 0 };
    this.flows = { ascitesRate: 0, hepLymph: 0, splLymph: 0 };
    this.evState = {}; this.evAvg = null;
    this.vGrow = { VAR: 1, GV: 1 };   // (how far a varix has regrown since it was last closed off, 0 to 1: varixRegrow)
    this.newEvents = [];
    this.eventLog = [];
    this.eventCount = 0;   // every event ever pushed (the log keeps only the last 200)
    this.quiet = false;
    // Beat-to-beat waveform switched on by the UI while a waveform instrument is on screen,
    // without touching the patient's parameters (links and undo stay unchanged).
    this.beat = false;
    // The lungs and the ventricle between the pump and the aorta while the beat runs (physiology.js ARTERY; lvStep): null until it first runs.
    this.lv = null;
    this.bands = 0;
    for (let i = 0; i < this.N; i++) {
      const [Pk, Ps] = this.nodeK[i];
      this.V[i] = volumeOf(this.Pbase[i], this.nodeC[i], Pk, Ps);
      this.P[i] = this.Pbase[i];
    }
    this.Vbase = Float64Array.from(this.V);
    this.Qpref = 18.3;
    // Reference: healthy baseline pressures (for collateral drivers) & portal inflow (for HABR).
    const saved = this.params;
    this.params = defaultParams();
    this.settle();
    this.Qpref = this.portalInflow();
    this.refP = Float64Array.from(this.P);
    this.refQ = Float64Array.from(this.Q);
    this.Vbase = Float64Array.from(this.V);
    this.params = saved;
    this.settle();
  }

  setParams(p) {
    this.paramsRev = (this.paramsRev | 0) + 1;   // (counts the changes made to the patient: the History's events tell a patient's settling in from a change, events.js)
    const prev = this.params;
    if (prev && this.slow && this.refP) this.holdVarices(prev, p);
    this.params = structuredClone(p);
    // (One beta-blocker at a time, whatever path the params came by: scenario.js oneBetaBlocker. A switch the engine turned off is posted back like any param it changes.)
    if (oneBetaBlocker(this.params, prev)) this.paramsSelfRev = (this.paramsSelfRev || 0) + 1;
    // (The albumin follows the disease unless set by hand: scenario.js followAlbumin. Albumin given is grams in the kidney's pools: albumin.js.)
    if (prev && !this.params.albuminSet) { followAlbumin(this.params, prev); if (!this.params.albuminSet && this.slow) this.slow.albAt = this.params.albumin; }
    // (A patient's own anemia is stated, not grown: the red cell share follows it at once, as a preset's does at load.)
    if (this.slow && (prev?.anemia || 0) !== (this.params.anemia || 0)) this.slow.marrow = this.marrowTarget();
    this._ease = null; this._open = null;
    if (prev.seed !== p.seed) this.rng = makeRng(p.seed);
    // Glue stops a fundal bleed as it goes in, as a band stops an esophageal one (band()): cyanoacrylate polymerizes within seconds and the varix is cast (Baveno VIII 5.40; owner, 2 Dec 2026).
    // It does not wait for the clot's 45 s of slack pressure (fastProcesses), which glue neither hastens nor needs.
    if (this.bleed?.active && this.bleed.site === 'GV' && !prev.occluded?.C2 && p.occluded?.C2) this.stopBleed('glue');
  }
  /** setParams with the numbers that changed eased in over about PARAM_EASE_S of model time (switches and choices at once).
   *  A number missing on one side (a narrowing added or taken away) counts as 0 there (a stent's geometry: its default, missingAs). */
  easeParams(p) {
    const from = this.params;
    this.setParams(p);
    // (where the change lands: taken before a switch is held on for its closing, so a stent or a shunt being taken out is out in it)
    const target = structuredClone(this.params);
    const legs = [];
    const walk = (a, b, path) => {
      for (const k of new Set([...Object.keys(a || {}), ...Object.keys(b || {})])) {
        if (NO_EASE.has(k)) continue;
        const x = a?.[k], y = b?.[k];
        if (y && typeof y === 'object') { if (!x || typeof x === 'object') walk(x, y, [...path, k]); continue; }
        // (A missing number is 0, except a stent geometry's length, which is its default: a stent given a waist length for the first time
        // eases from the 8 cm and 1 cm it had, not from nothing, which would open it wide for a moment.)
        const z = missingAs(path, k);
        if (!(typeof x === 'number' || x === undefined) || !(typeof y === 'number' || y === undefined) || (x ?? z) === (y ?? z)) continue;
        legs.push({ path, key: k, from: x ?? z, to: y ?? z, drop: y === undefined });
      }
    };
    walk(from, this.params, []);
    // A stent that is put in or taken out opens or closes through its width, the way a number eases (its switch is not one): turned on,
    // it opens from nothing to its width; turned off, it narrows to nothing and only then goes out (16 Nov 2026, Mohammad: "the TIPS
    // comes in and out of existence, pops": the switch flipped the whole shunt's flow in one step). Its flow, its drawn width and the
    // stent's mesh then all follow this one width.
    for (const id of STENT_SWITCH) {
      const x = from?.[id], y = this.params[id];
      if (!x || !y || !!x.on === !!y.on) continue;
      for (let i = legs.length - 1; i >= 0; i--) if (legs[i].path[0] === id && legs[i].key === 'd') legs.splice(i, 1);   // (its width is eased by this leg alone)
      legs.push({ path: [id], key: 'd', from: x.on ? x.d : STENT_CLOSED_D, to: y.on ? y.d : STENT_CLOSED_D, drop: false, fin: { on: !!y.on, d: y.d } });
      this.params[id].on = true;
    }
    for (const id of SURGICAL_SWITCH) {
      const x = !!from?.[id], y = !!this.params[id];
      if (x === y) continue;
      (this._open ||= {})[id] = x ? 1 : 0;
      legs.push({ open: true, path: [], key: id, from: x ? 1 : 0, to: y ? 1 : 0, drop: true, fin: null });
      this.params[id] = true;   // (in until it has closed; its share of the way open is _open[id])
    }
    if (!legs.length) return;
    this._ease = { legs, left: 1, to: target };
    this.easeStep(0);
  }
  easing() { return !!this._ease; }
  /** The params a live change is easing toward (this.params once it has landed). */
  paramsTarget() {
    if (!this._ease) return this.params;
    const p = structuredClone(this.params);
    for (const l of this._ease.legs) {
      if (l.open) { p[l.key] = !!l.to; continue; }
      const o = l.path.reduce((q, k) => q[k], p); if (l.drop) delete o[l.key]; else o[l.key] = l.to; if (l.fin) Object.assign(o, l.fin);
    }
    return p;
  }
  easeStep(dt) {
    const e = this._ease;
    if (!e) return;
    e.left *= Math.exp(-dt / PARAM_EASE_S);   // (exact: the same ease whatever the step, engine review L1)
    const done = e.left < 1e-3;
    for (const l of e.legs) {
      if (l.open) {
        const k = done ? l.to : l.to + (l.from - l.to) * e.left;
        if (!done) { (this._open ||= {})[l.key] = k; continue; }
        this.params[l.key] = !!l.to;
        if (this._open) { delete this._open[l.key]; if (!Object.keys(this._open).length) this._open = null; }
        continue;
      }
      const o = l.path.reduce((q, k) => q?.[k], this.params);
      if (!o) continue;
      if (done && l.drop) delete o[l.key];
      else o[l.key] = done ? l.to : l.to + (l.from - l.to) * e.left;
      if (done && l.fin) Object.assign(o, l.fin);
    }
    if (done) this._ease = null;
  }

  /** Load a preset: healthy reset, apply params, run the disease clock for its chronic days. `preset` is a patient made at run time (scenario.js presetFromPatch) in place of the one `id` names. */
  loadPreset(id, /** @type {{ days?: number, preset?: object }} */ { days, preset } = {}) {
    const steps = this.loadPresetSteps(id, { days, preset });
    let next;
    do { next = steps.next(); } while (!next.done);
    return next.value;
  }

  *loadPresetSteps(id, /** @type {{ days?: number, preset?: object }} */ { days, preset } = {}) {
    const pr = preset || PRESETS.find((x) => x.id === id);
    // (A renamed or mistyped id must not open as the healthy patient, whose numbers look plausible: 25 Dec 2026 review F5.)
    if (!pr) throw new Error(`Unknown preset: ${id}`);
    const params = followAlbumin(pr.apply(defaultParams()), null);
    oneBetaBlocker(params, null);
    params.seed = this.params.seed;
    this.params = defaultParams();
    this.params.seed = params.seed;
    this.reset(params.seed);
    this.params = params;
    // (A preset's extra volume, a failing heart's salt and water, is the patient's own: the tissues do not refill it away over its days.)
    if (pr.volume) this.retain(pr.volume);
    this.settle();
    // The kidney keeps the books from the patient's first day: the years of disease a preset runs are where the plasma expansion, the ascites and the
    // albumin pools come from (kidney.js), not targets set on the way.
    kidneyStart(this);
    const n = days ?? pr.days;
    if (n > 0) yield* this.advanceDaySteps(n, { noRupture: true, silent: true });
    // What the patient has now, after the years of disease (a pregnancy): set once the disease clock has run.
    if (pr.now) Object.assign(params, deepMerge(params, pr.now));
    // (Years of disease: the anemia of liver disease is complete, and the red cell mass sits at the marrow's set point.)
    this.slow.marrow = this.marrowTarget(); this.blood.own = this.blood.rbc;
    // (A preset is a patient at rest: a fading drug it names has long since faded, drugCourse.)
    this.drugCourse(Infinity);
    // Day steps relax only roughly; start from a true equilibrium so a before/after comparison
    // (e.g. closing a shunt) shows the intervention, not leftover relaxation.
    this.settle();
    this.blood.ref = this.bloodVolume(); this.blood.inf0 = this.blood.infused; this.blood.fillRef = this.blood.loadRef = this.raFill(); this.blood.baroRef = this.baro;
    this.blood.fillVolume = this.blood.ref;   // Pair with fillRef. The separate refill target moves with retained plasma.
    this.restartClock();
    this.eventLog = [];
    this.newEvents = [];
    this.evState = {}; this.evAvg = null; this.vGrow = { VAR: 1, GV: 1 };
    detectEvents(this, true);
    this.newEvents = [];
    return params;
  }

  // ───────────────────────── derived params ─────────────────────────
  drugEffects() {
    const e = { hr: 1, contr: 1, spl: 1, sys: 1, sin: 1, baroHr: 1, baroSlow: 1, baroContr: 1, b1: 0, renin: 0 };
    // (for-in, not Object.entries: these two are asked at every step, and a list of pairs each time was garbage for the collector. The same keys in the same order.)
    const drugs = this.params.drugs;
    for (const k in drugs) {
      if (!drugs[k] || !this.K.DRUGS[k]) continue;
      const d0 = this.K.DRUGS[k], g = (k === 'propranolol' || k === 'carvedilol') ? Math.min(this.params.nsbbGain ?? 1, d0.gainMax ?? Infinity) : 1;
      // (nsbbGain: a stronger or weaker responder to a beta-blocker, the portal side of its effect scaled; 1 leaves it as it was)
      // (28 Nov 2026: carvedilol's systemic vasodilation, `sys`, scales with the responder too: a non-responder gains no blood pressure fall and no HVPG fall from it, which the
      // retune to a 6 mmHg fall of the mean arterial pressure (C8) would otherwise have given them: their HVPG fell 14% instead of 5%.)
      // (3 Dec 2026, his ruling Q1 A: a stronger responder has a stronger PORTAL answer, never a stronger systemic one. The vasodilation stops at the usual
      // responder's (g 1), so at "Strong responder" (g 2) the mean arterial pressure stays above 65 and the heart rate and cardiac output never rise above
      // the untreated patient's; scaled past 1 it fell to 64 with the heart at 89 and the output at 9.3 L/min, and at g 3 `sys` went negative and the solver failed.)
      const gs = Math.min(g, 1);
      const d1 = g === 1 ? d0 : { ...d0, spl: 1 + (d0.spl - 1) * g, sin: 1 - (1 - d0.sin) * g, sys: k === 'carvedilol' ? 1 - (1 - d0.sys) * gs : d0.sys };
      // (A drug that fades while it is still given (DRUGS[k].fade): every step it takes away from 1 is scaled by the share of its effect left, drugShare.)
      const f = this.drugShare(k), d = f === 1 ? d1 : fadeDrug(d1, f);
      e.b1 = Math.max(e.b1, (d1.b1 ?? 0) * f);
      // The kidney's share of the blockade (kidney.js kidneyTerms): a drug's own `renin`, else its beta-1 share.
      e.renin = Math.max(e.renin, (d1.renin ?? d1.b1 ?? 0) * f);
      e.hr *= d.hr; e.contr *= d.contr; e.spl *= d.spl; e.sys *= d.sys; e.sin *= d.sin; e.baroHr = Math.min(e.baroHr, d.baroHr); e.baroSlow = Math.min(e.baroSlow, d.baroSlow ?? 1); e.baroContr = Math.min(e.baroContr, d.baroContr ?? 1);
    }
    return e;
  }

  /** The share of drug k's effect it has now, 0 to 1: 1 for a drug that does not fade, else keep + (1 - keep) * (1 - D), D its tolerance (drugCourse). */
  drugShare(k) {
    const fd = this.K.DRUGS[k]?.fade;
    if (!fd) return 1;
    const D = clamp(this.slow.drugD?.[k] ?? 0, 0, 1);
    return fd.keep + (1 - fd.keep) * (1 - D);
  }
  /** The time course of the drugs that fade while still given (DRUGS[k].fade: desensitization, tachyphylaxis). `sec` seconds of the patient's own time pass:
   *  a drug that is on builds tolerance toward 1 with fade.tauS, one that is off loses it with fade.recoverS; exact, so the same whatever the steps (sec Infinity: at rest).
   *  Only the patient's time moves it: the live (bedside) steps, the disease clock (slowStep), a preset (a patient at rest) and elapseDrugs. The quiet steps of a settle or a
   *  relax are a numerical device and leave it where it is, as they leave the clock; so are live steps taken while `courseHeld` is set (a run-in that lets the shown means
   *  fill, worker-core.js bedsideRun, or a copy that replays the beat for a history or a wave: the patient's drugs stand where they were) (5 Dec 2026, root cause 5 of the validation ledger: held, octreotide's fall lasted for ever). */
  drugCourse(sec) {
    if (!(sec > 0)) return;
    const D = this.slow.drugD || (this.slow.drugD = {});
    for (const k in this.K.DRUGS) {
      const fd = this.K.DRUGS[k].fade;
      if (!fd) continue;
      const on = !!this.params.drugs?.[k], was = D[k] ?? 0;
      const a = Math.exp(-sec / (on ? fd.tauS : fd.recoverS));
      const now = on ? 1 - (1 - was) * a : was * a;
      if (now < 1e-9 && !on) delete D[k]; else D[k] = now;
    }
  }
  /** Bedside time with the patient at rest: `sec` seconds pass for the drugs' time courses (drugCourse), and the circulation is settled where they leave it.
   *  Nothing else is run on: the ascites, the refill of plasma, a bleed and the infusions do not move (the validation ledger's drugMinutes step). */
  elapseDrugs(sec) {
    this.drugCourse(sec);
    this.settle();
  }

  /** The cirrhotic sinusoids' tone with part of the spleen embolized, its artery tied or the spleen out, over their tone with the whole spleen perfused (SPLEEN_TONE). */
  spleenTone() {
    const rx = this.params.splenicRx | 0;
    if (!rx) return 1;
    const v = Math.pow(Math.max(1, this.slow.spleen / SPLEEN_BED.from), 3), left = rx === 2 ? 0 : rx === 3 ? SPLENIC_TIE.left : 1 - SPLEEN_INFARCT.share;   // (tied: the share the collaterals still perfuse, SPLENIC_TIE)
    const tone = (extra) => 1 + SPLEEN_TONE.perVolume * clamp(extra, 0, SPLEEN_TONE.upTo);
    return tone(left * v - 1) / tone(v - 1);
  }

  zoneMult(lobe, zone) {
    const p = this.params, s = p.cirrhosis;
    const sinM = 1 + 20 * Math.pow(s, 2.5) * this.spleenTone();
    let cz = { pre: 1 + 2 * s, sin: sinM, post: 1 + 2 * s, inter: sinM }[zone];
    // (Porto-sinusoidal vascular disorder: the portal venules' and the perisinusoids' own rise, on top of whatever the cirrhosis setting gives, scenario.js PSVD.)
    if (p.psvd > 0) { if (zone === 'pre') cz *= psvdPre(p.psvd); else if (zone === 'sin' || zone === 'inter') cz *= psvdSin(p.psvd); }
    const user = lobe === 'R' || lobe === 'L' ? p.fibrosis[lobe][zone] ?? 1
      : 0.5 * ((p.fibrosis.R.sin ?? 1) + (p.fibrosis.L.sin ?? 1));
    let m = cz * user;
    if (zone === 'sin' || zone === 'inter') m *= this._drug.sin;
    // (A smaller liver has as many fewer vessels side by side: every zone's resistance over its share of a whole liver, graft.js.)
    const size = p.liverSize ?? 1;
    return size === 1 ? m : m / size;
  }

  /** The hematocrit as a healthy marrow would hold it (RED): what the viscosity and a bleed's red cell account read. */
  hctEq() {
    const u = this.pregnancyPlasma();
    return clamp((this.blood.rbc + PREGNANCY.rbc * u) / (this.bloodVolume() + u), 0.05, 0.8);
  }
  /** The hematocrit the patient has: the anemia of liver disease (slow.marrow) included. */
  hct() {
    const u = this.pregnancyPlasma();
    return clamp(this.marrow() * (this.blood.rbc + PREGNANCY.rbc * u) / (this.bloodVolume() + u), 0.05, 0.8);
  }
  /** Pregnancy's blood held in widened veins (mL): in the circulation but adding no pressure, so it is counted out of
   *  bloodVolume (and so out of what the bleeding reflexes measure) and added back where the volume is shown. */
  pregnancyPlasma() { return PREGNANCY.plasma * pregnancyLevel(this.params.gestation); }
  bloodVolume() {
    let s = 0;
    for (let i = 0; i < this.N; i++) s += this.V[i] - this.Vbase[i];
    // (The lungs' and the ventricle's share of the beat, lvStep: blood out of the nodes, a few mL either way.)
    if (this.lv) s += this.lv.vp + this.lv.vv;
    return BLOOD_BASE + s - (this.blood.shift || 0) + (this.blood.pool || 0);   // (SPIKE kidney.js: the splanchnic pool's blood, fork G)
  }
  viscosity() { return clamp(1 + 1.6 * (this.hctEq() - HCT_BASE), 0.5, 1.6); }
  marrow() { return this.slow.marrow ?? 1; }
  /** The marrow's set point now (RED): a share of the healthy red cell mass, lower with the cirrhosis and a large spleen. */
  marrowTarget() {
    const c = this.params.cirrhosis || 0, sp = this.params.splenicRx === 2 ? RED.spleenFrom : this.slow.spleen;
    return clamp((1 - RED.cirr * c * c - RED.spleen * Math.max(0, sp - RED.spleenFrom)) * (1 - (this.params.anemia || 0)), RED.min, 1);
  }
  /** The red cell mass the marrow restores (blood.own, in rbc's units): the healthy one, with the red cells of the body's own volume
   *  added since (addVolume's silent plasma: the chronic plasma expansion, a pregnancy, a preset's retained volume). */
  ownRbc() { return this.blood.own ?? BLOOD_BASE * HCT_BASE + (this.blood.preg || 0) * HCT_BASE * 0.7; }
  /** The volume the tissues refill toward (mL, as bloodVolume counts it). */
  refillTarget() { return this.blood.ref ?? BLOOD_BASE; }
  /** Hemoglobin (g/dL) once the plasma has refilled (or the extra left) at the red cells there are now: where the reading is heading. */
  hbSettled() {
    const u = this.pregnancyPlasma();
    return (clamp(this.marrow() * (this.blood.rbc + PREGNANCY.rbc * u) / (Math.max(1000, this.refillTarget()) + u), 0.05, 0.8) * 100) / 3;
  }
  /** Transcapillary refill (RED.refillTau) over sec seconds of the patient's own time: plasma, no red cells. */
  plasmaRefill(sec, bounded = false) {
    // The transient saline excess has its own distribution clock.
    const def = this.refillTarget() - this.bloodVolume() + (this.blood.salineExcess || 0);
    if (!(Math.abs(def) > 0.05) || !(sec > 0)) return;
    const wanted = def * (1 - Math.exp(-sec / RED.refillTau));
    const mv = bounded ? clamp(wanted, -this.bloodRoom(), Math.max(0, this.slow.kid.vi + this.K.KID.viDry)) : wanted;
    const v0 = this.slow.kid ? this.bloodVolume() : 0;
    for (const id of ['UPPV', 'LOWV']) this.shiftVolume(id, mv / 2);
    this.blood.refill = (this.blood.refill || 0) + mv;
    // (The plasma that refills comes out of the interstitium (kidney.js), not from nowhere: +909 mL within a day of a 1 L bleed before this.)
    if (this.slow.kid) kidneyTransfer(this, this.bloodVolume() - v0);
  }

  // Reduce only the sustained preload gain during net vascular expansion.
  // At equal volume a shunt, breathing or the pulse's mean pressure offset
  // alone cannot engage this correction. Quadratic onset gives zero slope at
  // zero load even when quiet and beating RA pressures differ. This smooth
  // interpolation is a hypothesis, independent of patient and fluid type.
  fillingShift() {
    const { fillRef, fillVolume } = this.blood;
    if (fillRef == null || fillVolume == null) return 0;
    const x = this.expandedVolume() / FILL_VOLUME_SCALE;
    if (x <= 0) return 0;
    const weight = x * x / (1 + x * x);
    return (1 - FILL_SLOPE_RATIO) * weight * this.loadFill();
  }
  /** The right atrium's filling above what it was before the load, mmHg: against blood.loadRef, which follows the atrium while the volume is the patient's own and holds
   *  still under a load or a deficit, so a drug, a TIPS or months of retention before the load are not read as the load's (22 Dec 2026; fillRef for a snapshot without it). */
  loadFill() { return Math.max(0, this.raFill() - (this.blood.loadRef ?? this.blood.fillRef)); }

  heartState() {
    const d = this._drug, p = this.params, b = this.baro;
    // Chronic sympathetic drive in cirrhosis (tracks the splanchnic vasodilation): a resting heart rate
    // in the 70s to 80s in decompensated disease, as at the bedside. It sets the rate only, not the
    // pump capacity, so pressures and flows are unchanged. (1.0 per unit of the tone's fall, from 1.4 with the reflex's arm on the heart (REFLEX.cardiac):
    // the full arm took about 6 beats off the decompensated patient's rate at rest, whose arterial pressure sits above the reflex's set point, and 1.4
    // had been tuned with that taken off. FITTED to rest.hr.bosch, 82.6 +/- 2.9 SEM, and the CSPH cohorts' 72 to 73.)
    const symp = 1 + 1.0 * (1 - this.slow.splTone);
    // Volume afferent (see RESERVOIR): the heart rate climbs with the fraction lost before the mean pressure falls.
    const vol = RESERVOIR.afferent * this.volumeDeficit() / (this.blood.ref || BLOOD_BASE);
    // A reflex speeding the heart adds beats to the resting rate rather than scaling it, and cirrhosis blunts it (lower
    // baroreflex sensitivity and chronotropic incompetence, Møller & Henriksen 2010, Heart 96:1088), by up to `chrono`
    // with the vasodilation; slowing (a high pressure) scales the rate as before.
    // (A drug can blunt the slowing alone, `baroSlow`. None does now: terlipressin's 0.5 was a stand-in for the weak arm below, REFLEX.cardiac.)
    // (The arterial baroreflex's own arm on the heart weakens with the disease, REFLEX.cardiac: `arm`. The blunting by `chrono` is the heart's
    // own answer to any drive to speed it, so it takes the volume afferent's as well.)
    const vaso = clamp((1 - this.slow.splTone) / 0.45, 0, 1), arm = 1 - this.K.REFLEX.cardiac * vaso;
    // Preserve the preset's tonic pressure drive. Only the additional
    // withdrawal below that drive changes the incremental cardiac interval.
    const withdrawal = Math.max(0, Math.min(1, this.blood.baroRef ?? b) - b);
    const reflex0 = 0.9 * (b + withdrawal - 1) * arm + vol, reflex = reflex0 * d.baroHr * (reflex0 < 0 ? d.baroSlow : 1);
    const blunt = 1 - RESERVOIR.chrono * vaso;

    // Pregnancy adds beats to the resting rate and strengthens the heart; like the chronic drive, the beats it adds do not
    // add pump capacity. (At 0 weeks `rest` is the rate as before: HR_REST · symp.)
    const pg = pregnancyLevel(p.gestation), add = PREGNANCY.hr * pg, rest = HR_REST * symp + add;
    const tonic = HR_REST * (reflex > 0 ? symp + reflex * blunt : symp * (1 + reflex)) + add * (reflex > 0 ? 1 : 1 + reflex);
    // Invert the same filtered pressure command as the vascular reflex.
    // Møller 2007 (PMID 17293491): median supine sensitivity, ms/mmHg.
    const extraRR = withdrawal * this.mapSetOf() / 4 * (14.3 + (3.7 - 14.3) * vaso) * d.baroHr * d.baroSlow;
    const slower = tonic / (1 + tonic * extraRR / 60000);
    // The net change in rate per mmHg of filling during dextran loading, as the
    // paper measured it (PMID 6184163): 81 to 95 beats over 3.2 to 12.3 mmHg.
    const ref = this.blood.fillRef, fill = ref == null ? 0 : Math.max(0, this.raFill() - ref);
    const healthyGain = ((1 / 81 - 1 / 95) / (12.3 - 3.2)) * 81 * 95;
    const drive = fill * (healthyGain + vaso * (this.K.REFLEX.stretch - healthyGain));
    const reserve = this.K.REFLEX.stretchCap, stretch = reserve > 0 ? blunt * drive / (1 + drive / reserve) : 0;
    const hr = clamp(d.hr * (slower + stretch), 38, 170);
    // (The reflex's inotropic arm is sympathetic, through β1 alone, so a beta-blocker takes it off as far as it blocks β1: `baroContr`, scenario.js BETA1. Unblocked,
    // it gave back a third of propranolol's fall in force as the pressure dipped, and the output fell 7 % where the cohorts measured 17 to 23 %.)
    const contr = p.contractility * (1 + PREGNANCY.contr * pg) * d.contr * clamp(1 + 0.35 * (b - 1) * arm * d.baroContr, 0.6, 1.6);
    const cap = contr * Math.pow(hr / rest, 0.6) * (1 - 0.3 * p.tr) * (1 - PERICARDIAL_FILL * p.pericardial);
    return { hr, cap };
  }

  // ───────────────────────── externals ─────────────────────────
  computeExt(t) {
    const p = this.params;
    this._extAsc = this.slow.ascites;
    let ppl = 0, iapResp = 0;
    if (p.respiration && !this.quiet) {
      const s = Math.sin((2 * Math.PI * t) / 4);
      ppl = -2 * p.respDepth * s;
      iapResp = 1 * p.respDepth * s;
    }
    let vals = 0;
    if (t < this.valsalva.until && !this.quiet) vals = 30 * this.strainLevel(t);
    this.iap = iapFromAscites(this.slow.ascites) + PREGNANCY.iap * uterusLevel(p.gestation) + iapResp + vals;
    const iapDev = this.iap - 5;
    // The chest takes THORAX.share of the belly's standing pressure above rest through the diaphragm (no breath's or strain's share: those reach the
    // chest on their own, ppl and vals), so the calm pleural pressure, the atrium's outside pressure and the chest veins' rise as the belly fills.
    const standing = iapFromAscites(this.slow.ascites) + PREGNANCY.iap * uterusLevel(p.gestation) - 5;
    const chest = this._chestCalm = standing > 0 ? this.K.THORAX.share * standing : 0;
    const pplDev = ppl + vals + chest;
    // (The belly's standing pressure above rest, without the breath's share and a strain's: the liver's tissue ('liv') takes it whole and the hepatic
    // veins ('dia') DIA.share of it. A breath and a strain move them as they moved before the belly's pressure reached them: the hepatic veins with the
    // belly's swing, the sinusoids with none. With the breath shared too, the healthy portal vein's beat pulsatility fell from 0.31 to 0.16 and it read
    // monophasic (app test doppler-portal-phasic, 5 Dec 2026).)
    const still = this._iapStillDev = iapDev - iapResp - vals;
    let raExt = pplDev + 12 * p.pericardial;
    const raW = this.pulsing() ? raWave(this.phase()) : 0;
    raExt += raW;
    // (The breath's and the beat's share of the outside pressures, so the shown readings can start from the calm ones: calmExt.)
    this._swing = this._swing || { ppl: 0, iap: 0, ra: 0 };
    this._swing.ppl = ppl; this._swing.iap = iapResp; this._swing.ra = raW;
    for (let i = 0; i < this.N; i++) {
      const ext = NODES[i].ext;
      this.ext[i] = ext === 'abd' ? iapDev - this.breathOff[i] * iapResp
        : ext === 'liv' ? still + BREATH_BELLY.liver * iapResp + this.beatLiver() * raW
        : ext === 'dia' ? this.diaExt(iapDev, still)
        : ext === 'thor' ? pplDev
        : ext === 'eso' ? pplDev + (gastricUp(p) ? 40 : 0)   // (the first step: the gastric balloon, drawn up against the cardia, presses on the veins there; the esophageal balloon, the second, presses on the varices themselves)
        : ext === 'gas' ? iapDev + (gastricUp(p) ? 45 : 0)
        : 0;
    }
    this.ext[this.ni.RA] = raExt;
  }

  /** Cardiac phase 0..1, integrated so heart-rate changes never jump the phase. */
  phase() {
    return this.cyc - Math.floor(this.cyc);
  }

  extFor(kind, ext = this.ext, iap = this.iap) {
    const iapDev = iap - 5;
    const still = iap === this.iap ? this._iapStillDev ?? iapDev : iapDev;
    return kind === 'abd' ? iapDev : kind === 'liv' ? still : kind === 'dia' ? this.diaExt(iapDev, still) : kind === 'hiatus' ? this.diaExt(iapDev, still) : kind === 'thor' ? ext[this.ni.SVC] : kind === 'eso' ? ext[this.ni.VAR]
      : kind === 'gas' ? ext[this.ni.GV] : 0;
  }
  /** A node's outside pressure, mmHg absolute (topology.js FRAME step 1): the deviation the tube laws read (ext) plus its compartment's resting pressure. */
  outsideAbs(i, ext = this.ext) { return ext[i] + (this.K.FRAME.REST[NODES[i].ext] ?? 0); }
  /** The share of the atrial wave the liver's own vessels take (BEAT_LIVER): its share, less BEAT_LIVER.fibrosis of it at full cirrhosis (a fibrotic liver takes up the beat: without it the
   *  portal vein's beat pulsatility rose again from cirrhosis 0.85 to 0.98, only because its mean velocity falls, test/portal-beat-cirrhosis.mjs asks it never to grow as the liver stiffens). */
  beatLiver() { return BEAT_LIVER.share * Math.max(0, 1 - BEAT_LIVER.fibrosis * this.params.cirrhosis); }
  /** The outside pressure of the vessels at the diaphragm ('dia': the hepatic veins' outlets, the caudate veins), mmHg above rest: DIA.share of the
   *  belly's standing pressure and the rest of the calm chest's (THORAX), with the belly's breath and strain (iapDev − still). The one formula for it:
   *  ivcAtHepaticVeins reads the same blend, so the PPG's and HVPG's reference and the veins' own outside pressure cannot part as the chest rises. */
  diaExt(iapDev, still) { return iapDev - (1 - this.K.DIA.share) * (still - (this._chestCalm || 0)); }
  /** The outside pressures without this moment's breath and beat (computeExt's swing taken off): where the shown readings start. */
  calmExt(out) {
    const w = this._swing || { ppl: 0, iap: 0, ra: 0 };
    for (let i = 0; i < this.N; i++) {
      const k = NODES[i].ext;
      out[i] = this.ext[i] - (k === 'abd' ? (1 - this.breathOff[i]) * w.iap : k === 'gas' ? w.iap : k === 'thor' || k === 'eso' ? w.ppl : k === 'dia' ? w.iap : k === 'liv' ? BREATH_BELLY.liver * w.iap + this.beatLiver() * w.ra : 0);
    }
    out[this.ni.RA] = this.ext[this.ni.RA] - w.ppl - w.ra;
    return out;
  }

  // ───────────────────────── conductances ─────────────────────────
  computeG(P) {
    const p = this.params;
    this.holdOstia();
    const visc = this.viscosity(), custom = p.customShunts, clear = !anyNarrowed(p.stenosis) && !anyNarrowed(p.thrombus);
    this.readEdgeState(P);
    this.wf.fill(0);
    for (let k = 0; k < this.E; k++) {
      const e = EDGES[k];
      const f = this.edgeF[k], t = this.edgeT[k];
      let R = this.Rbase[k];
      // (A bed's venules carry its share as its arterioles do, so each bed's capillary pressure, which the gut's lymph reads, is not moved by the share: SPLEEN_BED.)
      if (this.bedVeinE[k]) R *= this.bedVeinE[k] === 1 ? 1 / this._edge.bed : this._edge.gut;
      if (k === this.kPVT && p.pvWidth !== e.d) R *= Math.pow(e.d / p.pvWidth, 4);   // (the portal trunk's own width: Poiseuille, as the Rex graft's; at its typical 12 mm nothing changes)
      switch (e.kind) {
        case 'arteriole': R = this.arterioleR(e, f, t, R, P); break;
        case 'artery': break;
        case 'vein': case 'diode': R = this.veinR(k, e, f, t, R, P); break;
        case 'liver': R = this.liverR(e, f, t, R, P); break;
        case 'collateral':
          if (!edgePresent(e, p) || isOccluded(p, e.id)) { this.G[k] = 0; continue; }
          R = this.collateralR(k, e, f, t, P);
          break;
        case 'wedge': this.G[k] = this.wedgeG(e); continue;
        // (The stent tool's vessels are most of the graph and almost all shut: one not placed has no conductance, and nothing about it is read.)
        case 'shunt': this.G[k] = e.shunt === 'custom' && !custom?.[e.id] ? 0 : this.shuntG(k, e, visc); continue;
      }
      R *= visc;
      if (this.gapShare[k] > 0) this.gapR[k] = this.wf[k] ? 0 : R * this.gapShare[k];   // (the gap's share, GAP_TAU; not while the edge is a waterfall: there it stays in the resistance)
      // A clot or a narrowing of a vein cut by junctions sits on the one piece its table rows name (`clotOn`, junctions.js: the piece marked `clot`) and adds the whole vein's
      // resistance there: the other pieces stay open (the portal trunk's clot lies past the coronary vein's mouth, so the way out to the varices stays open; a hepatic
      // vein's lies at its ostium, past the TIPS's outlet).
      const sf = clear || (e.part && !e.clot) ? 1 : this.lumenFactor(e.id);
      if (sf === Infinity) { this.G[k] = 0; continue; }
      if (sf !== 1) R += (sf - 1) * R * (this.hostR[k] / this.Rbase[k]);
      this.G[k] = this.tiedE[k] ? this.tiedG(e, R) : 1 / R;
    }
  }

  /** computeG's first reading: the ostia the covered stents hold open now (this._heldOstia, read by veinR). */
  holdOstia() {
    const p = this.params;
    const held = this._heldOstia || (this._heldOstia = new Set());
    held.clear();
    for (const k of this.coveredStents) {
      const e = EDGES[k], on = e.shunt === 'tips' ? p.tips?.on : e.shunt === 'dips' ? p.dips?.on : !!p.customShunts?.[e.id];
      const o = on ? this.ostiumOf[this.edgeT[k]] : -1;
      if (o >= 0) held.add(o);
    }
  }

  /** What every vessel of one computeG pass reads (this._edge, written in place): the arterioles' tones, the belly's lift, the caudate's dent and each compartment's outside pressure. */
  readEdgeState(P) {
    const p = this.params, d = this._drug, c = this._edge;
    const pg = pregnancyLevel(p.gestation);
    // (A meal dilates the gut arterioles less the more cirrhosis has dilated them already: scenario.js, MEAL_TONE.)
    const meal = 1 - (1 - MEAL_TONE) * (p.meal || 0) * clamp(1 - MEAL_BLUNT * (1 - this.slow.splTone), 0, 1);
    // (The lower arterial pressure of the hyperdynamic circulation (mapSetOf) drives the gut arteries less: their tone falls with
    // it, a little more than in proportion, so the splanchnic inflow, the portal pressures and the slow portal vein of a disease
    // stay those tuned at 93 mmHg: decompensated cirrhosis 0.76 L/min and 14.8 cm/s against 0.74 and 14.2 before.)
    // Acute direct V1 action is an extra resistance on top of sympathetic
    // tone: withdrawing sympathetic tone cannot turn off a receptor agonist.
    const bolus = p.drugs.terlipressin && this.K.DRUGS.terlipressin.bolus;
    const splBase = p.splanchnicTone * meal * (1 - PREGNANCY.spl * pg) * this.slow.splTone;
    const splReflex = Math.pow(this.baro, 0.6);
    const spl = (bolus ? splBase * (splReflex + d.spl - 1) : splBase * d.spl * splReflex) * (this.mapSetOf(true) / MAP_SET) ** 1.25;   // (the hyperdynamic reset only: pregnancy's own lower set point does not feed the gut less, so the portal numbers of the pregnancy patient stay those tuned)
    // Chronic portal hypertension dilates systemic arterioles too (nitric oxide spill-over), not only the
    // splanchnic bed: SVR falls and, with the expanded plasma volume, cardiac output rises (hyperdynamic circulation).
    const sysBase = p.systemicTone * (1 - PREGNANCY.sys * pg);
    const sys = (bolus ? sysBase * (this.baro + d.sys - 1) : sysBase * d.sys * this.baro) * (1 - SYS_DILATION * (1 - this.slow.splTone));
    c.bed = Math.pow(Math.max(1, this.slow.spleen / SPLEEN_BED.past), SPLEEN_BED.power);   // (the spleen's vascular bed over a healthy one's: SPLEEN_BED)
    // (The gut's arterioles give up what the larger spleen takes, as far as there is vasodilation to give up: the splanchnic inflow the cohorts fix stays the total.)
    c.gut = Math.min(Math.pow(this.slow.splTone, -SPLEEN_BED.give), 1 / Math.max(0.3, 1 - SPLEEN_TO_GUT * (c.bed - 1)));
    c.renal = renalToneOf(this);   // (the renal arterioles narrowed by the kidney's retaining drive, kidney.js)
    c.spl = spl; c.sys = sys;
    // (The caudate lobe flattens the cava behind it: the share of each piece that lies there takes flattenedR's resistance, CAUDATE.)
    const caudSq = this.caudateSqueeze(), caudR = caudSq > 0 ? flattenedR(1 - caudSq) : 1;   // (the dented stretch's resistance over its round own)
    c.caudR = caudR;
    const x = c.ext, belly = this.iap - 5, still = this._iapStillDev ?? belly;
    x[OUT.abd] = belly; x[OUT.thor] = this.ext[this.ni.SVC]; x[OUT.liv] = still; x[OUT.dia] = x[OUT.hiatus] = this.diaExt(belly, still); x[OUT.eso] = this.ext[this.ni.VAR]; x[OUT.gas] = this.ext[this.ni.GV];
    c.lift = this.bellyLift(P);
  }

  /** An arteriole's resistance (R: its resting one) at its tone, and what it drains into. */
  arterioleR(e, f, t, R, P) {
    const p = this.params, c = this._edge;
    if (e.id === 'A_SPL') R *= (p.splenicRx === 3 ? SPLENIC_TIE.R : SPLENIC_RX_R[p.splenicRx | 0] ?? 1) / c.bed; else if (e.tone === 'splanchnic') R *= c.gut;
    R *= e.tone === 'splanchnic' ? c.spl : e.tone === 'systemic' ? c.sys : Math.pow(this._drug.spl, this.K.HA_TONE.share) / this.habr;
    // (A smaller liver's arterial bed is as much smaller as its venous one, graft.js: the buffer's law is not touched.)
    if (e.tone === 'habr' && (p.liverSize ?? 1) !== 1) R /= p.liverSize;
    // The gut's and the liver's arterioles keep their flow when tense ascites lifts the pressure they drain into (BELLY_LIFT): their resistance falls
    // by the share of their driving pressure the belly has taken, so the inflow holds as the belly fills.
    // (Not the arterial plexus's outflow (topology plexus): its two ends are both in the liver, and the belly lifts them together.)
    if (e.renal) R *= c.renal;
    if (c.lift > 0 && e.tone !== 'systemic' && !e.plexus) { const dp = Math.max(1, P[f] - P[t]); R *= dp / (dp + c.lift); }
    // (A lobar artery also carries the diffuse arterioportal shunt's own feeding arterioles into the lobe's arterial plexus (topology ARTERIAL_PLEXUS): their
    // conductance, ap / (ap - 1) of the shunt's, beside the lobe's arterioles; the shunt's outlet from the plexus is ap of it. In series the two are the
    // shunt's whole conductance, so the shunt and the hepatic artery carry the flow they did from the artery itself.)
    if (e.lobar) R = 1 / (1 / R + AP_FEED * apConductance(p.cirrhosis, 0));
    if (e.tone === 'splanchnic') {
      // Venoarteriolar response: marked venous hypertension constricts the feeding arterioles.
      const ex = P[t] - this.ext[t] - (this.refP ? this.refP[t] : this.Pbase[t]);
      if (ex > 15) R *= 1 + 0.06 * (ex - 15);
    }
    return R;
  }

  /** A vein's resistance (R: its resting one) for the pressures at its ends, less the blood's viscosity; a vein that runs as a waterfall is marked (wf, wfx, wfw, wfo). */
  veinR(k, e, f, t, R, P) {
    const caudR = this._edge.caudR;
    // (The caudate lobe's dent in the cava behind it, CAUDATE: the dented stretch's own Poiseuille resistance (caudRp, mmHg.s/mL) times what the dent adds
    // over the vein's state, max(0, caudR - t): the narrower of the two governs, the lobe's dent or the vein's own collapse under the outside pressure
    // (tube factor t), so a vein the belly has already flattened past the dent is not narrowed again by it. 0 off the cava.)
    const rp = caudR > 1 ? this.caudRp[k] : 0;
    // (inSeries: the share of this piece the liver's groove holds at its resting width (bellyHeld), in series with the rest obeying the vein's own law.
    // 0 for every vein the groove does not cover, which is all but the cava's own pieces, so it is the law's own factor there.)
    const hld = this.bellyHeld ? this.bellyHeld[k] : 0;
    const x = this._edge.ext[this.outE[k]] + this.liftE[k];   // (the collapse point in the frame the vein's mechanics were set in: liftE)
    this.vx[k] = x;
    // (A held-open crossing's (tetherE) inlet is the end its blood comes from, by the flow of the step before, not by which end's pressure is higher: drained
    // to the hiatus's pressure, its ends no longer hold each other, and a short piece of the cava, cut at a junction, has its two ends within a few hundredths
    // of a mmHg. Read from the pressures, its inlet swapped ends between one solve and the next: the solves of a quiet step never met (PICARD_MAX every
    // half-second step) and the cava cycled 2.20 to 2.31 mmHg across the chest's from one 10 s step to the next, a healthy patient set to decompensated
    // cirrhosis with 9 L (test/belly-lift-rest.mjs, 7 Dec 2026). Held to the flow, they meet in 0 to 4 solves, at 2.265 ± 0.001.)
    // (and for the freed pieces of the cava, bellyE: those ARE the short junction-cut pieces the rule was written for, 20 Dec 2026.)
    const up = ((this.tetherE[k] || this.bellyE[k]) && this.Q[k] !== 0 ? this.Q[k] > 0 : P[f] >= P[t]) ? f : t, dn = up === f ? t : f;
    // Starling resistor: downstream end collapsed → flow set by upstream − external pressure. (Not a hepatic vein's ostium while a covered stent
    // drains into that vein: the stent is placed through the vein's junction with the cava and holds it open, so its outlet cannot collapse in tense
    // ascites. Engine review F-11, 5 Dec 2026, independent review B5: at 9 L the collapsed ostium took 4.2 mmHg of an 8 mm TIPS's PPG. Read from the
    // graph (this._heldOstia), so a stent-tool stent into the middle or left hepatic vein holds its own vein's ostium as the TIPS does the right's;
    // independent review F6, 5 Dec 2026.)
    // (rv: the venular disease of a lobe the vein's blood first crosses (topology `venules`, the caudate veins): that lobe's venules' resistance
    // over their resting one, read as its own 'post' vessels read it (venuleMult), on the venules' share of this vein's resting resistance
    // (venR). In series with the vein's own law, not multiplied by it, and against the inlet's drive where the vein is a waterfall (below). Not below the resting share: the vein's own law already carries its widening.)
    const rv = this.venR[k] > 0 ? this.venR[k] * Math.max(0, this.venuleMult(this.venLobe[k], f, P) - 1) : 0;
    if (this._heldOstia.has(k)) return R + rv;   // (the stent's own width holds it: its resting resistance)
    // A collapsible vein (physiology.js veinFlow): the two-end tube law down to its choke; past the choke its flow is limited, the choke's,
    // and once its outlet has collapsed it hands over within WF_BAND to the Starling resistor's, set by the upstream pressure over the outside
    // one (it jumped tenfold at the collapse point before the hand-over, every beat at an IVC web's middle). (Before 5 Dec 2026 the open
    // vein's flow fell to a third over the last mmHg before collapse, and the HVPG and PPG stepped 0.3 to 0.5 mmHg where the hepatic veins
    // and the abdominal IVC began to collapse in ascites.) tv: the vein's resistance over its resting one for that flow across its ends, to
    // which the caudate's dent and the venules add in series as they did to the two-end law's.
    const kd = KD[e.kind] ?? 0.03, u = P[up] - x, dd = P[dn] - x;
    if (this.tetherE[k] && u > 0) return this.heldCrossingR(k, up === f, x, dd, R + dentR(rp, caudR, 1) + rv);   // (held open while its belly end is above the hiatus's pressure; below it, the vein's own collapse law)
    if (this.waterfallOf(k, up, dn, u, dd, kd)) {
      const tv = (u - dd) / veinFlow(u, dd, this.Pbase[up] - this.liftE[k], this.Pbase[dn] - this.liftE[k], kd, this._choke, this._choke2);
      if (u > WF_INLET && dd < 0) {
        // Solved as a waterfall: flow = (P[up] - x) / R, so R is taken against the inlet's drive u, not the drop across the ends, and the dent and
        // the venules add to it there. (Added against the drop, they shrank in proportion as the outlet fell below the outside pressure: the
        // caudate's dent in tense ascites to 0.2 to 0.4 of itself, and the caudate's venular share with it; independent review, 6 Dec 2026.)
        const ts = inSeries(hld, tv) * u / (u - dd);
        this.wf[k] = up === f ? 1 : -1;
        this.wfx[k] = x;
        this.wfw[k] = 1;
        this.wfo[k] = 0;
        return R * ts + dentR(rp, caudR, ts) + rv;
      }
      const tm = inSeries(hld, tv);
      return R * tm + dentR(rp, caudR, tm) + rv;
    }
    const fo = inSeries(hld, tubeResistanceOnAreas(P[f] - x, P[t] - x, this.areaUpE[k], this.areaDnE[k], kd));
    return R * fo + dentR(rp, caudR, fo) + rv;
  }

  /** A held-open crossing at the diaphragm (tetherE): its resistance R stands, and as its outlet nears the hiatus's pressure (x; dd: the outlet's over it) it hands over to a waterfall. */
  heldCrossingR(k, forward, x, dd, R) {
    // (topology.js FRAME step 3: the crossing runs through the caval foramen of the central tendon, which the cava is fixed to and which holds it open:
    // it keeps its resting resistance, and once its chest end falls below the hiatus's pressure it drains to that pressure (a waterfall), so
    // the step to the chest is its resistance's at the flow (it grows with the output, as the cohorts' gap does: Bosch 1984 on propranolol,
    // RA +1.8, FHVP +1.3) plus the belly's waterfall's.)
    // (handed over smoothly across HIATUS_BAND around the collapse point, by a quintic with no kink in the weight or its slope (a linear weight left a 0.035 mmHg dip in the free hepatic pressure as the belly filled, collapse-monotone, 13 Dec): the drop to the outlet and the drop to the hiatus blend, so the solve does
    // not chatter where the resting cava sits at the hiatus's pressure)
    if (dd < HIATUS_BAND / 2) {
      const w = clamp(0.5 - dd / HIATUS_BAND, 0, 1);
      this.wf[k] = forward ? 1 : -1; this.wfx[k] = x; this.wfw[k] = w * w * w * (w * (6 * w - 15) + 10); this.wfo[k] = 1;
    }
    return R;
  }

  /** A liver vessel's resistance (R: its resting one) with its zone's disease, and a sinusoid's widening under congestion. */
  liverR(e, f, t, R, P) {
    const s = this.params.cirrhosis;
    if (e.zone === 'post') return R * this.venuleMult(e.lobe, f, P);
    R *= this.zoneMult(e.lobe, e.zone);
    if (e.zone === 'sin') {
      // Congested sinusoids dilate; capillarized (cirrhotic) sinusoids cannot. What dilates them is the pressure above the pressure the whole liver
      // drains into: a rise of the central venous pressure above its baseline, read at the suprahepatic IVC (right heart failure, constriction, an IVC web; not a TIPS, which only raises the hepatic vein it joins, and not a hepatic vein block, where the catheter reads the shut vein) lifts
      // every sinusoid together, and the liver, held by its capsule, does not swell with it (the varix above takes the same rise off its own wall).
      // Without this a congested outflow wiped out the HVPG of a cirrhotic liver: 6.4 mmHg at 40% on the slider fell to 2 with the right atrium at 24,
      // where in patients the gradient follows the sinusoidal resistance and dips only a little with the lower inflow.
      const kd = 0.08 * (1 - s);
      if (kd > 0) {
        const hv = this.ni.IVCS, rise = congestedRise(P[hv] - this.Pbase[hv]) * Math.min(1, s / SCARRED_FROM);
        const lf = this.liftN[f], lt = this.liftN[t];   // (in the frame the law was set in: liftE)
        R *= tetheredResistanceFactor(P[f] - lf - this.ext[f] - rise, P[t] - lt - this.ext[t] - rise, this.Pbase[f] - lf, this.Pbase[t] - lt, kd);
      }
    }
    return R;
  }

  /** An open collateral's resistance at its width now; one that crosses the diaphragm is marked a waterfall where its far end lies below the belly's pressure. */
  collateralR(k, e, f, t, P) {
    const dd = this.collateralD(e);
    // Collaterals cross compartments (e.g. the diaphragm): each end sees its own surroundings.
    const lf = this.liftN[f], lt = this.liftN[t];   // (in the frame the law was set in: liftE)
    let R = e.Ropen * Math.pow(e.dMax / dd, 4) * tubeResistanceFactor(P[f] - lf - this.ext[f], P[t] - lt - this.ext[t], (this.refP ? this.refP[f] : this.Pbase[f]) - lf, (this.refP ? this.refP[t] : this.Pbase[t]) - lt, KD.collateral);
    R /= this.patency(e);
    // (topology.js FRAME step 3: a collateral that leaves the belly for the chest cannot drain below the belly's absolute pressure at the diaphragm.)
    if (this.crossE[k]) {
      const xa = this._edge.ext[this.outE[k]] + this.K.FRAME.REST.abd + this.K.FRAME.pcrit;
      if (P[f] > xa && P[t] < xa) { this.wf[k] = 1; this.wfx[k] = xa; this.wfw[k] = 1; this.wfo[k] = 0; }
    }
    return R;
  }

  /** A wedge branch's conductance: the leak past the wedge closes as the liver scars, and the way out is shut while the balloon is up in its vein. */
  wedgeG(e) {
    const s = this.params.cirrhosis, cath = this.params.catheter;
    let g = e.G;
    if (e.role === 'leak') g *= Math.max(0.01, (1 - s) * (1 - s));
    if (e.role === 'out' && cath.wedged && cath.vein === e.w) g = 0;
    return g;
  }

  /** A shunt's conductance: a stent's, a surgical shunt's or the arterioportal ones', 0 when it is not in. */
  shuntG(k, e, visc) {
    const p = this.params, s = p.cirrhosis;
    let g = 0;
    // Stents narrow at a short pinch (stentConductance); a surgical shunt narrows along its whole length.
    const occ = this.occlusion(e.id), stent = e.shunt === 'tips' || e.shunt === 'dips' || e.shunt === 'custom';
    if (stent && occ >= 0.995) g = 0;
    // (every shunt's resistance is the blood's: the arterioportal one too, engine review L3)
    // (the diffuse shunt from the lobe's arterial plexus, ARTERIAL_PLEXUS.ap of its conductance: the rest, its feeding arterioles, sits in the lobar artery,
    // above; the fistula of the extra shunting straight from the hepatic artery)
    else if (e.shunt === 'ap') g = ARTERIAL_PLEXUS.ap * apConductance(s, 0) / visc;
    else if (e.shunt === 'apf') g = apConductance(0, p.apShunt) / visc;
    // Diameter grades both the shunt fraction and the portosystemic gradient.
    else if (e.shunt === 'tips' && p.tips.on) g = stentConductance('tips', p.tips.d, this.Q[k], visc, occ, p, e.id);
    else if (e.shunt === 'dips' && p.dips.on) g = stentConductance('dips', p.dips.d, this.Q[k], visc, occ, p, e.id);
    else if (e.shunt === 'portocaval' && p.portocaval) g = 1 / (0.03 * visc);
    else if (e.shunt === 'dsrs' && p.dsrs) g = 1 / (0.08 * visc);
    else if (e.shunt === 'mesocaval' && p.mesocaval) g = 1 / (0.08 * visc);
    // The Meso-Rex graft: a vein of 8 mm (Poiseuille: the Warren shunt's resistance at 9 mm, scaled by (9/8)^4).
    else if (e.shunt === 'rex' && p.rex) g = 1 / (0.128 * visc);
    else if (e.shunt === 'custom' && p.customShunts?.[e.id]) g = stentConductance('custom', p.customShunts[e.id], this.Q[k], visc, occ, p, e.id);
    if (g > 0 && !stent) g /= Math.min(1e9, this.lumenFactor(e.id));
    // (a surgical shunt being put in or taken out: the share of the way it is open, easeParams)
    if (g > 0 && this._open?.[e.shunt] != null) g *= this._open[e.shunt];
    return g;
  }

  /** The conductance of a vessel a surgical shunt can tie (TIED), from its resistance R. */
  tiedG(e, R) {
    const p = this.params;
    // Surgical ligations implied by shunt procedures
    // (End-to-side only: a side-to-side portocaval shunt keeps the portal trunk, so the liver can drain back out through it.)
    // (A ligation closes as its shunt opens and opens as it closes: `tied` is the share of the way tied, the shunt's own share open while it eases, else 1.)
    const tied = (id) => this._open?.[id] ?? 1;
    if (p.portocaval && e.id === 'PV_TRUNK' && !p.portocavalSide) return (1 - tied('portocaval')) / R;
    // Warren: the splenic vein is divided between the shunt and the IMV, so the IMV still drains to the portal vein.
    if (p.dsrs && e.id === 'SV_MID') return (1 - tied('dsrs')) / R;
    // Warren: the coronary (left gastric) vein is tied off where it meets the portal vein, so the high portal pressure no longer feeds the esophageal varices through it.
    if (p.dsrs && e.id === 'LGV_CONF') return (1 - tied('dsrs')) / R;
    // ... and the stomach then drains through the short gastric veins into the splenic vein (the Warren shunt's selective decompression); otherwise they are shut.
    if (!p.dsrs && e.id === 'V_STO_SG') return 0;
    if (p.dsrs && e.id === 'V_STO_SG') return tied('dsrs') / R;
    return 1 / R;
  }

  /** The share of the cava's front-to-back diameter the caudate lobe takes (0 at its own size; CAUDATE.squeeze at full growth, with the lobe's thickness). */
  caudateSqueeze() {
    const v = this.slow.caudate ?? 1;
    return v <= 1 ? 0 : clamp(this.K.CAUDATE.squeeze * (Math.cbrt(v) - 1) / (Math.cbrt(1 + this.K.CAUDATE.grow) - 1), 0, 0.98);
  }

  /** The caudate lobe's target volume (times its own) from its share of the liver's venous outflow now (CAUDATE). */
  caudateTarget(Q = this.Q) {
    // (All the blood leaving the liver's tissue, forward or back, net at each vein outside it: caudOut.)
    const net = this.caudNet; net.fill(0);
    for (let k = 0; k < this.E; k++) if (this.caudEdge[k]) net[this.caudOut[k]] += this.caudEdge[k] * Q[k];
    let tot = 0;
    for (let i = 0; i < this.N; i++) if (net[i] > 0) tot += net[i];
    const qc = Math.max(0, Math.min(Q[this.caudK], net[this.edgeT[this.caudK]]));
    const sh = tot > 1e-6 ? qc / tot : this.caudS0;
    return 1 + this.K.CAUDATE.grow * clamp((sh - this.caudS0) / (1 - this.caudS0), 0, 1);
  }

  occlusion(id) {
    const v = partOf(id);   // (a vein cut in pieces by junctions: its clot and its narrowing are the vein's, whichever piece they sit on)
    const s1 = this.params.stenosis[v] || 0, s2 = this.params.thrombus[v] || 0;
    return 1 - (1 - s1) * (1 - s2);
  }
  /** How many times the open vessel's resistance its narrowing and its clot give (core/physiology.js lumenFactor: a clot lies on the wall and leaves a segment open, a
   *  narrowing is a ring; 5 Dec 2026). occlusion() stays the share shut, read by the events, the bypass veins' opening and a clotted shunt. */
  lumenFactor(id) {
    const v = partOf(id);
    return lumenFactor(this.params.stenosis[v] || 0, this.params.thrombus[v] || 0);
  }

  // ───────────────────────── integration ─────────────────────────
  /** One implicit (backward-Euler, Picard-linearized) step of dt seconds. A step the live clock would not take (above MAX_LIVE_DT, 0.1 s, the longest the preroll, the golden runs and the live clock use; the clock's own are 0.02, 0.008 and
   *  0.004) is taken as equal sub-steps, as a long step with the beat on was found to give readings far out of range (HVPG 531 and -19 at dt 0.5 to 1.0, 28 Nov 2026 review P-42).
   *  The quiet steps (settle, relax, the disease clock) are long on purpose and are not split; a dt that is not a number or is negative throws.
   *  A step of 0 s is no step: no time passes, so nothing moves and the state is left exactly as it was (6 Dec 2026, external review item 1: an accepted
   *  step(0) put C/dt = Infinity on the solve's diagonal and returned nonfinite pressures). test/blood-ledger.mjs. */
  step(dt) {
    this.assertSound('step');
    if (!(dt >= 0) || !Number.isFinite(dt)) throw new RangeError(`Engine.step: dt must be a finite number of seconds, 0 or more (got ${dt}).`);
    if (dt === 0) return;
    try {
      if (dt > MAX_LIVE_DT && !this.quiet && !this._sub) {
        const n = Math.ceil(dt / MAX_LIVE_DT);
        for (let i = 0; i < n; i++) this.stepOnce(dt / n);
      } else this.stepOnce(dt);
      if (!this._sub) this.followIvcRest(dt);   // (once a whole step, however it was split: a quiet step across a vein's collapse is taken again in parts)
    } catch (err) {
      // A step that throws has already moved part of the state (the beat's phase, the drugs, the infusions): the engine refuses every later step, snapshot and reading until restore or reset (review M-9).
      this.fault ||= `a ${dt} s step at t = ${this.t} s threw (${err instanceof Error ? err.message : String(err)}) with the state half advanced`;
      throw err;
    }
  }
  /** Throws when a step threw and left the state half advanced (`fault`): the state is not one the model reached, so nothing may advance it, save it or read it until restore() or reset(). */
  assertSound(/** @type {string} */ what) {
    if (this.fault) throw new Error(`Engine.${what}: ${this.fault}. Restore a snapshot or reset the engine first.`);
  }
  stepOnce(dt) {
    const N = this.N, A = this.A, b = this.b, P = this.P;
    if (!this.quiet && !this._sub && !this.courseHeld) this.drugCourse(dt);   // (the bedside seconds only: drugCourse; courseHeld, a run-in or a replay)
    this._drug = this.drugEffects();
    if (!this._sub) { this.easeStep(dt); this.carryVolume(dt); this.pregnancyVolume(dt); }
    const hs = this.heartState();
    this.hr = hs.hr;
    this.cyc = (this.cyc || 0) + dt * hs.hr / 60;
    const tNew = this.t + dt;
    this.computeExt(tNew);
    this.computeG(P);

    const pump = this.pumpAtStart(P, hs), src = this.drawSources(P, dt);

    // A diode (valved vein) is shut, its conductance × 0.002, while its gradient runs backwards. It takes its state from
    // the gradient at the start of the step; when the solved gradient disagrees (the flow reverses within the step), the
    // step is solved again with the new state, at most three solves, so the valve does not chatter open and shut on
    // alternate steps.
    const G0 = this._G0 || (this._G0 = new Float64Array(this.E)), shut = this._shut || (this._shut = new Uint8Array(this.E));
    G0.set(this.G);
    for (const k of this.diodes) shut[k] = P[this.edgeF[k]] < P[this.edgeT[k]] ? 1 : 0;
    const Pit = this._Pit || (this._Pit = new Float64Array(N)), again = this._again;
    again.valves = 0; again.solves = 0; again.alpha = 0.5; again.dLast = Infinity;
    // (The IVC-to-atrium gap rides the mean flow on a live step, GAP_TAU: its mean starts from the shown flows, the mean over the last breath and beat.)
    const gapLive = !this.quiet && this.gapEdges.length > 0;
    if (gapLive && !this.gapQ) this.gapQ = Float64Array.from(this.Qf?.length === this.E ? this.Qf : this.Q);
    for (;;) {
      A.fill(0);
      this.assembleVessels(A, b, dt, gapLive);
      this.assembleHeart(A, b, pump, src);

      solve(A, b);
      if (again.valves < 2 && this.valvesTurned(b)) {
        again.valves++;
        // Re-linearize the vessel conductances about the solved pressures for the next solve.
        Pit.set(b); this.computeG(Pit); G0.set(this.G);
        continue;
      }
      if (!this.solveAgain(b, P, dt)) break;
      this.computeG(this._Pe); G0.set(this.G); again.solves++;
    }
    // A long quiet step (settling, 5 to 10 s) that carries a vein across its collapse point, the downstream end falling
    // below or rising above the pressure outside it, can overshoot the far side and flip back on the next step: a
    // cycle that never settles (a tense belly, from ascites or late pregnancy, holds the hepatic veins at that edge).
    // When the solved step sends a vein back to the state it had the step before, the step is taken again as half-second
    // steps, which follow the vein across. (The pregnancy volume step above stands for the whole step.)
    if (this.quiet) { const dp = this._dPrev || (this._dPrev = new Float64Array(N)); for (let i = 0; i < N; i++) dp[i] = b[i] - P[i]; this._dPrevDt = dt; }
    else this._dPrevDt = -1;
    const flips = this.quiet && dt > 0.5 && !this._sub && this.collapseFlips(b);
    this.wfPrev.set(this.wf);
    if (flips) {
      this.cyc -= dt * hs.hr / 60;
      const n = Math.ceil(dt / 0.5);
      this._sub = true;
      try { for (let i = 0; i < n; i++) this.step(dt / n); } finally { this._sub = false; }
      return;
    }

    this.moveBlood(b, dt, pump, src);
    this.bookBlood(dt, src);

    this.t = tNew;
    this.controllers(dt);
    const acuteS = src.on && this.slow.kid?.colloid ? colloidStep(this, dt, src.albumin) : 0;
    if (this._runInfusions) this._pumpExchangeS += acuteS;
    if (!this.quiet) this.fastProcesses(dt, acuteS);
    if (this.pulsing()) this.trackPulsatility();
    else if (this.lv) { this.lv.gap += dt; if (this.lv.gap > BEAT_GAP_S) this.lvRelease(); }
  }

  /** The heart's pump RA to AO (this._pump, written in place), linearized about the pressures at the start of the step: its flow is a0 + dQh P[RA]; ej the ventricle's ejection with the beat on, else -1. */
  pumpAtStart(P, hs) {
    const RA = this.ni.RA, out = this._pump;
    let m = 1;
    if (this.pulsing()) {
      const ph = this.phase();
      m = fillShape(ph) + this.params.tr * 1.2 * (fillShape(ph) - systoleShape(ph));
    }
    // A shift from the previous mean is fixed during this solve, so heartFlow's
    // pressure derivative still applies and inlet collapse uses the true pressure.
    const fillShift = this.fillingShift();
    const [Qh0, dQh0] = heartFlow(P[RA] - this.ext[RA] - fillShift, hs.cap, P[RA] - this.ext[this.ni.SVC]);
    const Qh = Qh0 * m, dQh = dQh0 * m;
    // With the beat on, the aorta takes the ventricle's ejection (a flow source, lvEject) rather than the pump's flow at the same instant.
    const ej = this.pulsing() ? this.lvEject(hs, fillShift) : -1;
    out.a0 = Qh - dQh * P[RA]; out.dQh = dQh; out.ej = ej;
    return out;
  }

  /** What this step takes from and gives to the vessels (this._src, written in place): the bleed (gb, its conductance, at node bi), the infusions and the fluid shifts into the upper body (inf, mL/s),
   *  and what the ledger books after the solve (shift, deferred). `on`: the patient's own time runs. Each infusion's amount for the step is left on it (dv). */
  drawSources(P, dt) {
    const out = this._src;
    // The patient's own sources and sinks (a bleed, the infusions) run on the patient's time only. The quiet steps of a settle, a relax or the
    // disease clock's settleQuick are a numerical device that puts the clock back afterwards, so they neither bleed nor infuse: a settle with a
    // varix open took 826 mL in no time at all (6 Dec 2026, external review item 1). finishInfusions alone runs the infusions to their end on
    // purpose (`_runInfusions`). test/blood-ledger.mjs.
    // A bedside run-in or a replay (courseHeld) is display time, not pump time.
    const sources = (!this.quiet && !this.courseHeld) || this._runInfusions;
    // Bleeding sink
    let gb = 0, bi = -1;
    if (this.bleed.active && !this.quiet) {
      bi = this.ni[this.bleed.site];
      if (P[bi] - this.ext[bi] > 0) gb = this.bleed.G;
    }
    // Infusions into upper-body veins: each delivers min(what is left, rate · dt) this step, the ONE amount both the vessels and the dose ledger
    // take (the vessels had rate · dt and the ledger the capped amount, so mixed step sizes ran 300.5 mL into the circulation for 300 recorded).
    let inf = 0, extra = 0, albuminRunning = false;
    for (const f of this.infusions) {
      f.dv = sources ? Math.min(f.remaining, f.rate * dt) : 0;
      inf += f.dv;
      if (f.kind === 'crystalloid') extra += 3 * f.dv;
      if (f.dv > 0 && f.alb && (f.kind === 'albumin' || f.kind === 'albumin20')) albuminRunning = true;
    }
    if (albuminRunning) startColloid(this);
    // Only patient time outside acute colloid exchange can redistribute
    // the transient saline pool passively. All actual saline still enters.
    const active = sources && this.slow.kid?.colloid ? colloidSeconds(this.slow.kid.colloid, dt, albuminRunning) : 0;
    const saline = sources && (extra || this.blood.salineExcess) ? this.salineShift(dt - active, extra, inf) : 0;
    // An active leak and outward distribution cannot spend the same bloodRoom.
    // Let the solver determine actual blood loss before removing plasma.
    const deferred = gb > 0 ? Math.max(0, -saline) : 0;
    const shift = saline + deferred;
    inf = (inf + shift) / dt;
    out.on = sources; out.gb = gb; out.bi = bi; out.inf = inf; out.shift = shift; out.deferred = deferred; out.albumin = albuminRunning;
    return out;
  }

  /** Every compartment's compliance and every vessel's conductance laid into the solve A P = b (this.Cn, this.G and the gap's terms kept for the flows). Runs every solve. */
  assembleVessels(A, b, dt, gapLive) {
    const N = this.N, G0 = this._G0, shut = this._shut, P0 = this._P0 || (this._P0 = new Float64Array(N));
    for (const k of this.gapEdges) this.gapGl[k] = 0;   // (set again below for each gap edge this pass assembles: one shut or skipped carries none from an earlier step)
    for (let i = 0; i < N; i++) {
      const [Pk, Ps] = this.nodeK[i];
      const C = this.nodeC[i] * this.liverStiff(i);
      const ptm = ptmOf(this.V[i], C, Pk, Ps);
      P0[i] = this.ext[i] + ptm;
      const Ci = complianceAt(ptm, C, Pk, Ps);
      this.Cn[i] = Ci;
      A[i * N + i] = Ci / dt;
      b[i] = (Ci / dt) * P0[i];
    }
    for (let k = 0; k < this.E; k++) {
      let g = G0[k];
      if (g === 0) continue;
      const f = this.edgeF[k], t = this.edgeT[k];
      if (shut[k]) g *= 0.002;
      this.G[k] = g;
      // (An edge carrying the IVC-to-atrium gap, on a live step: its lumen's conductance on the drop less the gap's share at the mean flow, GAP_TAU.)
      if (gapLive && this.gapR[k] > 0 && !this.wf[k]) {
        const gl = 1 / (1 / g - this.gapR[k]), off = this.gapR[k] * this.gapQ[k];
        this.gapGl[k] = gl; this.gapOff[k] = off;
        A[f * N + f] += gl; A[t * N + t] += gl;
        A[f * N + t] -= gl; A[t * N + f] -= gl;
        b[f] += gl * off; b[t] -= gl * off;
        continue;
      }
      if (this.wf[k]) {
        const up = this.wf[k] > 0 ? f : t, dn = up === f ? t : f, x = this.wfx[k], w = this.wfw[k], gc = g * w, go = g * (1 - w) * this.wfo[k];
        A[up * N + up] += gc; b[up] += gc * x;
        A[dn * N + up] -= gc; b[dn] -= gc * x;
        if (go > 0) { A[f * N + f] += go; A[t * N + t] += go; A[f * N + t] -= go; A[t * N + f] -= go; }
        continue;
      }
      A[f * N + f] += g; A[t * N + t] += g;
      A[f * N + t] -= g; A[t * N + f] -= g;
    }
  }

  /** The pump, the bleed and the infusions laid into the solve. */
  assembleHeart(A, b, pump, src) {
    const N = this.N, RA = this.ni.RA, AO = this.ni.AO;
    A[RA * N + RA] += pump.dQh; b[RA] -= pump.a0;
    if (pump.ej >= 0) b[AO] += pump.ej;
    else { A[AO * N + RA] -= pump.dQh; b[AO] += pump.a0; }
    if (src.gb > 0) { const bi = src.bi; A[bi * N + bi] += src.gb; b[bi] += src.gb * this.ext[bi]; }
    b[this.ni.UPPV] += src.inf;
  }

  /** Sets each diode to the state the solved pressures Pn give it (this._shut); true when one turned. */
  valvesTurned(Pn) {
    const shut = this._shut;
    let turned = false;
    for (const k of this.diodes) {
      const s = Pn[this.edgeF[k]] < Pn[this.edgeT[k]] ? 1 : 0;
      if (s !== shut[k]) { shut[k] = s; turned = true; }
    }
    return turned;
  }

  /** Whether a quiet step from P, solved as b, is solved again; then this._Pe holds the pressures its conductances are taken at (this._again keeps the count and the damping). */
  solveAgain(b, P, dt) {
    // A quiet step is long (up to 10 s) beside a vein's own time constant (a few ms), and its conductances are taken at the pressures it starts from. Where
    // a vein's conductance turns steeply with its pressure (near its collapse point, under a tense belly) the solved pressures give conductances that
    // send the next step back where this one started: a cycle of two steps that never settles, the flows swinging by a third and blood lost at the junction
    // between them (the sos patient: IVC_IS 30% between alternate half-second steps, RHV_T losing blood at an outflow resistance of 40; 4 Dec 2026). So a quiet
    // step whose pressures moved takes its conductances again at the halfway pressures, damped, and is solved again until the solved pressures stop moving
    // (PICARD_TOL mmHg, PICARD_MAX solves at most): it ends at the model's fixed point, not one side of a swing. A step whose pressures did not move is solved
    // once, as before, so a steady state is the same steady state.
    // (Only a step that turns back the way the step before came is solved again: a swing reverses the pressures' change every step, a settling
    // transient keeps its direction, so the steps that are fine stay one solve each and a load costs what it did.)
    const r = this._again, N = this.N;
    if (!this.quiet || r.solves >= PICARD_MAX) return false;
    const Pe = this._Pe || (this._Pe = new Float64Array(N)), Pb = this._Pb || (this._Pb = new Float64Array(N));
    if (r.solves === 0) {
      const dp = this._dPrev, dt0 = this._dPrevDt;
      if (!dp || dt0 !== dt) return false;
      let dot = 0, n1 = 0, n2 = 0;
      for (let i = 0; i < N; i++) { const d = b[i] - P[i]; dot += d * dp[i]; n1 += d * d; n2 += dp[i] * dp[i]; }
      // (Or a step that leaves a held-open crossing in its hand-over band at the hiatus (HIATUS_BAND): its blend turns with the outlet's pressure as
      // steeply as a collapse does, and a long step taken at its starting pressures circled the fixed point in a cycle of seven steps, not two, which
      // the swing test does not see (a healthy patient set to decompensated cirrhosis with 9 L: the cava 2.07 to 2.34 mmHg across the chest's on
      // every settle, test/belly-lift-rest.mjs, once FRAME.pcrit put the resting cava in the band, 6 Dec 2026).)
      if (!(dot < -SWING_COS * Math.sqrt(n1 * n2)) && !this.inHiatusBand() || Math.sqrt(n1) < PICARD_TOL) return false;
    } else {
      let dmax = 0;
      for (let i = 0; i < N; i++) dmax = Math.max(dmax, Math.abs(b[i] - Pb[i]));
      if (dmax < PICARD_TOL) return false;
      // (Where a conductance turns more steeply than halfway damping can follow, the halfway pressures swing about the fixed point as the
      // steps did, by as much each solve (a hepatic vein's outlet near its collapse point under a tense belly: sos with every surgical shunt,
      // RHV_T 4.95 to 5.19 mmHg on alternate solves and blood lost there; 5 Dec 2026). A solve whose move did not shrink takes the next
      // linearization a shorter way toward its answer, halving the step each time, so the damping is as strong as the steepness needs.)
      if (dmax > PICARD_SHRINK * r.dLast) r.alpha = Math.max(PICARD_ALPHA_MIN, r.alpha / 2);
      r.dLast = dmax;
    }
    for (let i = 0; i < N; i++) { const pe = r.solves === 0 ? P[i] : Pe[i]; Pe[i] = pe + r.alpha * (b[i] - pe); }
    Pb.set(b);
    return true;
  }

  /** Every flow from the solved pressures Pn, and every compartment's volume and pressure after them (exactly conservative). Leaves the bleed's flow in this step in src.qb. */
  moveBlood(Pn, dt, pump, src) {
    const N = this.N, P = this.P, RA = this.ni.RA, AO = this.ni.AO, ej = pump.ej, gb = src.gb, bi = src.bi;
    const net = this._net || (this._net = new Float64Array(N));
    net.fill(0);
    for (let k = 0; k < this.E; k++) {
      const g = this.G[k];
      const f = this.edgeF[k], t = this.edgeT[k];
      let q;
      if (this.wf[k]) {
        const w = this.wfw[k];
        q = (this.wf[k] > 0 ? g * (Pn[f] - this.wfx[k]) : -g * (Pn[t] - this.wfx[k])) * w;
        if (w < 1) q += g * (1 - w) * this.wfo[k] * (Pn[f] - Pn[t]);
      } else if (g > 0 && this.gapGl[k] > 0) q = this.gapGl[k] * (Pn[f] - Pn[t] - this.gapOff[k]);   // (the gap at the mean flow, GAP_TAU)
      else q = g * (Pn[f] - Pn[t]);
      this.Q[k] = q;
      net[f] -= q; net[t] += q;
    }
    // (The mean the gap rides, GAP_TAU: on a quiet step the flow is its own mean.)
    if (this.gapQ) {
      const a = this.quiet ? 1 : 1 - Math.exp(-dt / GAP_TAU);
      for (const k of this.gapEdges) this.gapQ[k] += (this.Q[k] - this.gapQ[k]) * a;
    }
    const qh = pump.a0 + pump.dQh * Pn[RA];
    this.Qheart = qh;
    net[RA] -= qh;
    if (ej >= 0) { net[AO] += ej; this.lvStep(qh, ej, dt); } else net[AO] += qh;
    let qb = 0;
    if (gb > 0) { qb = Math.max(0, gb * (Pn[bi] - this.ext[bi])); net[bi] -= qb; }
    this.Qbleed = qb;
    // A run-in or a replay (courseHeld) shows the patient bleeding and takes no blood: the tear drains, and what leaves goes back to every vessel by its
    // share of the compliance, where a falling blood volume would have come from. (Sealed, the varix read 1 to 3 mmHg above the live model: test/slide-time.mjs, rule 6.)
    if (qb > 0 && this.courseHeld) {
      let c = 0;
      for (let i = 0; i < N; i++) c += this.Cn[i];
      for (let i = 0; i < N; i++) net[i] += qb * this.Cn[i] / c;
      qb = 0;
    }
    src.qb = qb;
    net[this.ni.UPPV] += src.inf;

    for (let i = 0; i < N; i++) {
      this.V[i] += dt * net[i];
      const [Pk, Ps] = this.nodeK[i];
      P[i] = this.ext[i] + ptmOf(this.V[i], this.nodeC[i] * this.liverStiff(i), Pk, Ps);
    }
  }

  /** Blood accounting: what the step's bleed and infusions took and gave. */
  bookBlood(dt, src) {
    const qb = src.qb;
    // (In rbc's units, RED: whole blood leaves at the healthy-marrow hematocrit, and a unit's cells count over the marrow's share.)
    if (qb > 0) { const hct = this.hctEq(); this.blood.lost += qb * dt; this.blood.rbc -= qb * dt * hct; this.bleed.total += qb * dt; if (this.slow.kid) kidneyBleed(this, qb * dt, qb * dt * (1 - hct)); }
    for (const f of this.infusions) {
      const v = f.dv;   // bag units, with transient saline booked below
      delete f.dv;
      if (!(v > 0)) continue;
      f.remaining -= v;
      this.blood.rbc += v * f.hct / this.marrow();
      this.blood.infused += v;
      if (this.slow.kid) kidneyInfused(this, f, v);   // (what ran in is booked as fluid given, with its albumin)
    }
    if (src.shift) this.bookSaline(src.shift);
    const surviving = qb > 0 ? this.salineAfterBleed(qb * dt) : 1;
    if (src.deferred) this.releaseSaline(src.deferred * surviving);
    if (src.on) this.infusions = this.infusions.filter((f) => f.remaining > 1e-6);
  }

  pulsing() { return (this.params.pulsatile || this.beat) && !this.quiet; }

  /** A lobe's central venules' resistance over their resting one (zone 'post'), read at its central veins (node i): the disease's (zoneMult), and the
   *  widening a congested outflow gives a liver not yet scarred, as its sinusoids get (computeG 'liver'). (The venules' far end is the hepatic vein, a
   *  collapsible vein with its own law: they are read at the central vein.) The 'post' vessels and every vein whose blood first crosses them (venules). */
  venuleMult(lobe, i, P) {
    const s = this.params.cirrhosis, kd = 0.08 * (1 - s);
    let m = this.zoneMult(lobe, 'post');
    if (kd > 0) {
      const hv = this.ni.IVCS, rise = congestedRise(P[hv] - this.Pbase[hv]) * Math.min(1, s / SCARRED_FROM), li = this.liftN[i], p = P[i] - li - this.ext[i] - rise;
      m *= tetheredResistanceFactor(p, p, this.Pbase[i] - li, this.Pbase[i] - li, kd);   // (in the frame the law was set in: liftE)
    }
    return m;
  }

  /** Whether a vein's flow is set by its upstream pressure alone (physiology.js veinFlow): past its choke, or with its outlet collapsed under an open
   *  inlet. 1 or 0; the chokes are left in this._choke and this._choke2 (physiology.js chokePtm, each side of the bend). u and dd: the upstream and downstream transmural pressures (u >= dd). */
  waterfallOf(k, up, dn, u, dd, kd) {
    const j = 2 * k + (up === this.edgeF[k] ? 0 : 1);
    const lf = this.liftE[k], tab = this.chokes[j] || (this.chokes[j] = chokeTable(this.Pbase[up] - lf, this.Pbase[dn] - lf, kd));   // (in the frame the law was set in: liftE)
    const c = (this._choke = tab.chokeAt(u, dd));
    this._choke2 = dd < 0 ? tab.chokeAt(u, dd, 'down') : -Infinity;   // (the peak below the tube law's bend, which only an outlet below it can pass)
    return dd < c || (dd < 0 && u > 0) ? 1 : 0;
  }

  /** Whether a held-open crossing at the diaphragm sits inside its hand-over band (computeG, HIATUS_BAND): its share drained to the hiatus strictly between 0 and 1. */
  inHiatusBand() {
    for (let k = 0; k < this.E; k++) if (this.crossE[k] && this.wf[k] && this.wfo[k] && this.wfw[k] > 0 && this.wfw[k] < 1) return true;
    return false;
  }

  /** Whether solved pressures Pn put any open vein on the other side of its collapse point (computeG's waterfall test). */
  collapseFlips(Pn) {
    const EDGE_BAND = 1;
    for (const k of this.veins) {
      if (this.G[k] === 0) continue;
      const f = this.edgeF[k], t = this.edgeT[k], x = this.vx[k];
      const up = Pn[f] >= Pn[t] ? f : t, dn = up === f ? t : f;
      // (a held-open crossing at the diaphragm hands over smoothly, HIATUS_BAND: no edge for a long step to cycle across. Not the freed pieces of the cava
      // (bellyE): nothing hands those over, and left out of this guard a tense belly's long step cycled across their collapse point and the quiet settle
      // stopped converging at 9 L and above; independent senior review, 20 Dec 2026.)
      if (this.crossE[k] && !this.bellyE[k] && EDGES[k].kind !== 'collateral') {
        continue;
      }
      const w = Pn[dn] - x < 0 && Pn[up] - x > WF_INLET ? (up === f ? 1 : -1) : 0;
      if (w !== this.wf[k] && w === this.wfPrev[k]) return true;
      // (A vein that sits within a mmHg of its collapse point is at that edge whichever side the step left it: a long step carries it across and a
      // shorter one back, three or four steps to the cycle, so the sos patient with 2 L of ascites never settled to one number. It is stepped by halves.)
      if (Math.abs(Pn[dn] - x) < EDGE_BAND && Pn[up] - x > 0.5) return true;
    }
    return false;
  }

  liverStiff(i) {
    const k = NODES[i].kind;
    if (i === this.kSPL) return this._edge.bed ?? 1;   // (a grown spleen holds as much more blood as its bed is larger, SPLEEN_BED: the reservoir that keeps the splenic artery's pulse out of the portal vein)
    // (A smaller liver holds as much less blood for a pressure, graft.js.)
    if (k === 'liver' && (this.params.liverSize ?? 1) !== 1) return (1 - 0.6 * this.params.cirrhosis) * this.params.liverSize;
    return (k === 'liver') ? 1 - 0.6 * this.params.cirrhosis : 1;
  }

  /** The flow (mL/s) the ventricle ejects into the aorta at this moment of the beat: the stroke volume it filled over the last beat, by
   *  systoleShape. The first beat (or the first after quiet steps, a slider's relax or the disease clock) starts the lungs at the pump's
   *  flow and the ventricle at the stroke volume that flow gives, and keeps what the two hold, so the blood is conserved.
   *  The start is the same at every moment of the beat and the breath: the lungs from the pump's calm flow (no atrial wave, no breath), and the
   *  ventricle's store counted as a beat begun at phase 0 counts it (full, one stroke volume, nothing yet ejected), so a beat begun at phase ph
   *  holds sv · (ph − systoleDone(ph)) more: this beat's filling so far less the part of the last stroke already ejected, taken from the aorta.
   *  Both stores keep, for as long as the beat runs, exactly what they start with relative to what they hold (lvStep's laws conserve
   *  vp − lungTau · y and vv − fill − sv · (1 − systoleDone)), so before 10 Dec 2026 a start from the flow of that instant (the x descent lifts
   *  it by half) and an empty ventricle put 0 to 150 mL into or out of the veins by the phase alone: Variceal bleed slide 14 read RA 3.7 to
   *  4.4 by where its bedside run began (test/beat-start.mjs). */
  lvEject(hs, fillShift = this.fillingShift()) {
    let lv = this.lv;
    const ph = this.phase(), hr = hs.hr;
    if (!lv || lv.gap > BEAT_GAP_S) {
      if (lv) this.lvRelease();
      const RA = this.ni.RA, w = this._swing, pRA = this.P[RA];
      const q = heartFlow(pRA - (this.ext[RA] - (w ? w.ppl + w.ra : 0)) - fillShift, hs.cap, pRA - (this.ext[this.ni.SVC] - (w ? w.ppl : 0)))[0];
      const sv = q * 60 / hr;
      lv = this.lv = { vp: 0, vv: sv * (ph - systoleDone(ph)), y: q, sv, fill: ph * sv, lastPh: ph, hi: -Infinity, lo: Infinity, sbp: NaN, dbp: NaN, beats: 0, gap: 0 };
      this.shiftVolume('AO', -lv.vv);   // (so the blood is conserved)
    }
    lv.gap = 0;
    lv.ej = lv.sv * hr / 60 * systoleShape(ph);
    return lv.ej;
  }
  /** The beat has paused (BEAT_GAP_S): the blood the lungs and the ventricle held goes back into the aorta, where the pump's flow goes while
   *  the beat is off, so the vessels and the store together hold what they held before and the next beat starts with the store empty.
   *  (relaxHidden's copy keeps the store it was restored with: its quiet relax is this model's beat running on, and the store's blood is still
   *  this model's, so handing it to the copy's vessels would carry it here twice.) */
  lvRelease() {
    const lv = this.lv, v = lv.vp + lv.vv;
    if (this._hiddenCopy || v === 0) return;
    this.shiftVolume('AO', v);
    lv.vp = 0; lv.vv = 0;
  }
  /** One step of the lungs and the ventricle: the pump's flow `qh` in, the lungs' outflow (a first-order store, ARTERY.lungTau) fills the
   *  ventricle, `ej` leaves it. At each new beat the filling becomes the next stroke volume, and the beat's peak (at the root, with Zc)
   *  and trough of the aortic pressure become its systolic and diastolic. */
  lvStep(qh, ej, dt) {
    const lv = this.lv, y = lv.y, P = this.P[this.ni.AO];
    lv.vp += (qh - y) * dt; lv.vv += (y - ej) * dt; lv.fill += y * dt;
    lv.y += (qh - y) * (1 - Math.exp(-dt / ARTERY.lungTau));
    const root = P + ARTERY.Zc * ej;
    if (root > lv.hi) lv.hi = root;
    if (P < lv.lo) lv.lo = P;
    const ph = this.phase();
    if (ph < lv.lastPh) {
      lv.sv = lv.fill; lv.fill = 0;
      if (lv.beats++ > 0) { lv.sbp = lv.hi; lv.dbp = lv.lo; }
      lv.hi = -Infinity; lv.lo = Infinity;
    }
    lv.lastPh = ph;
  }
  /** Systolic and diastolic (mmHg) now: the last whole beat's while the beat runs, else the periodic Windkessel about the MAP (pulseOf),
   *  the stroke volume the pump's mean flow gives at this heart rate. */
  bpNow(out = { sbp: NaN, dbp: NaN }) {
    const lv = this.lv;
    if (this.pulsing() && lv && lv.gap === 0 && Number.isFinite(lv.sbp)) { out.sbp = lv.sbp; out.dbp = lv.dbp; return out; }
    const AO = this.ni.AO;
    let G = 0;
    for (let k = 0; k < this.E; k++) if (this.edgeF[k] === AO) G += this.G[k];
    const q = this.COf ?? this.Qheart ?? 83.3, C = this.nodeC[AO] * this.liverStiff(AO);
    return pulseOf(this.MAPf, q * 60 / this.hr, this.hr, C, G, ARTERY.Zc, out);
  }

  /** One bedside step of the shown readings (display-mean.js): the pressures, flows, outside pressures and the abdomen's pressure, each
   *  the mean over the last breath and beat, into Pf, Qf, extf and iapf. (The dead band is on the readings as they print, holdShown, not
   *  on Pf: two neighbouring nodes held at one rounding edge read no gradient between them, and the figure reads gradients from Pf.) Whenever something else wrote Pf or Qf since (a restore, a hidden copy's relax, the quiet steps' filters), the means start
   *  over from what they hold, so a change of patient or a slider's relax shows at once, as it did. */
  shownMean(dt) {
    const N = this.N, E = this.E, n = 2 * N + E + 2;   // (P, Q, ext, the IAP, and the portal vein's Doppler velocity: pvVm)
    let dm = this._dm;
    if (!dm || dm.n !== n) {
      dm = this._dm = new DisplayMean(n);
      this._dmIn = new Float64Array(n); this._dmP = new Float64Array(N); this._dmQ = new Float64Array(E);
    }
    const v = this._dmIn, Pf = this.Pf, Qf = this.Qf;
    const arrive = this._arrive; this._arrive = false;   // (a restored slide's state, at rest: restore)
    let same = dm.seeded && this.extf?.length === N;
    for (let i = 0; same && i < N; i++) same = Pf[i] === this._dmP[i];
    for (let k = 0; same && k < E; k++) same = Qf[k] === this._dmQ[k];
    if (!same) {
      v.set(Pf, 0); v.set(Qf, N);
      this.calmExt(v.subarray(N + E, N + E + N));
      v[n - 2] = this.iap - (this._swing?.iap || 0);
      v[n - 1] = this.pvVm ?? this.dopplerVelocity('PV_TRUNK');
      dm.seed(v, arrive ? BREATH_S + 60 / (this.hr || HR_REST) + 0.1 : 0);
      this.extf = Float64Array.from(v.subarray(N + E, N + E + N)); this.iapf = v[n - 2]; this._pvVshown = v[n - 1];
    }
    v.set(this.P, 0); v.set(this.Q, N); v.set(this.ext, N + E); v[n - 2] = this.iap; v[n - 1] = this.dopplerVelocity('PV_TRUNK');
    // (The beat's window is one beat long, 60 / the heart rate. The rate the baroreflex gives dithers by a tenth of a beat a minute at rest, and a window that long
    // changes by 0.15% with it, which on an aortic swing of ±25 mmHg is 0.05 mmHg of ripple in the shown mean: a rate with the dither filtered out, 5 s, keeps it still.)
    const hr = this.hr || HR_REST;
    this._hrw = !same || this._hrw == null ? hr : this._hrw + (hr - this._hrw) * Math.min(1, dt / 5);
    if (dm.add(v, dt, 60 / this._hrw)) {
      const o = dm.out;
      for (let i = 0; i < N; i++) Pf[i] = o[i];
      for (let k = 0; k < E; k++) Qf[k] = o[N + k];
      for (let i = 0; i < N; i++) this.extf[i] = o[N + E + i];
      this.iapf = o[n - 2];
      this._pvVshown = o[n - 1];
    }
    this._dmP.set(Pf); this._dmQ.set(Qf);
  }

  /** A reading as it prints, through the dead band at its precision (display-mean.js holdAt), kept by `key` between frames. Only while
   *  the bedside means run (shownMean): a model settled in quiet steps, a scratch copy or a test reads the value as it is. */
  holdShown(key, v, step = 0.1) {
    if (!this._dm?.seeded || this.quiet) { if (this._held) this._held[key] = v; return v; }
    const h = this._held ??= {};
    return (h[key] = holdAt(h[key], v, step));
  }

  /** A vessel's diameter as the figure draws it: from the shown pressures (shownMean), not this instant's, so a vein does not
   *  breathe on the screen. (diameter() itself, this instant's, is what the Doppler's velocity divides by.) */
  diameterShown(id) {
    return this.diameter(id, this.Pf || this.P, this.extf || this.ext, this.iapf ?? this.iap);
  }

  controllers(dt) {
    const p = this.params;
    // The shown pressures and flows (Pf, Qf: every readout and the figure read them). At the bedside, the mean over exactly one breath
    // and one beat (shownMean, display-mean.js); in the quiet steps of a settle, a relax or the disease
    // clock, which have no breath or beat to average, the first-order filters they always had (2.5 s and 1.5 s), so the days the
    // disease clock runs read the same as before.
    if (!this.Qf) this.Qf = Float64Array.from(this.Q);
    if (!this.Pf) this.Pf = Float64Array.from(this.P);
    if (this.quiet || !(dt > 0)) {
      const a = Math.min(1, dt / 1.5), ap = Math.min(1, dt / 2.5);
      for (let k = 0; k < this.E; k++) this.Qf[k] += (this.Q[k] - this.Qf[k]) * a;
      for (let i = 0; i < this.N; i++) this.Pf[i] += (this.P[i] - this.Pf[i]) * ap;
      if (this.extf?.length !== this.N) this.extf = new Float64Array(this.N);
      this.extf.set(this.ext); this.iapf = this.iap;
      } else this.shownMean(dt);
    this.varixRegrow(this.quiet ? Infinity : dt);
    // Portal flow and velocity averaged over a few breaths, so the readout's status does not
    // flicker as breathing swings the instantaneous velocity across a cut-off.
    // (At the bedside, the breath and beat means of shownMean, which take the breath out exactly; the 6 s filter let a 4 s breath through at
    // a tenth of its size, ±1 to 2 cm/s on the velocity tile. The quiet steps keep the filter.)
    const av = Math.min(1, dt / 6), kPV = this.ei.PV_TRUNK;
    if (!this.quiet && dt > 0 && this._dm?.seeded && Number.isFinite(this._pvVshown)) { this.pvQm = this.Qf[kPV]; this.pvVm = this._pvVshown; }
    else {
      this.pvQm = (this.pvQm ?? this.Q[kPV]) + (this.Q[kPV] - (this.pvQm ?? this.Q[kPV])) * av;
      const vPV = this.dopplerVelocity('PV_TRUNK');
      this.pvVm = (this.pvVm ?? vPV) + (vPV - (this.pvVm ?? vPV)) * av;
    }
    this.COf = (this.COf ?? this.Qheart) + (this.Qheart - (this.COf ?? this.Qheart)) * Math.min(1, dt / 2);
    this.MAPf += (this.P[this.ni.AO] - this.MAPf) * (dt / (2 + dt));
    // The vitals as the bar and Readouts show them, averaged over two breaths at every step: breathing swings the
    // cardiac output 5.6 to 7.1 and the MAP 91 to 96 in decompensated cirrhosis, and a screen's frames sample that too
    // sparsely to average it out themselves.
    // (Two 4 s stages: one leaves the output wandering ±0.07 L/min, right across its 6.5 cut-off in that patient.)
    // (The fifth is the esophageal varix's wall index: the breath swings the pressure around it by a third in schistosomiasis,
    // so the red-wale flag (events.js) reads this mean, as the vitals' flags do, and fires once.)
    // (The sixth and seventh are the systolic and diastolic, bpNow: the last whole beat's, or the Windkessel's about the MAP.)
    const bp = this.bpNow(this._bp || (this._bp = { sbp: NaN, dbp: NaN }));
    const vNow = [this.COf * 0.06, this.MAPf, this.hr, this.P[this.ni.RA], this.refP ? this.varix('VAR').ratio : NaN, bp.sbp, bp.dbp], av4 = Math.min(1, dt / 4);
    if (!this.vitM || !this.vitM.every(Number.isFinite)) { this.vitM = vNow; this.vitM1 = [...vNow]; }
    else for (let i = 0; i < vNow.length; i++) { this.vitM1[i] += (vNow[i] - this.vitM1[i]) * av4; this.vitM[i] += (this.vitM1[i] - this.vitM[i]) * av4; }
    const def = this.volumeDeficit();
    if (this.blood.fillRef != null && def <= 0.05 && this.expandedVolume() === 0) {
      const at = this.raFill(), was = this.blood.loadRef ?? at;
      this.blood.loadRef = was + (at - was) * Math.min(1, dt / LOAD_REF_TAU);
    }
    const mapSet = this.mapSetOf();
    // (and the belly's pressure over intra-abdominal hypertension, REFLEX.iap: the standing pressure only, not a breath's or a strain's)
    const iah = this.K.REFLEX.iap * clamp((this._iapStillDev ?? 0) + 5 - this.K.REFLEX.iapFrom, 0, this.K.REFLEX.iapCap);
    // (`_baroHeld`, a check's hook: the drive held where it is, to measure what the reflex takes back, test/reflex-cirrhosis.mjs.)
    const btMap = this._baroHeld ?? clamp(1 + 4 * (mapSet - this.MAPf) / mapSet, 0.5, 2.5), bt = this._baroHeld ?? clamp(1 + 4 * (mapSet - this.MAPf) / mapSet + iah, 0.5, 2.5);
    const aBaro = Math.min(0.25, dt / (15 + dt));
    this.baro += (bt - this.baro) * aBaro;
    // (`baroMap`: the same drive without the belly's own term (iah). The kidney reads this one: the belly reaches it once, through the renal perfusion pressure, kidney.js.)
    this.baroMap += (btMap - this.baroMap) * aBaro;
    // The buffer response answers the portal inflow averaged over several breaths (two 5 s stages, qpm), not each instant's: the liver's
    // inlet flow swings by about half its mean with every beat and breath, and a deficit read beat by beat (and floored at zero, as a
    // surplus did not constrict then) dilated the artery on the ripple alone, with the mean portal flow normal (healthy with the heartbeat
    // on: HA flow 402 to about 495 mL/min, habr 1.29; Mohammad, 13 Nov 2026, the hepatic artery's Doppler).
    const Qp = this.portalInflowMean(dt);
    const kh = 2.0 * (1 - 0.5 * p.cirrhosis) * p.habrStrength;
    // (HABR_FULL: the buffer's answer when nearly all the portal blood is gone, as after a TIPS. The linear term alone raised the artery 1.5 times and left the liver at 42% of its
    // healthy inflow; CT perfusion after TIPS measures the arterial inflow 2.4 times higher and the total unchanged (Preibsch 2017, n 23: 15.9 to 37.7 and 53.5 to 53.4 mL/100 mL/min;
    // his ruling Q5 A, 3 Dec 2026). 1.5 until 10 Dec 2026, then 1.0 (his pick A, hepatic artery Doppler fit): at 1.5 a compensated liver tripled its arterial flow with a TIPS
    // (389 to 1224 mL/min), over the published rises. At 1.0 decompensated cirrhosis with a 10 mm TIPS raises it 1.95 times (Patel 2001, n 24: 254 to 508 mL/min, 2.0 times),
    // its peak systolic velocity 1.59 times (Foshager 1995, n 40: 79 to 131; Ferral 1993, n 19: 77 to 119) and keeps the liver's total inflow at 97% of what it was
    // (Preibsch: unchanged). Its eighth power leaves a partial loss as it was (a decompensated liver's half: 0.01 more; at the fourth, terlipressin's fall in the
    // gradient dropped under its published 10%, test/plausibility.test.js).)
    const loss = bufferLoss((this.Qpref - Qp - Math.min(0, this.qsm[1])) / this.Qpref);
    // A portal surplus narrows the artery as a loss widens it (Lautt 1990, Gastroenterology 98:1024: the artery constricts as portal flow rises and is nearly
    // fully constricted at high portal flow). The surplus is read over the patient's own fasting inflow (qFast, or the healthy reference where that is
    // higher), so it is a meal's: while the patient fasts qFast follows the inflow and nothing here moves (every fasting state as it was), and it holds
    // still from the moment a meal starts. The same gain as the loss (kh, blunted by cirrhosis as that is), tapering so the artery never closes:
    // 1 / (1 + kh * surplus) falls with slope kh, as the loss term rises. 10 Dec 2026, his pick 1: a meal moved a healthy RI 0.02 (0.68 to 0.70) and the
    // PSV 1%; now RI 0.68 to 0.85 (+24%) and the PSV 30% down, against an RI 14 to 42% up (Fisher 1998, Radiology 207:711, +0.089; Numata 1998, J Clin
    // Ultrasound 26:137, +14% with the PSV 33% down; Numata 1999, J Clin Ultrasound 27:239, +31%; Joynt 1995, Radiology 196:489, +42%) and a buffer index of
    // 1.57 min/L against 1.54 (Iwao 1996, Radiology 200:793). Compensated cirrhosis +16% (Joynt's Child A +13%), CSPH +10%, decompensated +3% (Child B and C +3%).
    // (The loss and the surplus never both act: Qp under the healthy reference is a loss, over max(Qpref, qFast) a surplus, and between them neither,
    // for a patient whose fasting inflow is over the healthy one.) test/ha-meal.mjs.
    if (!(p.meal > 0)) this.qFast = Qp;
    const surplus = Math.max(0, (Qp - Math.max(this.Qpref, this.qFast ?? this.Qpref)) / this.Qpref);
    const ht = (1 + kh * loss + HABR_FULL * p.habrStrength * loss ** 8) / (1 + kh * surplus);
    this.habr += (ht - this.habr) * Math.min(0.3, dt / (10 + dt));
    // Venous reservoir (see RESERVOIR): eases toward its share of the deficit, a soft limit at max, and gives the
    // blood back as the volume is replaced.
    const R = RESERVOIR, vaso = clamp((1 - this.slow.splTone) / 0.45, 0, 1);
    // A calibrated splanchnic pool already supplies this venous storage.
    const load = vaso > 0 && !(this.K.KID.cPool > 0) && def <= 0.05 ? this.expandedVolume() : 0;
    const want = load > 0 ? -Math.min(load, VENOUS_RESERVE_C * vaso * vaso * this.loadFill())
      : R.k * (1 - R.cirr * vaso) * def;
    const target = want / Math.pow(1 + Math.pow(want / R.max, 4), 0.25);
    // A negative shift parks blood outside stressed veins, still inside
    // bloodVolume. Release what cannot be supported by the remaining gain.
    const was = this.blood.shift || 0;
    const ds = Math.max(-load - was, (target - was) * Math.min(1, dt / R.tau));
    if (Math.abs(ds) > 1e-9) {
      this.blood.shift = (this.blood.shift || 0) + ds;
      for (const id of ['UPPV', 'LOWV']) this.shiftVolume(id, ds / 2);
    }
  }

  /** Pregnancy's extra venous filling (PREGNANCY.stressed), eased in or out as the gestation changes: the body's own
   *  volume, so the reflexes reset to it (blood.preg: the mL added so far). */
  pregnancyVolume(dt) {
    if (this.courseHeld) return;
    // Respect what is already on its way without booking it early.
    const delivered = this.blood.preg || 0, now = delivered + (this._carry?.dPreg || 0);
    const want = PREGNANCY.stressed * pregnancyLevel(this.params.gestation);
    if (want === now) return;
    const dv = Math.abs(want - now) < 0.01 ? want - now : (want - now) * Math.min(1, dt / PREGNANCY.tau);
    const v0 = this.slow.kid ? this.bloodVolume() : 0;
    this.addVolume(dv, PREGNANCY_HCT, true);
    if (this.slow.kid) kidneyTransfer(this, this.bloodVolume() - v0);   // (the plasma a pregnancy adds is the interstitium's: a transfer)
    this.blood.preg = delivered + dv;
  }

  /** Only added blood above both the resting volume and the chronic volume
   *  accounting for renal transfers, pregnancy and retention can be stored. */
  expandedVolume() {
    const b = this.blood;
    if (b.fillVolume == null || b.fillRef == null) return 0;
    const gain = this.bloodVolume() - Math.max(b.fillVolume, b.ref);
    return gain > 0.05 ? gain : 0;
  }

  /** Blood volume missing against the patient's own (mL, never negative): what the bleeding reflexes respond to. */
  volumeDeficit() { return Math.max(0, (this.blood.ref ?? BLOOD_BASE) - this.bloodVolume()); }
  /** The right atrium's transmural pressure, mmHg, as the vitals' mean reads it (two breaths), less the calm chest's and pericardium's (REFLEX.stretch). */
  raFill() { const i = this.ni.RA, w = this._swing; return (this.vitM?.[3] ?? this.P[i]) - (this.ext[i] - (w ? w.ppl + w.ra : 0)); }

  portalInflow() {
    return Math.max(0, this.Q[this.ei.PRE_R]) + Math.max(0, this.Q[this.ei.PRE_L]);
  }
  /** The portal inflow averaged over several breaths (two first-order stages of 5 s each), advanced by dt: what the buffer response reads. */
  portalInflowMean(dt) {
    const q = this.portalInflow(), a = Math.min(1, dt / 5);
    if (!this.qpm || !Number.isFinite(this.qpm[1])) this.qpm = [q, q];
    else { this.qpm[0] += (q - this.qpm[0]) * a; this.qpm[1] += (this.qpm[0] - this.qpm[1]) * a; }
    // (The same two stages on the signed flow, the reversed part kept: how far the liver's portal blood has turned back, which the buffer's last part reads, bufferLoss.)
    const qs = this.Q[this.ei.PRE_R] + this.Q[this.ei.PRE_L];
    if (!this.qsm || !Number.isFinite(this.qsm[1])) this.qsm = [qs, qs];
    else { this.qsm[0] += (qs - this.qsm[0]) * a; this.qsm[1] += (this.qsm[0] - this.qsm[1]) * a; }
    return this.qpm[1];
  }

  /** Processes on the hemodynamic clock: bleeding, clotting, rupture hazard, ascites trickle. */
  fastProcesses(dt, acuteS = 0) {
    // Warm-up and replay still advance the display clock and filters. Hold
    // refill, ascites exchange, clot formation and rupture draws here.
    if (this.courseHeld) return;
    const p = this.params;
    this.plasmaRefill(dt - acuteS, acuteS > 0);
    // Ascites (mL/min → per dt)
    const as = this.starling();
    this.ascitesProtein(as, dt / 60);
    const was = this.slow.ascites, k = this.slow.kid;
    this.slow.ascites = Math.max(0, was + (as.net * dt) / 60);
    // Match kidneyDay's ascites transfer now, when bedside fluid moves.
    // Count only the actual change after clamping, not a tap or preset.
    const dA = this.slow.ascites - was;
    if (dA) {
      this.addVolume(-dA, 0, true, 'renal');
      this.blood.refill = (this.blood.refill || 0) - dA;
      k.dVp -= dA;
      k.ascLast += dA;   // The next disease step must not take it again.
    }
    // Bleeding / clot
    if (this.bleed.active) {
      const i = this.ni[this.bleed.site];
      const ptm = this.P[i] - this.ext[i], slack = ptm < 9;
      if (slack) this.bleed.clot += dt; else this.bleed.clot = Math.max(0, this.bleed.clot - dt * 0.5);
      if (this.bleed.clot > 45) this.stopBleed('clot');
      // The tube's gastric balloon, up and drawn against the cardia, presses a tear shut (the esophageal balloon, filled only on top of it,
      // does the same). Its pressure outweighs the varix's at once (the bleed's flow is nil from the first step, see the sink in the solve),
      // so the tear stays open only for the time the tube needs to go in and the balloon to fill; lifted or outweighed before that (the
      // varix still taut past the clot's own limit), the count starts over.
      else if (gastricUp(p) && slack) {
        this.bleed.press = (this.bleed.press || 0) + dt;
        if (this.bleed.press >= BALLOON_SEAL_S) this.stopBleed('balloon');
      } else if (this.bleed.press) this.bleed.press = 0;
    } else if (p.bleeding) {
      for (const site of ['VAR', 'GV']) {
        const x = this.varix(site).ratio;
        if (x <= 1 || this.shuntProtects(site)) continue;
        if (p.deterministicRupture) { this.rupture(site, 0.6); break; }
        const hDay = ruptureHazardPerDay(x);
        if (this.rng() < hDay * dt / 86400) { this.rupture(site, 0.4 + 0.5 * this.rng()); break; }
      }
    }
    if (this.valsalva.until > 0 && this.t > this.valsalva.until) this.valsalva.until = -1;
  }
  /** BELLY_LIFT: how far the belly's standing pressure, through the hepatic veins' outlets, lifts the sinusoids the gut drains into above the
   *  resting cava (the higher of the cava now and blood.ivcRef), mmHg. */
  bellyLift(P = this.P) {
    const thor = this.ext[this.ni.SVC] - (this._swing?.ppl || 0), ivcRest = Math.max(P[this.ni.IVCS], thor + (this.blood.ivcRef ?? -Infinity));
    return this.K.BELLY_LIFT.wedge * Math.max(0, this.ivcAtHepaticVeins(P, (this._iapStillDev ?? 0) + 5) - ivcRest);
  }
  /** The cava's resting pressure across the chest's (BELLY_LIFT): follows the cava over BELLY_LIFT.tau while the patient is at rest, and holds
   *  while a bleed runs, while the volume it took is not yet back (more than 1 % of the patient's own), and through a strain. */
  followIvcRest(dt) {
    const tm = this.P[this.ni.IVCS] - (this.ext[this.ni.SVC] - (this._swing?.ppl || 0));
    if (!Number.isFinite(tm)) return;
    const b = this.blood, rest = !this.bleed?.active && !(this.valsalva.until > 0 && this.t <= this.valsalva.until) && this.volumeDeficit() <= 0.01 * (b.ref || BLOOD_BASE);
    if (!Number.isFinite(b.ivcRef)) b.ivcRef = tm;
    else if (rest) b.ivcRef += (tm - b.ivcRef) * Math.min(1, dt / this.K.BELLY_LIFT.tau);
  }

  trackPulsatility() {
    const ph = this.phase();
    const v = this.velocity('PV_TRUNK');
    if (ph < this.pi.lastPh) {
      const vmax = this.pi.vmax, vmin = this.pi.vmin;
      this.pi.value = Math.abs(vmax) > 0.5 ? clamp((vmax - vmin) / Math.max(Math.abs(vmax), 1e-6), 0, 3) : 0;
      this.pi.vmax = -Infinity; this.pi.vmin = Infinity;
    }
    this.pi.vmax = Math.max(this.pi.vmax, v);
    this.pi.vmin = Math.min(this.pi.vmin, v);
    this.pi.lastPh = ph;
  }

  /** A snapshot laid out in this engine's graph (GRAPH_ID), in place: one from before the arterial plexus (no graph id, short by GRAPH_BEFORE_PLEXUS) has its
   *  arrays spread to this graph by id, the plexus at the pressure its two arterioles' resistances set between the hepatic artery and the sinusoids (its blood
   *  then within a few mL of the settled patient's) and the new vessels' flows 0 until the first step; any other graph is refused. */
  regraph(c) {
    if (c.graph === GRAPH_ID) return;
    const nAdd = GRAPH_BEFORE_PLEXUS.nodes.length, eAdd = GRAPH_BEFORE_PLEXUS.edges.length;
    if (c.graph != null || c.V?.length !== this.N - nAdd || (c.Q && c.Q.length !== this.E - eAdd)) {
      if (c.graph == null && c.V?.length === this.N) return;   // (one made by this graph before snapshots carried its id)
      throw new Error(`restore: a saved state from another vessel graph (${c.graph ?? 'no id'}, ${c.V?.length} nodes; this engine's ${GRAPH_ID}, ${this.N})`);
    }
    const oldN = NODES.map((n, i) => i).filter((i) => !GRAPH_BEFORE_PLEXUS.nodes.includes(NODES[i].id));
    const oldE = EDGES.map((e, k) => k).filter((k) => !GRAPH_BEFORE_PLEXUS.edges.includes(EDGES[k].id));
    const spread = (a, idx, len, fill) => { if (!Array.isArray(a) || a.length !== idx.length) return a; const out = Array.from({ length: len }, (_, j) => fill(j)); idx.forEach((j, i) => { out[j] = a[i]; }); return out; };
    const nodes = (a, fill) => spread(a, oldN, this.N, fill), edges = (a) => spread(a, oldE, this.E, () => 0);
    c.P = nodes(c.P, (i) => this.Pbase[i]);
    // (the plexus between its two arterioles' resting resistances, Rbase: the pressure they set at the old patient's hepatic artery and sinusoids)
    for (const [id, a, b] of [['PBP_R', 'A_HR', 'PBP_RS'], ['PBP_L', 'A_HL', 'PBP_LS']]) {
      const i = this.ni[id], ga = 1 / this.Rbase[this.ei[a]], gb = 1 / this.Rbase[this.ei[b]];
      c.P[i] = (ga * c.P[this.edgeF[this.ei[a]]] + gb * c.P[this.edgeT[this.ei[b]]]) / (ga + gb);
    }
    c.V = nodes(c.V, (i) => this.nodeC[i] * this.liverStiff(i) * c.P[i]);
    c.Q = edges(c.Q); c.Qf = edges(c.Qf); c.gapQ = edges(c.gapQ); c.Pf = nodes(c.Pf, (i) => c.P[i]);
    // (the flows as the new vessels carry them: the plexus passes on what the lobar arteriole fed the sinusoids, and the arteriole now also feeds the lobe's
    // arterioportal shunt, which in the old graph left the hepatic artery itself; the fistula's share of it, with params.apShunt, starts on the first step)
    for (const q of [c.Q, c.Qf]) if (Array.isArray(q)) for (const [a, b, ap] of [['A_HR', 'PBP_RS', 'AP_R'], ['A_HL', 'PBP_LS', 'AP_L']]) {
      const ka = this.ei[a]; q[this.ei[b]] = q[ka]; q[ka] += q[this.ei[ap]];
    }
    if (c.ref) { c.ref.P = nodes(c.ref.P, (i) => this.Pbase[i]); c.ref.Q = edges(c.ref.Q); c.ref.Vbase = nodes(c.ref.Vbase, (i) => this.Vbase[i]); }
    c.graph = GRAPH_ID;
  }

  /** Relax to quasi-steady state (no respiration, no pulsatility). */
  // Relaxation steps are a numerical device, not elapsed physiological time: the clock is restored.
  // Returns lastSettle: `{ converged, residual, steps }`, and `unresolved: true` (with `fine`, the small steps the fallback took) when a swing of two steps was found and the
  // small-step fallback (SETTLE_FINE_DT) did not bring the pressures to rest either.
  settle(n = 1) {
    const q = this.quiet, t = this.t, cyc = this.cyc; this.quiet = true;
    const sched = [[0.02, 10], [0.2, 15], [2, 20], [10, 30]];
    const P = this.P, ring = this._ring4();
    let steps = 0;
    try {
      for (let r = 0; r < n; r++) for (const [dt, k] of sched) for (let i = 0; i < k; i++) { ring[steps & 3].set(P); this.step(dt); steps++; }
      // A slow one-way transient can still be shrinking at the end of the
      // schedule. Allow the fine fallback's time budget at the closing dt while the
      // worst pressure move is finite, above tolerance and strictly decreasing.
      // Leave oscillations to the existing fine-step fallback in noteSettle.
      const [dt] = sched[sched.length - 1], limit = Math.floor(SETTLE_FINE_STEPS * SETTLE_FINE_DT / dt);
      for (let i = 0; steps >= 2 && i < limit; i++) {
        const last = ring[(steps - 1) & 3], d = this._lastMove(last);
        if (!(d >= SETTLE_TOL) || !Number.isFinite(d) || this.swinging(ring, steps)) break;
        const previous = this._lastMove(ring[(steps - 2) & 3], last);
        if (!Number.isFinite(previous) || !(d < previous)) break;
        ring[steps & 3].set(P); this.step(dt); steps++;
      }
      return this.noteSettle(ring[(steps - 1) & 3], SETTLE_TOL, steps, ring);
    } finally {
      this.quiet = q; this.t = t; this.cyc = cyc;
    }
  }
  /** Four scratch copies of the pressures, the starting pressures of a relaxation's last four steps (`ring[i & 3]` is step i's). Never saved. */
  _ring4() { return this._sqRing || (this._sqRing = [0, 1, 2, 3].map(() => new Float64Array(this.P.length))); }
  /** Whether a relaxation's last three steps swing: each move turns back against the one before (cosine under -SWING_COS, twice running), the cycle of two that a one-way
   *  settling transient never makes. `ring`: the starting pressures of the last steps (_ring4), `steps` how many were taken. */
  swinging(ring, steps) {
    if (steps < 3) return false;
    const P = this.P, a = ring[(steps - 1) & 3], b = ring[(steps - 2) & 3], c = ring[(steps - 3) & 3];
    let ab = 0, bc = 0, n1 = 0, n2 = 0, n3 = 0;
    for (let k = 0; k < P.length; k++) {
      const d1 = P[k] - a[k], d2 = a[k] - b[k], d3 = b[k] - c[k];
      ab += d1 * d2; bc += d2 * d3; n1 += d1 * d1; n2 += d2 * d2; n3 += d3 * d3;
    }
    return n1 > 0 && n2 > 0 && n3 > 0 && ab < -SWING_COS * Math.sqrt(n1 * n2) && bc < -SWING_COS * Math.sqrt(n2 * n3);
  }
  /** The largest move of any pressure between `was` (read before the last step) and now, a NaN counting as a move. */
  _lastMove(was, P = this.P) {
    let d = 0;
    for (let k = 0; k < P.length; k++) { const x = Math.abs(P[k] - was[k]); if (!(x <= d)) d = x; }
    return d;
  }
  /** The small-step fallback (SETTLE_FINE_DT): quiet steps of SETTLE_FINE_DT seconds, at most SETTLE_FINE_STEPS, until a step's move scaled to a 10 s step is under `tol`.
   *  Called with the engine quiet and the clock to be put back by the caller. Returns `{ residual, steps }`, the residual as that scaled move. */
  _relaxFine(tol) {
    const P = this.P, was = this._sqF || (this._sqF = new Float64Array(P.length)), scale = 10 / SETTLE_FINE_DT;
    let d = Infinity, steps = 0;
    while (steps < SETTLE_FINE_STEPS) {
      was.set(P); this.step(SETTLE_FINE_DT); steps++;
      d = this._lastMove(was) * scale;
      if (d < tol) break;
    }
    return { residual: d, steps };
  }
  /** Books how a relaxation ended on lastSettle, and on `unsettled` when it is not under `tol`: the largest move of any pressure in its last step (`was`: the pressures before it).
   *  When that step still moved and the last three swing (swinging: needs `ring`, the starting pressures of the last steps, _ring4), the small-step fallback runs (_relaxFine);
   *  its result is what is booked, `fine` its steps, and `unresolved: true` when even those did not settle it (the numbers are then the last small step's, not a settled state). */
  noteSettle(was, tol, steps, ring = null) {
    const d = this._lastMove(was);
    if (d < tol) return (this.lastSettle = { converged: true, residual: d, steps });
    if (ring && this.swinging(ring, steps)) {
      const f = this._relaxFine(tol), converged = f.residual < tol;
      if (!converged) this.unsettled++;
      return (this.lastSettle = converged ? { converged, residual: f.residual, steps: steps + f.steps, fine: f.steps } : { converged, residual: f.residual, steps: steps + f.steps, fine: f.steps, unresolved: true });
    }
    this.unsettled++;
    return (this.lastSettle = { converged: false, residual: d, steps });
  }
  /** Patient time passing at the bedside: `secs` seconds of the live model, MAX_LIVE_DT steps with the clock running on, so what runs only on the
   *  patient's own time runs: a bleed takes its blood and its clot forms (fastProcesses), the infusions drip, the plasma refills, the reflexes act.
   *  settle() is not that: it is a numerical device that puts the clock back, so it neither bleeds nor infuses (test/blood-ledger.mjs), and a state read
   *  straight after a rupture and a settle is the patient a moment after the tear, whatever the slide's words say (6 Dec 2026: Variceal bleed's rebleed
   *  read MAP 83 → 82, its "Minutes later" did not move at all). A generator that yields every `every` steps, for a job that must not hold the worker. */
  *elapseSteps(secs, every = 250) {
    const n = Math.round(Math.max(0, secs) / MAX_LIVE_DT);
    for (let i = 1; i <= n; i++) { this.step(MAX_LIVE_DT); if (i % every === 0) yield; }
  }
  /** A slide's state with a transfusion in it is the transfusion DONE: the units run in over 10 to 15 minutes of model time, which the settle's 343 s does
   *  not cover, so a state handed to the page with units still dripping went on moving for minutes after it landed (eight units: the portal pressure
   *  26 → 35 mmHg, the systolic pressure +10; ENG-1 of 19 Nov 2026). Quiet 10 s steps until every infusion has run out, then the settle again. */
  finishInfusions() {
    if (!this.infusions.length || this.bleed.active) return;   // (a bleed under way is a process: its slide shows it going on, and the quiet steps would run it on for ten more minutes)
    this._pumpFor(2000);
    if (this.slow.kid?.colloid) albuminSync(this, this.slow.kid);
    this.settle();
  }
  /** Internal pump time. The circulation and the protein and water accounts all
   *  receive exactly the volume that passed the pump. The caller owns the clock.
   *  On the disease clock, continue acute exchange after the bag finishes and
   *  return seconds already covered so volume-only refill cannot run twice. */
  _pumpFor(seconds, follow = false) {
    if (!(seconds > 0)) return 0;
    if (this.bleed.active) {
      // Disease steps cannot deliver a bag during active hemorrhage. Age
      // any earlier exposure so it cannot restart at full strength later.
      if (follow) {
        ageColloid(this, seconds);
        if (this.blood.salineExcess) this.releaseSaline(-this.salineShift(seconds, 0, 0));
      }
      return 0;
    }
    this._pumpExchangeS = 0;
    const q = this.quiet, t = this.t, cyc = this.cyc; this.quiet = true; this._runInfusions = true;
    let left = seconds;
    try {
      while (left > 0 && (this.infusions.length || (follow && this.slow.kid?.colloid))) {
        let dt = Math.min(10, left);
        // A partially delivered bag can end between two pump steps.
        for (const f of this.infusions) {
          if ((f.kind === 'crystalloid' || f.kind === 'albumin' || f.kind === 'albumin20') && f.remaining > 1e-6 && f.rate > 0) {
            const end = f.remaining / f.rate;
            if (end > 1e-8 && end < dt - 1e-8) dt = end;
          }
        }
        this.step(dt);
        left -= dt;
      }
    } finally { this._runInfusions = false; this.quiet = q; this.t = t; this.cyc = cyc; }
    if (follow && left > 0 && this.blood.salineExcess) this.releaseSaline(-this.salineShift(left, 0, 0));
    return this._pumpExchangeS;
  }

  /** Signed change in transient vascular saline, mL. Each pump step is
   *  at most 10 s. Predict expansion at its midpoint and integrate constant
   *  input with exponential outflow at that rate. No input after pump stop. */
  salineShift(seconds, extra, bag) {
    if (!(seconds > 0)) return extra;
    const start = this.blood.salineExcess || 0;
    const base = this.bloodVolume() - this.refillTarget() - start;
    const rate = extra / seconds;
    let pending = start;
    for (let left = seconds; left > 0; left -= 10) {
      const dt = Math.min(10, left);
      const k0 = salineRate(base + pending);
      const mid = pending + (rate / k0 - pending) * -Math.expm1(-0.5 * dt * k0);
      const k = salineRate(base + 0.5 * bag + mid);
      pending += (rate / k - pending) * -Math.expm1(-dt * k);
      if (!rate && pending < 1e-9) { pending = 0; break; }
    }
    return Math.max(-this.bloodRoom(), pending - start);
  }

  bookSaline(shift) {
    this.blood.salineExcess = (this.blood.salineExcess || 0) + shift;
    this.blood.refill = (this.blood.refill || 0) + shift;
    kidneyTransfer(this, shift);
  }

  // Whole blood is well mixed. Its loss already left the circulation and
  // was booked by kidneyBleed. Only reduce the remaining saline tracer.
  salineAfterBleed(lost) {
    if (!this.blood.salineExcess) return 1;
    const remaining = Math.max(0, this.bloodVolume());
    const fraction = remaining / (remaining + lost);
    this.blood.salineExcess *= fraction;
    return fraction;
  }

  releaseSaline(requested) {
    const out = Math.min(requested, this.blood.salineExcess || 0, this.bloodRoom());
    if (!(out > 0)) return;
    for (const id of ['UPPV', 'LOWV']) this.shiftVolume(id, -out / 2);
    this.bookSaline(-out);
  }

  /** A separate study endpoint for the acute IV bolus, not a chronic drug
   *  setting. Return a copy with its own constants. Villanueva 2016 Table 4
   *  measured resistance across the entire systemic circulation, so scale
   *  both body and gut resistance while preserving their original ratio.
   *  Fit only the CSPH arm's +26% SVR. No individual dose interpolation. */
  studyPropranololIV() {
    if (this.params.drugs.propranolol || this.params.drugs.carvedilol) throw new Error('IV study requires a pretreatment baseline');
    const constants = deepMerge(this.constantsPatch ?? {}, ivResistancePatch(this.K.DRUGS.propranolol));
    const result = new Engine({ constants });
    result.restore(this.snapshot());
    result.setParams(deepMerge(result.params, { drugs: { propranolol: true } }));
    result.settle();
    result.studyInterval(17.5);
    return result;
  }

  /** Terminal study state after one terlipressin acetate bolus. Freeze the
   * final exposure for the bedside display; never change the source patient.
   * Each subinterval uses the same clock as the other acute study arms. */
  studyTerlipressinIV(mg, minutes) {
    terlipressinIV(mg, minutes);
    if (minutes < 1 || Object.values(this.params.drugs).some(Boolean))
      throw new Error('Terlipressin IV requires a pretreatment baseline and at least one minute');
    if (this.bleed.active || this.infusions.length) throw new Error('Terlipressin IV requires no ongoing bleed or infusion');
    const result = new Engine({ constants: this.constantsPatch });
    result.restore(this.snapshot());
    result.setParams(deepMerge(result.params, { drugs: { terlipressin: true } }));
    const at = (minute) => {
      const d = fadeDrug(this.K.DRUGS.terlipressin, terlipressinIV(mg, minute).gain);
      result.constantsPatch = deepMerge(this.constantsPatch ?? {}, bolusPatch(d));
      result.K = constantsOf(result.constantsPatch);
    };
    for (let elapsed = 0; elapsed < minutes; elapsed += 15) {
      const dt = Math.min(15, minutes - elapsed);
      at(elapsed + dt / 2);
      result.advanceFraction(dt / 1440, { noRupture: true, silent: true });
    }
    at(minutes);
    result.settle();
    return result;
  }

  /** Deterministic study follow-up for a stable patient, with optional continuous
   *  isotonic saline. Split infusion and slow disease dynamics in intervals of
   *  at most 15 minutes. Saline distributes over patient time.
   *  No spontaneous events, random draws or extra whole days. */
  studyInterval(minutes, salineMl = 0) {
    this.assertSound('studyInterval');
    if (!Number.isFinite(minutes) || minutes < 1 || minutes > 1440 ||
        !Number.isFinite(salineMl) || salineMl < 0 || salineMl > 3000 || minutes < salineMl / 200)
      throw new RangeError('Invalid study interval or saline load');
    if (this.bleed.active || this.infusions.length) throw new Error('Study interval requires no ongoing bleed or infusion');
    if (salineMl > 0) {
      kidneyEnsure(this);
      this.infuse('crystalloid');
      const bag = this.infusions[0];
      bag.remaining *= salineMl / 1000;
      bag.rate = bag.remaining / (60 * minutes);
    }
    for (let left = minutes; left > 0; left -= 15) {
      const dt = Math.min(15, left);
      this.advanceFraction(dt / 1440, { noRupture: true, silent: true });
      this.settle();
    }
    if (this.infusions.length) throw new Error('Incomplete study infusion');
  }
  /** A few quiet relaxation steps that leave the clock alone, so a live change reaches its steady state in about a second
   *  while the Doppler and tracings keep sweeping at real time (the arterial buffer alone takes half a minute of model time). */
  relax(dt = 0.5, n = 3) {
    const q = this.quiet, t = this.t, cyc = this.cyc; this.quiet = true;
    for (let i = 0; i < n; i++) this.step(dt);
    this.quiet = q; this.t = t; this.cyc = cyc;
  }
  /** relax() on a hidden copy of this model, this one taking only how far the copy moved: its volumes shifted by as much
   *  as the copy's, its slow reflexes and averaged readings set to the copy's. A live change (a slider dragged, a button)
   *  settles in about a second while this model's beat runs on untouched. (Relaxing this model itself, once a tick,
   *  flattens its beat every time and the restart jolts the flow: a comb of spikes in the Doppler for as long as a slider
   *  moves.) The copy is taken on the first call and followed until relaxDone(). It neither bleeds nor runs infusions:
   *  this model does those at the bedside clock. */
  relaxHidden() {
    let h = this._hidden;
    if (!this._hiddenOn) {
      h = this._hidden ??= Object.assign(new Engine({ params: this.params, constants: this.constantsPatch }), { _hiddenCopy: true });
      h.restore(this.snapshot());
      // (Restoring starts the copy's averages over from this instant of the beat: it takes this model's own instead.)
      h.Pf = Float64Array.from(this.Pf || this.P); h.Qf = Float64Array.from(this.Qf || this.Q);
      Object.assign(h, { COf: this.COf, pvQm: this.pvQm, pvVm: this.pvVm, qpm: this.qpm && [...this.qpm], qsm: this.qsm && [...this.qsm], qFast: this.qFast, vitM: this.vitM && [...this.vitM], vitM1: this.vitM1 && [...this.vitM1] });
      h._paramsOf = null;
      this._hiddenOn = true;
    }
    // (The copy takes a change easing in on this model at once: it is where the change settles.)
    const to = this._ease?.to ?? this.params;
    if (h._paramsOf !== to) { h.setParams(to); h._paramsOf = to; }
    h.slow.drugD = { ...this.slow.drugD };   // (the copy's drugs stand where this model's do: its quiet steps do not run their course, drugCourse)
    // The copy holds this model's blood (what bled or was given since the last call, and the accounts the reflexes read).
    let dv = 0;
    for (let i = 0; i < this.N; i++) dv += this.V[i] - h.V[i];
    // Predict from the end of any pending gestational transfer. The live
    // blood and renal records advance together only as the vessels move.
    const pending = this._carry?.dPreg || 0;
    const reserve = this._carry?.dReserve || 0;
    h.shiftVolume('UPPV', dv + pending + reserve);
    h.blood = structuredClone(this.blood);
    if (reserve) h.blood.shift = (h.blood.shift || 0) + reserve;
    if (pending) bookPregnancy(h.blood, pending);
    h.bleed = { ...h.bleed, active: false }; h.infusions = [];
    const V0 = h._V0 ??= new Float64Array(this.N);
    V0.set(h.V);
    h.courseHeld = this.courseHeld;
    h.relax();
    // (Eased in over the next tick's steps, not all at once: see carryVolume.)
    const c = this._carry ??= { dV: new Float64Array(this.N), dPreg: 0, dReserve: 0, left: 0 };
    // The prediction already includes pending volume, so replace the remainder.
    c.dPreg = (h.blood.preg || 0) - (this.blood.preg || 0);
    for (let i = 0; i < this.N; i++) c.dV[i] += h.V[i] - V0[i];
    c.left = CARRY_S;
    // The unstressed reserve and its opposite vessel movement must reach
    // the live circulation together, even if saved halfway through a tick.
    c.dReserve = (h.blood.shift || 0) - (this.blood.shift || 0);
    for (const k of ['baro', 'baroMap', 'habr', 'MAPf', 'COf', 'pvQm', 'pvVm']) this[k] = h[k];
    this.qpm = h.qpm && [...h.qpm]; this.qsm = h.qsm && [...h.qsm]; this.qFast = h.qFast ?? null;
    if (this.Pf) this.Pf.set(h.Pf);
    if (this.Qf) this.Qf.set(h.Qf);
    if (h.gapQ) this.gapQ = Float64Array.from(h.gapQ);   // (the mean flow the IVC-to-atrium gap rides, GAP_TAU: the relaxed state's, as the shown flows are)
    if (h.vitM) { this.vitM = [...h.vitM]; this.vitM1 = [...h.vitM1]; }
  }
  relaxDone() { this._hiddenOn = false; }
  /** The volumes relaxHidden moved, added a share at each step over CARRY_S (one tick of the worker), so a tick's
   *  move reaches the beat as a ramp rather than a step. */
  carryVolume(dt) {
    const c = this._carry;
    if (!c || !(c.left > 0) || (this.courseHeld && c.dPreg)) return;
    const f = Math.min(1, dt / c.left);
    if (c.dReserve) {
      const moved = c.dReserve * f;
      this.blood.shift = (this.blood.shift || 0) + moved;
      c.dReserve -= moved;
    }
    if (c.dPreg) {
      const moved = c.dPreg * f;
      bookPregnancy(this.blood, moved);
      kidneyTransfer(this, moved);
      c.dPreg -= moved;
    }
    for (let i = 0; i < this.N; i++) {
      const d = c.dV[i] * f;
      if (!d) continue;
      const [Pk, Ps] = this.nodeK[i];
      this.V[i] += d; c.dV[i] -= d;
      this.P[i] = this.ext[i] + ptmOf(this.V[i], this.nodeC[i] * this.liverStiff(i), Pk, Ps);
    }
    c.left -= dt;
    if (!(c.left > 0)) { c.dV.fill(0); c.left = 0; }
  }
  /** mL added to (or taken from) one node, its pressure following. */
  shiftVolume(id, mL) {
    const i = this.ni[id], [Pk, Ps] = this.nodeK[i];
    this.V[i] += mL;
    this.P[i] = this.ext[i] + ptmOf(this.V[i], this.nodeC[i], Pk, Ps);
  }
  /** (`clockTol`: the move that still counts as moving, SETTLE_QUICK_TOL unless set; the fit from readings loosens it for the patients it searches, inverse-run.js
   *  FIT_CLOCK_TOL, 11 Dec 2026. Every preset and slide keeps SETTLE_QUICK_TOL.)
   *  The disease clock's relaxation between two days: quiet 5 s steps, up to SETTLE_QUICK_STEPS, that stop once a step moves no node's pressure by
   *  SETTLE_QUICK_TOL or more (re-audit A5, 10 Dec 2026: after a disease day the first step moved the pressures by 2.5e-6 mmHg and the other nine by less
   *  than 1e-6, yet all ten ran, 1.5 ms a call and about 95% of a From readings patient's run). The clock is put back, as before. */
  settleQuick() {
    const q = this.quiet, t = this.t, cyc = this.cyc; this.quiet = true;
    const P = this.P, ring = this._ring4(), tol = this.clockTol ?? SETTLE_QUICK_TOL;
    let steps = 0, out;
    for (let i = 0; i < SETTLE_QUICK_STEPS; i++) {
      ring[steps & 3].set(P);
      this.step(5); steps++;
      // (a NaN counts as a move: it never ends the loop early) Ten steps with the last still moving is reported, not dropped: noteSettle. A swing of two steps is relaxed in small steps first.
      const d = this._lastMove(ring[(steps - 1) & 3]);
      if (d < tol) { out = (this.lastSettle = { converged: true, residual: d, steps }); break; }
      // (No small-step fallback on the fit's loosened clock, inverse-run.js FIT_CLOCK_TOL: a collapsed cava's 12 s flicker of 0.004 mmHg is not a long step's swing and small steps
      // do not cure it, so each such day spent all SETTLE_FINE_STEPS for nothing: 2,135 patient-days of the Work-backward library, 24 Dec 2026. The load's closing settle() keeps it.)
      if (i === SETTLE_QUICK_STEPS - 1) out = this.noteSettle(ring[(steps - 1) & 3], tol, steps, this.clockTol == null ? ring : null);
    }
    this.quiet = q; this.t = t; this.cyc = cyc;
    return out;
  }

  // ───────────────────────── disease clock ─────────────────────────
  advanceDays(n, { noRupture = false, silent = false, mealHolds = true } = {}) {
    const steps = this.advanceDaySteps(n, { noRupture, silent, mealHolds });
    let next;
    do { next = steps.next(); } while (!next.done);
    return next.value;
  }

  /** Time-lapse below one day per tick: slow remodeling advances by a fraction of a day; events and rupture risk
   * are evaluated for the fraction (hazard scaled to it), and the day counter ticks on each whole day. */
  advanceFraction(f, { mealHolds = true, noRupture = false, silent = false } = {}) {
    if (!Number.isFinite(f) || f < 0) throw new RangeError('Expected a finite nonnegative number of days');
    const out = { ruptured: false };
    // Only the patient's elapsed time runs the pump. An active bleed needs
    // bedside time, where its loss and the infusion run together.
    const acuteS = this.infusions.length || this.slow.kid?.colloid || this.blood.salineExcess ? this._pumpFor(f * 86400, true) : 0;
    this.settleQuick();
    this.slowStep(f, { mealHolds, acuteS });
    this.daysS += f * 86400;
    this.dayFrac = (this.dayFrac || 0) + f;
    while (this.dayFrac >= 1 - 1e-9) { this.dayFrac -= 1; this.day += 1; }
    if (!silent) detectEvents(this);
    if (!noRupture) this.rollRupture(f, out);
    return out;
  }

  /** Whether a stent or a total shunt holds the portal pressure gradient at the post-TIPS target, so that no varix ruptures whatever its wall
   *  (Mohammad's ruling, 5 Dec 2026, "protect at target"; engine review F-12a). The varix wall shrinks over days to weeks after a TIPS
   *  (VARIX.tauFall), so read alone it kept the pre-TIPS radius and tore at once in decompensated cirrhosis for every stent from 6 to 12 mm, PPG
   *  7 to 11; in patients no one rebled with the PPG under 12 after a TIPS (Casado 1998, 25 of 25 rebleeders over 12; García-Pagán 2010, 1 of 32
   *  in a year). The rule reads the PPG (portal vein less the IVC) as the tile shows it, over the breath and beat (Pf: the instant's swings
   *  past 12 with every beat at a mean of 10.6), against PSG_TARGET by the tile's own rule (psgSev: 'ok' under 12), and only
   *  with a shunt in that the HVPG cannot be read beside (topology.js PSG_SHUNTS: TIPS, DIPS, portocaval, mesocaval, stent-tool stents into a
   *  hepatic vein or the cava). A stent that narrows or closes lets the PPG climb past the target and the wall decides again; without a stent
   *  the wall alone decides, as before (his ruling Q3). Both the stochastic hazard and deterministicRupture read it.
   *  A distal splenorenal (Warren) shunt protects as well, once it is in (Mohammad, 5 Dec 2026: "the procedure also ties off the coronary vein and so
   *  it protects"): it leaves the portal pressure high on purpose, so no PPG judges it. The esophageal varices lose their feeder with the coronary vein's
   *  tie (varixCut), which holds even if the shunt clots; the gastric fundus drains through the short gastric veins into the shunt, so the gastric varices
   *  are protected only while the shunt is open.
   *  (6 Dec 2026, external review item 3: a shunt protects only while it WORKS and only the bed it decompresses. A configured shunt and the portal
   *  confluence's PPG were all it read, so a fully thrombosed TIPS with no flow marked the splenic vein thrombosis patient's gastric varix safe,
   *  its wall at 1.12 of the tear point, and so did a patent one, which decompresses the confluence but not a bed behind a clotted splenic vein.
   *  Now three things must hold: forward flow through the shunts (SHUNT_FLOW_MIN), the PPG at target as before, and the bleeding site's own
   *  gradient, the varix's pressure less the same IVC reference, at target too. test/tips-protects.mjs.) */
  shuntProtects(site = 'VAR', P = this.Pf || this.P) {
    const p = this.params;
    if (p.dsrs && (this._open?.dsrs ?? 1) >= 1 && (site === 'VAR' || this.occlusion('S_DSR') < 0.995)) return true;
    if (!hvpgBesideShunt(p)) return false;
    const Q = P === this.Pf && this.Qf ? this.Qf : this.Q;
    let q = 0;
    for (let i = 0; i < PSG_SHUNTS.length; i++) if (psgShuntOn(p, PSG_SHUNTS[i])) q += Math.max(0, Q[this.ei[PSG_SHUNTS[i]]]);
    if (!(q > SHUNT_FLOW_MIN)) return false;
    const iap = P === this.Pf ? (this.iapf ?? this.iap) : this.iap - (this._swing?.iap || 0), ivc = this.ivcAtHepaticVeins(P, iap);
    return psgSev(P[this.ni.CONF] - ivc) === 'ok' && psgSev(P[this.ni[site]] - ivc) === 'ok';
  }

  /** The IVC pressure a catheter reads at the hepatic veins' mouths, the reference of the PPG and of the gradient across a stent (mmHg). That stretch of
   *  cava lies at the diaphragm, where the hepatic veins open (their outside pressure 'dia'), so it can never sit below that outside pressure: when the
   *  belly presses harder than the chest IVC drains (tense ascites), the cava there is held at it, and otherwise it is the suprahepatic IVC's. The free
   *  hepatic pressure sits behind the same outlet, so the two references agree. La Mura 2010 (Hepatology 51:2108, 154 patients, 99 TIPS): the right atrium
   *  is an inadequate reference, the agreement poorest with a raised abdominal pressure (Mohammad, 5 Dec 2026: "so it reflects real life"). At rest and in
   *  moderate ascites nothing changes. `iap` is the breath's mean, as P is. */
  ivcAtHepaticVeins(P = this.Pf || this.P, iap = this.iapf ?? this.iap ?? 5) {
    return Math.max(P[this.ni.IVCS], this.K.FRAME.REST.abd + this.K.FRAME.pcrit + this.diaExt(iap - 5, iap === (this.iapf ?? this.iap) ? (this._iapStillDev ?? iap - 5) : iap - 5));   // (topology.js FRAME step 3: the cava at the ostia is held at the hiatus's absolute pressure)
  }

  rollRupture(days, out) {
    if (!this.params.bleeding || this.bleed.active) return;
    for (const site of ['VAR', 'GV']) {
      const x = this.varix(site).ratio;
      if (x <= 1 || this.shuntProtects(site)) continue;
      const hDay = this.params.deterministicRupture ? Infinity : ruptureHazardPerDay(x);
      if (this.rng() < 1 - Math.exp(-hDay * days)) { this.rupture(site, 0.4 + 0.5 * this.rng()); out.ruptured = true; break; }
    }
  }

  *advanceDaySteps(n, { noRupture = false, silent = false, mealHolds = true } = {}) {
    if (!Number.isFinite(n) || n < 0) throw new RangeError('Expected a finite nonnegative number of days');
    const out = { ruptured: false };
    for (let d = 0; d < Math.floor(n); d++) {
      const acuteS = this.infusions.length || this.slow.kid?.colloid || this.blood.salineExcess ? this._pumpFor(86400, true) : 0;
      this.settleQuick();
      this.slowStep(1, { mealHolds, acuteS });
      this.day += 1; this.daysS += 86400;
      if (!silent) detectEvents(this);
      if (!noRupture) this.rollRupture(1, out);
      if (out.ruptured) break;
      yield this.day;
    }
    if (!out.ruptured && n % 1 > 0) {
      out.ruptured = this.advanceFraction(n % 1, { noRupture, silent, mealHolds }).ruptured;
      if (!out.ruptured) yield this.day;
    }
    this.settleQuick();
    return out;
  }

  slowStep(days, { mealHolds = true, acuteS = 0 } = {}) {
    this.drugCourse(days * 86400);   // (a fading drug's course runs on the disease clock too: a day on octreotide is a day past its fall)
    const p = this.params, P = this.P, s = this.slow;
    // A meal lasts hours: the slow organs (the spleen, the collaterals, the ascites, the blood volume) do not follow its pressures. A meal slide plays
    // its ramp over "8 days" (circuit, doppler), and without this the cirrhotic patient's spleen, varix and belly moved with it (doc 4.6, 8 Nov 2026).
    // (`mealHolds` false is free play's own clock: a patient left running with the meal slider up still ages, 7 Dec 2026 stress sweep: 19 of 22 runs that never changed over 12 months had a meal on.
    // A slide's day steps keep the default, so no meal slide moves.)
    if (p.meal > 0 && mealHolds) return;
    // Collateral remodeling (§7.4): diameter relaxes toward a pressure-driven target (shrinking back more slowly the more advanced the cirrhosis: COLLATERAL.regressExtra).
    const advCol = clamp((p.cirrhosis - RELAX.advLow) / (RELAX.advHigh - RELAX.advLow), 0, 1);
    for (const k of this.collaterals) {
      const e = EDGES[k];
      // (A collateral grows with the blood it carries. Its route's excess gradient stands for that flow only while it is open: banded, it carries a
      // share of it (patency) however high the gradient behind the bands, as an occluded one carries none. A crossing at the diaphragm reads its
      // excess against the hiatus's absolute pressure: routeExcessCrossing.)
      const driver = this.collateralDrive(k) * this.patency(e);
      const dMin = dMinOf(e);
      const frac = clamp((driver - (e.open ?? COLLATERAL.open)) / COLLATERAL.span, 0, 1);
      const target = dMin + (e.dMax - dMin) * Math.sqrt(frac);
      const d = s.d[e.id];
      const tau = target > d ? COLLATERAL.tauGrow : COLLATERAL.tauRegress + COLLATERAL.regressExtra * advCol;
      s.d[e.id] = clamp(d + (target - d) * lag(days, tau), dMin, e.dMax);
    }
    // The caudate lobe grows toward the size its share of the outflow sets, and shrinks back more slowly (CAUDATE).
    { const t = this.caudateTarget(), c = s.caudate ?? 1; s.caudate = c + (t - c) * lag(days, t > c ? this.K.CAUDATE.tauGrow : this.K.CAUDATE.tauRegress); }
    // Varix size rises with the portosystemic gradient at once and falls from it over weeks (VARIX.tauFall; see varixTarget).
    for (const site of ['VAR', 'GV']) {
      const raw = this.varixGrown(site), h = s.vRest[site];
      s.vRest[site] = h == null || raw >= h || this.varixCut(site) ? raw : raw + (h - raw) * Math.exp(-days / VARIX.tauFall);
    }
    // (Its grade's held size, holdVarices, remodels toward it over about two months of the disease clock, then is let go.)
    if (s.vHold) for (const site of ['VAR', 'GV']) {
      const h = s.vHold[site]; if (h == null) continue;
      const now = 2 * this.varix(site).r, next = h + (now - h) * lag(days, VARIX.tauRegress);
      s.vHold[site] = next - now < 0.05 ? null : next;
    }
    if (s.vCut != null) {   // the esophageal varices a Warren shunt cut off shrink toward the size the pressure now sets (VARIX.tauCut)
      const to = this.varixTarget('VAR', this.Pf || this.P, true), next = s.vCut + (to - s.vCut) * lag(days, VARIX.tauCut);
      s.vCut = next - to < 0.03 ? null : next;
    }
    if (this.bands > 0) this.bands = Math.max(0, this.bands - 0.02 * days); // bands slough; columns can recur
    // Spleen
    // Venous back-pressure from the right heart (raised IVC) congests the spleen far less than a portal block:
    // congestive hepatopathy rarely causes splenomegaly or more than mild thrombocytopenia.
    const advanced = clamp((p.cirrhosis - RELAX.advLow) / (RELAX.advHigh - RELAX.advLow), 0, 1);
    const spTarget = clamp(11 + 0.5 * Math.max(0, P[this.ni.SPL] - 12 - CAVAL_GAP - 0.6 * Math.max(0, P[this.ni.IVCS] - this.Pbase[this.ni.IVCS] - CAVAL_GAP)), 9, 22);
    // (A spleen that is out keeps the length it had: there is no organ to shrink, and SPLEEN_TONE reads what was taken.)
    if (p.splenicRx !== 2) s.spleen += (spTarget - s.spleen) * (spTarget < s.spleen ? lag(days, RELAX.spleenBase + RELAX.spleenExtra * advanced) : lag(days, RELAX.spleenBase));
    { const target = this.params.splenicRx === 1 ? SPLEEN_INFARCT.share : 0, was = s.spInf || 0; s.spInf = was + (target - was) * lag(days, SPLEEN_INFARCT.tauDays); }   // (the infarcted share of the spleen: SPLEEN_INFARCT)
    // Chronic splanchnic vasodilation & plasma expansion (hyperdynamic circulation)
    // The drive is the portal hypertension OR the portosystemic shunting, whichever is the larger (HYPERDYNAMIC): the gradient starts the
    // splanchnic vasodilation, and the blood that bypasses the liver keeps it up. So a TIPS, which lowers the gradient and raises the
    // shunting, does not let the hyperdynamic circulation relax: the cardiac output stays up and rises over the first months.
    // (the PPG as a catheter reads it, against the cava at the hepatic veins' mouths: the one reference the readings, the TIPS rules and the drive share)
    // (Measured 6 Dec 2026, cirr-decomp: the catheter's PPG and the physical one (CONF − IVCS) agree to 6 L; at 9 and 12 L the catheter's reads 19.7 and
    // 19.5 against 22.3 and 26.5, because the cava below the hiatus collapses under the belly. The drive is already at or near its ceiling there (x 0.98
    // and 0.96 against 1), so the tone target moves 0.011 to 0.016 at most. The physical gradient would count the collapsed segment's drop as portal
    // hypertension, which is the belly's, not the liver's; the catheter's reference keeps the drive on the liver's resistance and the shunting.)
    const ppg = P[this.ni.CONF] - this.ivcAtHepaticVeins(P, (this._iapStillDev ?? 0) + 5);
    const x = Math.max(clamp((ppg - 6) / 14, 0, 1), clamp((shuntShareOf(this.Q, this.ei, p, SHARE_E).share - HYPERDYNAMIC.shareFrom) / (1 - HYPERDYNAMIC.shareFrom), 0, 1));
    const toneT = 1 - 0.45 * x;
    s.splTone += (toneT - s.splTone) * (toneT > s.splTone ? lag(days, RELAX.toneBase + RELAX.toneExtra * advanced) : lag(days, RELAX.toneBase));
    // (The plasma expansion of the hyperdynamic circulation is the kidney's: the sodium it keeps on the vasodilation's drive, kidney.js. It was a target here, 700 mL × x.)
    // Red cells (RED): the anemia of liver disease follows the disease, and the red cell mass follows the marrow's set point
    // (a loss made up over weeks, transfused cells cleared as they age); the plasma refills over the day.
    s.marrow = this.marrow() + (this.marrowTarget() - this.marrow()) * lag(days, RED.marrowDays);
    const b = this.blood, own = this.ownRbc();
    if (b.rbc !== own) b.rbc += (own - b.rbc) * lag(days, own > b.rbc ? RED.upDays * (1 + p.cirrhosis) : RED.downDays);
    this.plasmaRefill(days * 86400 - acuteS, acuteS > 0);
    // The lymphatics remodel toward (but never fully match) the chronic demand, and level off at their most (LYMPH).
    const st = this.starling();
    const capT = Math.min(this.K.LYMPH.max, this.K.LYMPH.base + this.K.LYMPH.adaptFrac * Math.max(0, st.made - this.K.LYMPH.base));
    s.lymphCap += (capT - s.lymphCap) * lag(days, 1 / this.K.LYMPH.adapt);
    // A day's step can carry the fluid past the volume where it balances (the net turns with the volume and the belly's
    // pressure: drained by diuretics, refilled when nearly empty), and the next step back past it, so the volume would
    // swing every day. A step that crosses the balance is taken implicitly instead (the volume whose own net, over the
    // day, leads back to where it started), which settles without swinging.
    // (The fluid the belly takes comes out of the plasma and interstitium (kidneyDay), and the vessels' pressures that drive the overflow fall with it.
    // Starling filtration and renal sodium balance share the plasma compartment.
    // Large net fluxes need smaller steps, and established ascites needs a
    // two-hour ceiling even when the instantaneous net is close to zero.
    // A larger step can alternate between draining and filling the circulation.
    const maxStep = s.ascites >= 500 ? 1 / 12 : (s.ascites > 0 || st.net > 0 || p.diuretics || st.made > ASC_NEAR_CAP * s.lymphCap) ? 1 / 4 : 1;
    const fluidSteps = Math.ceil(days / maxStep);
    const nSub = Math.min(48, Math.max(fluidSteps, Math.ceil(Math.abs(st.net) * 1440 * days / ASC_SUB_ML)));
    let urineRateSum = 0, diureticRateSum = 0;
    for (let j = 0; j < nSub; j++) {
      const sj = j === 0 ? st : this.starling(), dd = days / nSub;
      const a0 = s.ascites, iap0 = this.iap ?? 5, ia0 = iapFromAscites(a0), dt = 1440 * dd;
      const netAt = (a) => { s.ascites = a; this.iap = iap0 + iapFromAscites(a) - ia0; return this.starling().net; };
      // (Also taken implicitly when the net changes by a tenth of the step's own change on the way, as in the fast first litre of a refill, where the
      // net at the start would otherwise fill the belly for the whole day.)
      const a1 = clamp(a0 + sj.net * dt, 0, VMAX);
      const n1 = a1 !== a0 ? netAt(a1) : sj.net;
      // (The protein is booked with the flows the volume moves by: an implicit step booked the start's overflow for the whole step, more than the belly took in,
      // and a belly held at its balance grew richer each day, SOS on diuretics to a SAAG of 0.69 once the take-back was small; test/saag-posthepatic.mjs.)
      let aNew = a1, sP = sj;
      if (a1 !== a0 && (n1 * sj.net < 0 || Math.abs(n1 - sj.net) * dt > 0.1 * Math.abs(a1 - a0))) {
        let lo = Math.min(a0, a1), hi = Math.max(a0, a1);
        for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; if (m - a0 - netAt(m) * dt < 0) lo = m; else hi = m; }
        aNew = (lo + hi) / 2; s.ascites = aNew; this.iap = iap0 + iapFromAscites(aNew) - ia0; sP = this.starling();
      }
      if (a0 + sj.net * dt > VMAX && VMAX - aNew < 2) this.bellyCapped++;   // (within the bisection's last interval of the cap)
      s.ascites = a0; this.iap = iap0;
      this.ascitesProtein(sP, dt);
      s.ascites = aNew;
      // Sodium handling continues in full. Only passive plasma/interstitial
      // equilibration yields to the fraction already handled by colloidStep.
      const covered = clamp(acuteS / 86400 - j * dd, 0, dd);
      kidneyEnsure(this); kidneyDay(this, dd, dd - covered);   // (the sodium, water and albumin books: what the belly took comes out of the plasma and interstitium, the kidney keeps or excretes)
      urineRateSum += s.kid.una;
      diureticRateSum += s.kid.d;
      if (j < nSub - 1) this.settleQuick();
    }
    // The book records each equal-duration substep. Report the same collection
    // in mmol/day, including a fractional day, instead of the final substep's rate.
    // Pressure and tone remain end-of-interval state variables.
    if (nSub > 1) {
      s.kid.una = urineRateSum / nSub;
      s.kid.d = diureticRateSum / nSub;
    }
    this.clotStep(days);
  }

  /** A clot's fresh share organizes, and anticoagulation clears only that share (CLOT_LYSIS). Exact for any step: the fresh part f decays as
   *  exp(-(k·a + 1/τ)·days) (a: 1 on anticoagulation, 0 off) and the clot loses k·a·∫f, so a year in one step or in 365 lands on the same clot. */
  clotStep(days) {
    if (!(days > 0)) return;
    const p = this.params, s = this.slow, th = p.thrombus || {};
    const fresh = (s.clotFresh ??= {}), seen = (s.clotSeen ??= {});
    let changed = false;
    for (const id of new Set([...Object.keys(th), ...Object.keys(fresh), ...Object.keys(seen)])) {
      const c = Math.max(0, +th[id] || 0);
      // (Clot laid down since the last step is fresh. A clot cut down from outside keeps no more fresh clot than it has left: which part a slider takes
      // away is not known, so the fresh part is only capped.)
      const f0 = Math.min(c, (fresh[id] || 0) + Math.max(0, c - (seen[id] || 0)));
      const k = p.anticoag ? clotLysisPerDay(id) : 0, rate = k + 1 / CLOT_LYSIS.organizeDays, decay = Math.exp(-rate * days);
      const lysed = k > 0 ? Math.min(c, f0 * (1 - decay) * k / rate) : 0, c1 = c - lysed;
      if (lysed > 1e-12) { changed = true; if (c1 > 1e-6) th[id] = c1; else delete th[id]; }
      const left = th[id] || 0, f1 = Math.min(left, f0 * decay);
      // (A fresh part under 1e-9 is all organized: dropped, so an anticoagulated old clot stops changing the params, and the page is no longer sent them every day.)
      if (left > 0) { if (f1 > 1e-9) fresh[id] = f1; else delete fresh[id]; seen[id] = left; } else { delete fresh[id]; delete seen[id]; }
    }
    if (changed) this.paramsSelfRev = (this.paramsSelfRev || 0) + 1;
  }

  /** The share of a collateral's lumen open to flow: none where it is occluded (a clot, glue, a coil, BRTO), what the bands leave of the
   *  esophageal varices' columns (C1a, C1b) while they hold, all of it otherwise. Its conductance and its remodeling both read it (computeG, slowStep). */
  patency(e) {
    if (isOccluded(this.params, e.id)) return 0;
    return e.code === 'C1' && this.bands > 0 ? Math.max(0.02, 1 - this.bands / 4) : 1;
  }

  /**
   * Working diameter of a collateral (mm): the largest of
   *  - its remodeled size (slow.d: weeks of growth under a sustained gradient, disease clock);
   *  - an acute, passive opening of the pre-existing channel as the gradient across its route rises
   *    (up to COLLATERAL.acute of the full range; 0, since collaterals and a cavernoma take weeks to
   *    form and they grow on the disease clock; only a clotted portal trunk opens the small
   *    pre-existing bypass veins a little, COLLATERAL.acuteClot, which holds the portal vein near 30 mmHg);
   *  - full size for a spontaneous shunt that is present (an anatomical variant, not remodeled).
   * The result is recorded in slow.dEff so the figure draws what the model conducts.
   */
  // (P: the pressures the route's excess is read at. The physics step reads the instant's (this.P); a shown diameter (diameter(id, Pf)) reads the shown means,
  // so a collateral that opens with the gradient (the acute clot's, which opens on a span of a few mmHg) holds still at rest instead of swinging with the beat:
  // the acute PVT's C1a/C1b shown diameters swung 8% every 7 s, so the worker posted 6 states a second for ever, 17 Nov 2026.)
  collateralD(e, P = this.P) {
    let d = this.slow.d[e.id];
    if (e.spontaneous) d = e.dMax;
    else if (this.refP) {
      const dMin = dMinOf(e);
      const frac = clamp((this.collateralDrive(this.ei[e.id], P) - (e.open ?? COLLATERAL.open)) / COLLATERAL.span, 0, 1);
      // (Keyed to how far the portal trunk is shut, a clot or a narrowing alike, and eased in over CLOT_OPEN: it was keyed to the clot parameter's name, so a 95 % narrowing
      // read a portal pressure of 45.6, above a total clot's 28.9 (engine review H4, 3 Dec 2026).)
      const acute = e.acute ?? (COLLATERAL.acute + (COLLATERAL.acuteClot - COLLATERAL.acute) * clamp((this.occlusion('PV_TRUNK') - CLOT_OPEN[0]) / (CLOT_OPEN[1] - CLOT_OPEN[0]), 0, 1));
      d = Math.max(d, dMin + (e.dMax - dMin) * acute * Math.sqrt(frac));
    }
    // The short/posterior gastric veins feed the fundal varices that the gastrorenal shunt
    // drains: this feeder is only as open as the shunt is.
    if (e.id === 'C2') {
      const g = EDGES[this.ei.C5], gMin = dMinOf(g), gd = Math.max(this.slow.d.C5, (this.slow.dEff || {}).C5 ?? 0);
      d = Math.max(d, dMinOf(e) + (e.dMax - dMinOf(e)) * clamp((gd - gMin) / (g.dMax - gMin), 0, 1));
    }
    if (P === this.P) (this.slow.dEff ||= {})[e.id] = d;   // (what the C2 feeder reads: the step's own, not a shown reading's)
    return d;
  }

  /** The excess gradient that remodels collateral k (slowStep) and opens it at once behind a clot (collateralD): a crossing at the diaphragm reads it
   *  against the hiatus's absolute pressure (routeExcessCrossing), the rest against their route's own ends (routeExcess). One reading for both. */
  collateralDrive(k, P = this.P) { const e = EDGES[k]; return this.crossE[k] ? this.routeExcessCrossing(e.route, P) : this.routeExcess(e.route, P); }
  /** routeExcess for a route that crosses the diaphragm (topology.js FRAME step 3): its chest end drains no lower than the belly's absolute pressure, now and in
   *  the healthy reference (5 mmHg), so a cava the belly squeezes does not read as a blocked one (concession bcs-c9-belly). */
  routeExcessCrossing([a, b], P = this.P) {
    const i = this.ni[a], j = this.ni[b], st = this._iapStillDev ?? 0, pab = this.diaExt(st, st) + this.K.FRAME.REST.abd + this.K.FRAME.pcrit;
    return (P[i] - Math.max(P[j], pab)) - (this.refP[i] - Math.max(this.refP[j], this.K.FRAME.REST.abd + this.K.FRAME.pcrit));
  }
  /** Gradient between two nodes in excess of the healthy gradient (mmHg). */
  routeExcess([a, b], P = this.P) {
    const i = this.ni[a], j = this.ni[b];
    return (P[i] - P[j]) - (this.refP[i] - this.refP[j]);
  }

  /** Total intestinal filtration, including the basal flow used in protein balance.
   *  The existing spl reading is only the increase above that flow. */
  gutFiltration(shown = false) { return this.starling(shown).spl + PROT.gutBase; }

  /** Starling filtration & lymph balance, mL/min; protein in g/dL. `shown`: the screen's reading, from the pressures averaged over one
   *  breath and beat (Pf, iapf: shownMean), so the lymph and its protein hold still at rest; the hemodynamic clock's integration of the
   *  ascites (fastProcesses) reads this instant's, which its sum over time averages out. (The sinusoidal and abdominal pressures swing with
   *  the breath, and the lymph was read off them as they swung: 0.5 to 1.1 mL/min in a healthy liver, the protein 86 to 91 %.) */
  starling(shown = false) {
    const p = this.params, P = shown && this.Pf ? this.Pf : this.P, s = p.cirrhosis;
    const iap = (shown ? this.iapf : undefined) ?? this.iap ?? 5;
    const pic = 25 * (p.albumin / 4.0);
    // How capillarized the sinusoid wall is: as the cirrhosis has it, less the share of its closed pores opened again (fenestrae,
    // a what-if: the pores opened in the same liver, its scar and resistance unchanged). A number at both ends, so a change eases.
    const shut = s * (1 - clamp(p.fenestrae ?? 0, 0, 1));
    const sigH = 0.1 + 0.5 * shut;
    const pMid = 0.6 * (0.7 * P[this.ni.SIN_R] + 0.3 * P[this.ni.CV_R]) + 0.4 * (0.7 * P[this.ni.SIN_L] + 0.3 * P[this.ni.CV_L]);
    const pT = tissueP(iap);
    // Formation (LYMPH): the liver's from the sinusoids' net filtration pressure, never below its healthy rate; the gut's beyond its basal lymph.
    const pull = sinusoidPull(p.albumin, sigH), splOf = (t) => this.K.LYMPH.kfSpl * Math.max(0, (P[this.ni.INT] - t - this.K.LYMPH.splOffset) - 0.9 * (pic - 10));
    // (The liver's lymph is formed over its sinusoids' surface: a smaller liver's as much less at the same pressures, graft.js.)
    const hep = hepLymphOf(pMid - pT, pull, shut, this.K.LYMPH) * (p.liverSize ?? 1), spl = splOf(gutTissueP(iap));
    const cap = this.slow.lymphCap, made = hep + spl, carried = Math.min(made, cap);
    const excess = made - carried;
    const V = this.slow.ascites;
    // The peritoneum's take-back (lymphatics and capillaries), saturating at Shear's ceiling (PERIT.ceil). Diuretics act on the kidney (kidney.js), and
    // the kidney decides how much of what the belly forms the body can spare, so the belly fills by the Starling balance alone.
    const PT = this.K.PERIT, bulkRaw = V > 0 ? Math.min(PT.bulk, V * PT.bulkL) + PT.kIap * (iapFromAscites(V) - 5) : 0;
    const bulk = bulkRaw > 0 ? PT.ceil * Math.tanh(bulkRaw / PT.ceil) : bulkRaw;
    const reabs = bulk, net = excess - reabs;
    // (Kept for the readers of the fluid card (fingerprint.js, the app): the peritoneal diuretic draw, the kidney's held overflow and the salt cap are
    // retired with the kidney's landing, so they read none.)
    const water = 0, extra = 0, held = 0, saltBound = false;
    // Protein: what crosses each bed (sieving by the wall's reflection coefficient, more complete the faster
    // the filtration), then the overflow's mix of liver and gut lymph.
    const alb = p.albumin, glob = 3 + 0.8 * s;          // plasma, g/dL (globulins rise in cirrhosis)
    const sA = PROT.sigHep0 + PROT.sigHepCirr * shut, sG = Math.min(0.95, sA + PROT.sigGlob);
    const jg = spl + PROT.gutBase, gA = sieve(PROT.sigGut, jg, PROT.psGut), gG = sieve(Math.min(0.97, PROT.sigGut + 0.05), jg, PROT.psGut);
    const hA = sieve(sA, hep, PROT.psHep) * alb, hG = sieve(sG, hep, PROT.psHep) * glob;
    const wH = PROT.hepWeep * hep, wS = jg;
    const inAlb = (wH * hA + wS * gA * alb) / (wH + wS), inGlob = (wH * hG + wS * gG * glob) / (wH + wS);
    const prot = { sigma: sA, alb, glob, hepAlb: hA, hepTP: hA + hG, lymphProt: (hA + hG) / (alb + glob), inAlb, inGlob };
    this.flows = { hep, spl, carried, excess, held, extra, reabs, bulk, water, prot };
    const ascAlb = this.slow.ascAlb ?? inAlb, ascTP = ascAlb + (this.slow.ascGlob ?? inGlob);
    return { hep, spl, made, carried, cap, net, excess, saltBound, held, extra, bulk, water, prot, ascAlb, ascTP, saag: alb - ascAlb, highProtein: ascTP >= 2.5 };
  }

  /**
   * Peritoneal protein balance over dtMin minutes. Overflow lymph brings protein in; the peritoneal
   * lymphatics take fluid back whole (no change in concentration), while diuretic-driven reabsorption takes
   * mostly water. At a steady volume that settles at C = C_in · inflow / (inflow − σ·water); the fluid
   * relaxes toward it as fast as it turns over (stable on the one-day clock too). The grams are albumin.js's (albuminStep).
   */
  ascitesProtein(st, dtMin) {
    kidneyEnsure(this);   // (an engine that never loaded a preset starts its books at its first step)
    albuminStep(this, st, dtMin);   // (albumin.js: the ascitic protein is grams in a conserved balance)
  }

  // ───────────────────────── actions ─────────────────────────
  addVolume(mL, hct = 0, silentPlasma = false, source = null) {
    const i = this.ni.UPPV;
    this.V[i] += mL;
    const [Pk, Ps] = this.nodeK[i];
    this.P[i] = this.ext[i] + ptmOf(this.V[i], this.nodeC[i], Pk, Ps);
    // A direct pure-plasma challenge is unbooked but still transient. Raising
    // the refill target here would recreate the load after a bleed. Internal
    // transfers, baseline resets and the patient's own red cells reset it.
    // Donated cells count at the anemic marrow's rate (rbc's units).
    this.blood.rbc += silentPlasma ? mL * hct : mL * hct / this.marrow();
    if (!silentPlasma) this.blood.infused += mL;
    else if (hct !== 0 || source != null || this.blood.fillVolume == null) {
      this.blood.ref = (this.blood.ref ?? BLOOD_BASE) + mL;
      if (this.blood.own != null) this.blood.own += mL * hct;
    }
  }

  /** Salt and water the patient keeps (mL; negative gives it up): the patient's own volume, which the tissues do not refill away (addVolume's silent plasma, red cells at the healthy
   *  share). The place the app, a saved patient's steps, a preset's `volume` and a slide's `retain` all come in, so the range holds everywhere: what would leave the blood volume under
   *  VOLUME_FLOOR or over VOLUME_CEIL is not taken, the rest is. Returns the mL taken (0 for a non-number). addVolume itself stays unbounded: the kidney's books move plasma through it
   *  and must stay equal to what it took (kidney.js). Review of 13 Dec 2026: two steps of -3000 mL read blood volume -1,000 mL and a mean pressure of -33. */
  retain(mL) {
    if (!Number.isFinite(mL)) return 0;
    const bv = this.bloodVolume();
    mL = mL < 0 ? -Math.min(-mL, Math.max(0, bv - VOLUME_FLOOR)) : Math.min(mL, Math.max(0, VOLUME_CEIL - bv));
    if (Math.abs(mL) < 1e-6) return 0; // (a millionth of a mL is the rounding of the sum at the limit, not a volume to give or take)
    this.addVolume(mL, 0.35, true);
    // Only this external adjustment crosses the boundary. addVolume is also used
    // for internal transfers. A preset's initial volume precedes the kidney books.
    const k = this.slow.kid;
    if (k) k.retained = (k.retained ?? 0) + mL;
    return mL;
  }
  /** What is wrong with the model's state when it cannot be a patient, or null: a blood volume that is not a number or is not above nothing. The bedside clock stops on it (worker-core tick),
   *  as it does for a pressure that is not a number, instead of running on and drawing a patient with -1,000 mL of blood. */
  stateFault() {
    const bv = this.bloodVolume();
    if (!Number.isFinite(bv)) return 'The model\'s blood volume is not a number.';
    if (bv <= 0) return `The model\'s blood volume fell to ${Math.round(bv)} mL, which no patient has.`;
    return null;
  }

  infuse(kind) {
    // A litre of saline contains 154 mmol of sodium. Convert to the same
    // extracellular volume units as kidneyDay, per 250 mL the vessels take.
    // Queued bags keep their saved conversion for the rest of their delivery.
    const na = this.K.KID.na;
    const fluids = {
      crystalloid: { vol: 250, hct: 0, dur: 900, ecf: 4 * 154 / na },
      prbc: { vol: 300, hct: 0.6, dur: 600, ecf: 1 },   // (the blood pool is red cells and plasma together)
      // The gram dose follows the volume actually delivered, including partial bags.
      // A snapshot from the old engine has no alb on an albumin bag: all its grams
      // were credited on queuing. Keep that snapshot's remaining fluid protein-free.
      albumin: { vol: 400, hct: 0, dur: 900, ecf: 1, alb: this.K.KID.gInfusion / 400 },
      albumin20: { vol: 200, hct: 0, dur: 900, ecf: 1, alb: 0.20 }, // 40 g, Umgelter 2008. No assumed multiplier for plasma expansion.
      plasma: { vol: 250, hct: 0, dur: 900, ecf: 1, alb: 0.04 },   // (plasma's albumin, 4 g/dL: 10 g in the unit)
    };
    if (typeof kind !== 'string' || !Object.hasOwn(fluids, kind)) return;
    const spec = fluids[kind];
    if (kind === 'crystalloid' && !(Number.isFinite(na) && na > 0 && Number.isFinite(spec.ecf)))
      throw new RangeError('Invalid plasma sodium for saline infusion');
    kidneyEnsure(this);   // Start the books before the first drop, even without a preset.
    this.infusions.push({ kind, rate: spec.vol / spec.dur, remaining: spec.vol, hct: spec.hct, ecf: spec.ecf, alb: spec.alb });
  }

  hemorrhage(mL) {
    // Instant external blood loss (for tests / scenarios). A negative or non-finite amount is no loss: it took blood from nowhere or none at all (a negative one gave blood
    // with no red cells' share booked), re-audit 10 Dec 2026.
    if (!(mL >= 0) || !Number.isFinite(mL)) return 0;
    // The model keeps BLEED_FLOOR (0.6: the 40 % loss the ATLS classes above in RESERVOIR's note reach) of the patient's reference volume: an instant loss takes only what leaves that much, and the rest is refused (returned: the mL taken). Past it the
    // pressures leave the range the model stands on (a healthy patient at 40 % of its volume reads a mean pressure of 2 mmHg, at 10 % -9; a cirrhotic one 13 at half) and the blood volume went negative
    // (the Advanced -500 mL button, pressed 14 times: -1,999 mL, re-audit 10 Dec 2026, A7b; the floor is Mohammad's pick). A bleed that runs (a rupture) is not taken here: it leaks in proportion to
    // the pressure it is under.
    mL = Math.min(mL, this.bloodRoom());
    if (!(mL > 0)) return 0;
    const hct = this.hctEq();
    const per = mL / 2;
    for (const id of ['UPPV', 'LOWV']) {
      const i = this.ni[id];
      this.V[i] -= per;
      const [Pk, Ps] = this.nodeK[i];
      this.P[i] = this.ext[i] + ptmOf(this.V[i], this.nodeC[i], Pk, Ps);
    }
    this.blood.rbc -= mL * hct;
    this.blood.lost += mL;
    this.salineAfterBleed(mL);
    if (this.slow.kid) kidneyBleed(this, mL, mL * (1 - hct));   // (the plasma that left, with its albumin)
    return mL;
  }
  /** The blood volume (mL) an instant loss cannot take the patient below: BLEED_FLOOR of the volume it refills toward. */
  bloodFloor() { return BLEED_FLOOR * Math.max(1000, this.refillTarget()); }
  /** The mL an instant loss (hemorrhage) can still take before the floor: what the Advanced row reads to say how much blood is left to take. */
  bloodRoom() { return Math.max(0, this.bloodVolume() - this.bloodFloor()); }

  rupture(site, tear = 0.6) {
    this.bleed = { active: true, site, G: 0.25 * tear, clot: 0, press: 0, total: 0, tear, t0: this.t, day: this.day };
    this.pushEvent({ id: 'VARIX_RUPTURE', severity: 'critical', title: site === 'VAR' ? 'Esophageal varix ruptured' : 'Gastric varix ruptured', anchor: site });
  }

  stopBleed(reason) {
    if (!this.bleed.active) return;
    const site = this.bleed.site;
    this.bleed = { active: false, site: null, G: 0, clot: 0, total: this.bleed.total };
    this.pushEvent({ id: 'BLEED_STOPPED', severity: 'ok', title: reason === 'band' ? 'Bleeding controlled by banding' : reason === 'balloon' ? 'Bleeding controlled by balloon tamponade' : reason === 'glue' ? 'Bleeding controlled by glue' : 'Bleeding stopped (clot formed)', anchor: reason === 'balloon' || reason === 'glue' ? site : 'VAR' });
  }

  band() {
    this.bands = Math.min(4, this.bands + 1);
    if (this.slow.vHold) this.slow.vHold.VAR = null;   // (banding grades the varix by what the bands left: no held size)
    if (this.bleed.active && this.bleed.site === 'VAR') this.stopBleed('band');
  }

  /** The belly's fluid set to `mL` from outside (a scenario's or a validation row's patient who arrives with that fluid), not the day's Starling balance. Writing
   *  `slow.ascites` alone leaves the kidney's books where they were, and the next day step books the jump as plasma the belly took (a 7 L jump: perfusion pressure
   *  15,946 mmHg, blood volume -4e+231 mL, validation row tips.pv.3d.quiroga). The books and the ascitic albumin move with it (kidney.js kidneyAscites). */
  setAscites(mL) {
    if (!Number.isFinite(mL)) return;
    kidneyEnsure(this);
    const V1 = clamp(mL, 0, VMAX);   // (millilitres, held to what the belly holds, as the day step holds it; a value in litres is not recognised: 9 sets 9 mL)
    if (this.slow.kid) { const p = this.starling().prot; kidneyAscites(this, V1, p.inAlb, p.inGlob); }
    this.slow.ascites = V1;
  }

  paracentesis(mL, albumin) {
    if (!(mL >= 0) || !Number.isFinite(mL)) return 0;   // (a negative amount added ascites; a non-finite one is no amount)
    kidneyEnsure(this);
    const removed = Math.min(mL, this.slow.ascites);
    const v0 = this.slow.ascites, alb0 = this.slow.ascAlb;
    this.slow.ascites -= removed;
    // The fluid and its albumin leave the body (kidney.js kidneyTap); with albumin, KID.gTap grams per litre are given. Post-paracentesis circulatory
    // dysfunction is not a rule here: the fluid re-forms from the plasma and the interstitium through the Starling balance, and the kidney's renin
    // drive answers the fall in arterial filling (Mohammad, 6 Dec 2026: "Renin activation via the kidney").
    kidneyTap(this, removed, alb0, v0, albumin);
    return removed;
  }
  /** Albumin given, `g` g/dL of the present plasma (kept as an entry point for slides and tests): booked as grams (kidney.js, albumin.js). */
  giveAlbumin(g) {
    kidneyEnsure(this);
    kidneyAlbumin(this, g * this.bloodVolume() * (1 - this.hctEq()) / 100);
  }

  startValsalva(sec = 10) { this.valsalva = { start: this.t, until: this.t + sec }; }

  /** How far the strain has built, 0 to 1 (1 is the Valsalva's 30 mmHg of chest and belly pressure): it rises over STRAIN_RISE s while held and, once
   *  let go (a hold's `rel`) or timed out (`max`), falls back over STRAIN_FALL s. The timed 10 s strain (startValsalva) has neither and stops at its end. */
  strainLevel(t = this.t) {
    const v = this.valsalva;
    if (!(t < v.until)) return 0;
    const rel = v.rel >= 0 ? v.rel : v.max > 0 && t >= v.max ? v.max : -1;
    const held = rel >= 0 ? rel : t;
    return Math.min(1, Math.max(0, held - v.start) / STRAIN_RISE) * (rel >= 0 ? Math.max(0, 1 - (t - rel) / STRAIN_FALL) : 1);
  }
  /** A momentary strain (a deck slide's hold-to-strain button): on starts it and holds it, off lets go and it falls back over STRAIN_FALL s. A hold
   *  lets go by itself after STRAIN_MAX s, as nobody holds a strain for long. Pressed again on the way down, it rises from where it is. */
  holdStrain(on) {
    const v = this.valsalva, t = this.t, held = v.max > 0 && t < v.max && !(v.rel >= 0);
    if (on) {
      if (held) return;
      this.valsalva = { start: t - this.strainLevel(t) * STRAIN_RISE, until: t + STRAIN_MAX + STRAIN_FALL, max: t + STRAIN_MAX, rel: -1 };
    } else if (held) this.valsalva = { start: v.start, until: t + STRAIN_FALL, max: v.max, rel: t };
  }

  pushEvent(ev) {
    const e = { ...ev, t: this.t, day: this.day, clockS: this.clockS, key: `${ev.id}-${this.eventCount++}` };
    this.newEvents.push(e);
    this.eventLog.push(e);
    if (this.eventLog.length > 200) this.eventLog.shift();
  }

  // ───────────────────────── measurement helpers ─────────────────────────
  diameter(id, P = this.P, ext = this.ext, iap = this.iap) {
    const k = this.ei[id], e = EDGES[k];
    if (e.kind === 'collateral') {
      const f = this.edgeF[k], t = this.edgeT[k];
      const lf = this.liftN[f], lt = this.liftN[t];
      const a = 0.5 * (tubeArea(P[f] - lf - ext[f], 0.08) / tubeArea(this.refP[f] - lf, 0.08) + tubeArea(P[t] - lt - ext[t], 0.08) / tubeArea(this.refP[t] - lt, 0.08));
      const present = edgePresent(e, this.params);
      return present && !isOccluded(this.params, e.id) ? this.collateralD(e, P) * Math.sqrt(a) : 0;
    }
    if (e.kind === 'shunt') {
      if (e.shunt === 'tips') return this.params.tips.on ? this.params.tips.d : 0;
      if (e.shunt === 'dips') return this.params.dips.on ? this.params.dips.d : 0;
      if (e.shunt === 'custom') return this.params.customShunts?.[e.id] || 0;
      return this.G[k] > 0 ? (e.d || 3) : 0;
    }
    const base = id === 'PV_TRUNK' && this.params.pvWidth > 0 ? this.params.pvWidth : e.d || 3;   // (the portal trunk's width is the patient's own: pvWidth)
    if (e.kind !== 'vein' && e.kind !== 'diode') return base;
    const f = this.edgeF[k], t = this.edgeT[k];
    const lift = this.liftE[k], x = this.extFor(this.edgeExt[k], ext, iap) + lift;   // (the collapse point as computeG has it: liftE)
    const a = 0.5 * (tubeArea(P[f] - x) / tubeArea(this.Pbase[f] - lift) + tubeArea(P[t] - x) / tubeArea(this.Pbase[t] - lift));
    return base * Math.sqrt(a) * Math.sqrt(1 - this.occlusion(id) * 0.9);
  }

  /** Mean velocity (cm/s), signed. */
  /** A stent's hydraulics as they stand (stent-geom.js): its flow (mL/s, smoothed as the readouts are), the pressure across it (mmHg,
   *  portal end less systemic end), its open and waist mean velocities (cm/s), and the pressure each part takes (mmHg: tract, wall with
   *  waistWall its waist's share, entry, jet, inlet, total), written into `out`; null when the stent is not open. The sibling cards,
   *  tiles and curves read this, so the model's split and theirs cannot differ. */
  stentState(id, out = null) {
    const k = this.ei[id], e = EDGES[k], kind = kindOf(e);
    if (!kind || !(this.G[k] > 0)) return null;
    const p = this.params, d = kind === 'tips' ? p.tips.d : kind === 'dips' ? p.dips.d : p.customShunts?.[id];
    if (!(d > 0)) return null;
    const o = out || { parts: {}, geom: {} };   // alloc-rare: a reader that brings no record (a test, the compare request); the tick brings its own
    const q = this.Qf ? this.Qf[k] : this.Q[k], P = this.Pf || this.P, s = this.occlusion(id);
    const g = geomOf(p, id, kind, o.geom || (o.geom = {})), su = END_U[endSiteOf(p, id)], r = stentParts(kind, d, q, this.viscosity(), s, g, o.parts || (o.parts = {}), su);   // alloc-rare: a record brought without them, once
    for (const f of ['tract', 'wall', 'waistWall', 'entry', 'jet', 'inlet', 'jetEnd', 'jetWaist', 'wallEnd', 'wallWaist', 'total']) r[f] *= q;
    const A = Math.PI * (d / 10) * (d / 10) / 4;
    // (Its two narrowings, stent-geom.js: the end stenosis `end` at its end `site`, the waist `red` mid stent. s, dWaist and vWaist are the
    // narrowest lumen of the two, as the Narrowest lumen tile and the jet read it.)
    const n = Math.max(s, g.red || 0);
    o.kind = kind; o.d = d; o.end = s; o.red = g.red || 0; o.site = endSiteOf(p, id); o.s = n; o.dWaist = d * (1 - n); o.q = q; o.flow = q * 0.06;
    // The lesion kinds (17 Nov 2026, the external review's "intentional reduction"): the waist is a reduction made on purpose (against encephalopathy, a
    // constrained stent), the end stenosis is dysfunction. o.lesion names what the stent has ('none', 'stenosis', 'reduction' or 'both'); o.gateKind
    // what each Doppler gate (proximal, mid, distal) reads a jet from ('stenosis', 'reduction' or null), so a deliberate reduction's jet reads as intended.
    const hasS = s > 0.004, hasR = o.red > 0.004, gk = o.gateKind || (o.gateKind = [null, null, null]);   // alloc-rare: made with the record
    o.lesion = hasS && hasR ? 'both' : hasR ? 'reduction' : hasS ? 'stenosis' : 'none';
    gk[0] = hasS && o.site === 'proximal' ? 'stenosis' : null; gk[1] = hasR ? 'reduction' : null; gk[2] = hasS && o.site === 'distal' ? 'stenosis' : null;
    o.dp = P[this.edgeF[k]] - P[this.edgeT[k]];
    o.vOpen = q / A; o.vWaist = n > 0 ? q / (A * (1 - n) * (1 - n)) : q / A;
    // The three Doppler points as the scanner reads them (the card's own numbers, stentReadsOf: the open stent's mean × dopplerK at each gate, the
    // narrowing's jet where the waist lies) and the highest of them, the stent's peak velocity: the tile and the Doppler cannot differ.
    const peaks = o.peaks || (o.peaks = [0, 0, 0]);   // alloc-rare: made with the record
    stentReadsOf(p, id, Math.abs(q) / (Math.PI * (this.diameter(id) / 10) * (this.diameter(id) / 10) / 4) * dopplerK(e), peaks);
    // A stent that has almost stopped (flow-cuts.js stentStillHeld, with its memory in the record so a flow hovering at the cut-off does not flip it) is
    // stopped everywhere: no flow, no velocity at any gate or at the waist, no friction or jet (the pressure across it, dp, is held by the blockage, not
    // lost to flow). This record is the one rule: the vessel card's Stasis, the Doppler, the tiles, the side view, the trace and the loss bar read it
    // (play-test 17 Nov 2026: 0 cm/s on the card, 29 at the waist on the Along view and "Stasis" turning "Patent" at an 88 % stenosis).
    o.still = stentStillHeld(q, o.still === true);
    if (o.still) {
      peaks[0] = 0; peaks[1] = 0; peaks[2] = 0; o.vOpen = 0; o.vWaist = 0; o.q = 0; o.flow = 0;
      for (const f of ['tract', 'wall', 'waistWall', 'entry', 'jet', 'inlet', 'jetEnd', 'jetWaist', 'wallEnd', 'wallWaist', 'total']) r[f] = 0;
    }
    o.vPeak = Math.max(peaks[0], peaks[1], peaks[2]);
    // (The record is one descriptor of one moment, for a card to pin whole (external review, 17 Nov 2026): its geometry (geom, d, end, red, site), its
    // readings, the direction of its flow (dir: 1 portal to systemic, −1 reversed, 0 stopped; the parts are signed with the flow, so a reversed
    // stent's parts and dp are both negative), the raw residual of its pressure split (resid: dp less the parts' sum, mmHg, signed; the smoothed
    // pressures and flow are not one instant, so it is small but not 0 while the patient moves, and 0 once settled) and the patient's revision.)
    o.dir = o.still ? 0 : q < 0 ? -1 : 1; o.resid = o.still ? 0 : o.dp - r.total; o.rev = this.paramsRev | 0;
    // The same stent on a bench: the flow (L/min) it would carry with a fixed BENCH_DP across it and no patient behind it (the tube-alone line of the Tests card's curves).
    o.bench = benchFlow(kind, d, this.viscosity(), s, g, BENCH_DP, su) * 0.06;
    return o;
  }

  velocity(id) {
    const k = this.ei[id], e = EDGES[k];
    const q = e.lobar ? this.lobarFlow(k) : this.Q[k];
    // A lumped bundle (e.g. the jejunal and ileal veins) is drawn at one vein's width but its flow
    // reaches the probe through a wider trunk: vd is the diameter the probe sees.
    const d = Math.max(0.5, this.diameter(id) * (e.vd ? e.vd / e.d : 1)) / 10; // cm
    return q / (Math.PI * d * d / 4);
  }

  /** The flow (mL/s) in a lobar hepatic artery (topology lobar: A_HR, A_HL): its lobe's arteriolar flow plus its share of the flow filling
   *  the hepatic arterial tree's compliance (the HA node's: what the common hepatic artery brings in less what leaves the node). The two
   *  lobes' shares, by their arteriolar flow, add up to the common hepatic artery's flow at every instant; over a beat the filling averages out. */
  lobarFlow(k) {
    // (The two lobes, with their shunts, add up to the common hepatic artery's flow at every instant.)
    const HA = this.ni.HA;
    let qin = 0, qart = 0, qout = 0;
    for (let j = 0; j < this.E; j++) {
      if (this.edgeT[j] === HA) qin += this.Q[j];
      else if (this.edgeF[j] === HA) { qout += this.Q[j]; if (EDGES[j].lobar) qart += Math.abs(this.Q[j]); }
    }
    const share = qart > 1e-9 ? Math.abs(this.Q[k]) / qart : 0;
    const ap = this.ei[EDGES[k].lobar];   // (the lobe's arterioportal fistula, intrahepatic: it leaves the tree past the lobar artery; the diffuse shunt is in Q[k] already)
    return this.Q[k] + (ap != null ? this.Q[ap] : 0) + share * (qin - qout);
  }

  /** Doppler velocity (cm/s), signed: the time-averaged peak of the spectrum (see dopplerK). */
  dopplerVelocity(id) {
    return this.velocity(id) * dopplerK(EDGES[this.ei[id]]);
  }

  /** A varix that was obliterated (BRTO or coils) and is open again regrows to the size the pressure sets over about VARIX.tauReopen
   *  seconds of model time, instead of taking it in one frame (16 Nov 2026: BRTO switched off took the fundal varices from none to Large with red wale
   *  signs at once). It is 0 while closed and 1 once regrown; the quiet steps of a settle and the disease clock take it at once. */
  varixRegrow(dt) {
    const g = this.vGrow || (this.vGrow = { VAR: 1, GV: 1 });
    for (const site of ['VAR', 'GV']) g[site] = this.varixObliterated(site) ? 0 : Math.min(1, g[site] + dt / VARIX.tauReopen);
  }

  /** The radius (mm) of a varix at the current gradient. It follows the gradient as it changes (smoothed over a few
   *  seconds by the display-filtered pressures), up to a ceiling that grows over weeks with the coronary vein; banding shrinks it until the bands slough.
   *  A rise is at once; a fall waits for the wall to remodel (VARIX.tauFall, slow.vRest). */
  varixTarget(site, P = this.Pf || this.P, noKeep = false) {
    // Both kinds of varix follow the portosystemic pressure gradient above its healthy value, the same quantity
    // that recruits collaterals (see routeExcess): the portal-to-systemic drop for esophageal varices (portal
    // pressure above the right atrium it drains to; no varices below an HVPG-like gradient of ~10, large ones
    // from ~12-14, very large above ~20) and splenic vein to IVC for fundal ones. Absolute venous pressure
    // grows nothing: in right heart failure or constriction the whole bed is high and the gradient is nil.
    // Portal pressure, not the pressure inside the varix, because the collaterals themselves drop it as they
    // open and the size must not fall away as they do.
    // (A Warren shunt ties the coronary vein off the portal vein: nothing of the portal pressure reaches the esophageal varices then, so they follow
    // the pressure of their own feeding vein, the stomach's, which drains through the short gastric veins to the renal vein.)
    // Fundal varices exist only where a gastrorenal shunt can drain them.
    // Isolated fundal varices (IGV1) have no esophageal varices beside them, until BRTO closes their shunt.
    // BRTO plugs that shunt and its short gastric feeder and obliterates the varices with it: they shrink back to a
    // resting vein even though the splenic-to-caval gradient that sized them climbs once the shunt is closed. EUS-guided coils and
    // glue cast the varix itself (the feeder, C2, closed with the shunt left open): it too is obliterated, whatever the gradient.
    // (Coils in the coronary vein, C1a, take the esophageal varices' feeder: the portal pressure no longer reaches them, so they too shrink back, whatever the gradient.)
    // (Esophageal varices are collaterals too, so they take weeks to form: varixGrown caps their size by how far the coronary
    // vein feeding them has remodeled on the disease clock, none at the onset of an acute block. Fundal varices ride
    // on a gastrorenal shunt that is present from birth, so they are not capped.)
    const grown = this.varixGrown(site, P);
    // A fall in the pressure waits for the wall (VARIX.tauFall); a varix that has been closed off does not.
    const held = this.varixCut(site) ? null : this.slow.vRest?.[site];
    const rest = held != null && held > grown ? held : grown;
    const open = this.vGrow ? this.vGrow[site] : 1;   // (regrowing after a closure: varixRegrow; a smoothstep, so it starts and lands without a corner)
    const regrown = open >= 1 ? rest : VARIX.r0Healthy + (rest - VARIX.r0Healthy) * open * open * (3 - 2 * open);
    const r = site === 'VAR' ? VARIX.r0Healthy + (regrown - VARIX.r0Healthy) * Math.pow(0.6, this.bands) : regrown;
    // A Warren shunt drops the pressure in them at once, but the wall took weeks to build and takes months to go: they stay as they were,
    // slack under the low pressure (varix: the radius follows the pressure across the wall), and shrink over about three months (vCutStep).
    // Most are small or gone by a year; shunt failure or a stenosis puts the pressure back and they swell again at once.
    const kept = site === 'VAR' && !noKeep ? this.slow.vCut : null;
    return kept != null && kept > r ? kept : r;
  }

  /** Whether the varix is closed off rather than relieved (the cases listed in varixTarget): it is then held at a resting vein whatever the gradient. */
  varixObliterated(site) {
    const p = this.params;
    return (site === 'GV' && (p.spontaneous.C5 === false || p.occluded.C5 || p.occluded.C2)) || (site === 'VAR' && ((p.isolatedGV && !p.occluded.C5) || !!p.occluded.C1a));
  }

  /** Whether the varix has been cut off from the pressure that sized it rather than relieved of some of it: closed off (varixObliterated), or the
   *  esophageal varices after a Warren shunt, whose coronary vein is tied off the portal vein. These do not wait for the wall (VARIX.tauFall). */
  varixCut(site) { return this.varixObliterated(site) || (site === 'VAR' && !!this.params.dsrs); }

  /** The radius (mm) the pressure alone gives a varix, before banding and before the lag on its fall (varixTarget). */
  varixGrown(site, P = this.Pf || this.P) {
    const p = this.params;
    const ex = site === 'VAR' ? this.routeExcess([p.dsrs ? 'LGV' : 'CONF', 'RA'], P) : this.routeExcess(['SV', 'IVCI'], P);
    const ex0 = this.varixObliterated(site) ? -1e9 : ex;
    // (Hepatic veins blocked, Budd–Chiari: the portal bed has outlets cirrhosis lacks, the caval, capsular and intrahepatic collaterals, so the gradient from the portal vein to the right atrium sizes an esophageal varix less than it does there: VARIX.kBlocked. Left whole, the cirrhosis rule gave an 11 mm varix and a wall stress three times the tear point, 16 Nov 2026.)
    const k = (site === 'GV' ? VARIX.kGV : VARIX.k) * (hvBlocked(p) ? VARIX.kBlocked : 1);
    return clamp(VARIX.r0Healthy + k * Math.max(0, ex0 - (site === 'GV' ? VARIX.openGV : VARIX.open)), VARIX.r0Healthy, VARIX.r0Healthy + this.varixMature(site) * (VARIX.rMax - VARIX.r0Healthy));
  }

  /** A vasoactive drug that lowers the portal pressure (a beta-blocker, terlipressin, octreotide) drops the varix's distending pressure within
   *  seconds, but the varix's wall took weeks to build and takes weeks to go (app review H5, 5 Nov 2026: Large regraded Small within about
   *  2.5 s). When one is started, the size the varix had is held for its grade (varixGraded), and slowStep lets that go on the disease clock.
   *  The drawn and measured diameter (varix, metrics varix.d) still follows the pressure at once, as the drawing of it is asked to. */
  holdVarices(prev, p) {
    // A Warren shunt cuts the esophageal varices' feeder (the coronary vein): the varices keep the size they had while the pressure in them falls (varixTarget).
    if (!prev.dsrs && p.dsrs) this.slow.vCut = this.varixTarget('VAR', this.Pf || this.P);
    else if (prev.dsrs && !p.dsrs) this.slow.vCut = null;   // (the feeder is open again: the pressure sizes them)
    const on = (q) => VASO_DRUGS.some((k) => !!q?.drugs?.[k]);
    const h = this.slow.vHold || (this.slow.vHold = { VAR: null, GV: null });
    if (!on(p)) { h.VAR = h.GV = null; return; }
    const started = VASO_DRUGS.some((k) => !!p.drugs?.[k] && !prev.drugs?.[k]);
    if (!started) return;
    for (const site of ['VAR', 'GV']) { const d = 2 * this.varix(site, this.Pf || this.P, 0, undefined, this.extf || this.ext).r; if (h[site] == null || d > h[site]) h[site] = d; }   // (with the params before the drug: its pressures are still those)
  }
  /** The diameter (mm) a varix is graded at: its diameter d now, or the size held since a drug was started, whichever is larger (holdVarices). */
  varixGraded(site, d) {
    const h = this.slow.vHold?.[site];
    return h != null && h > d ? h : d;
  }

  /** The arterial pressure the baroreflex defends in this patient: 93 mmHg, less the reset of the hyperdynamic circulation and of pregnancy (tone: the first only, which sets the gut's tone). */
  mapSetOf(tone = false) { return MAP_SET - MAP_DROP * clamp((1 - this.slow.splTone) / 0.45, 0, 1) - (tone ? 0 : PREGNANCY.mapDrop * pregnancyLevel(this.params.gestation)); }

  /** How far the channel feeding a varix has remodeled (0 at the onset of a block, 1 once established). */
  varixMature(site) {
    if (site === 'GV') return 1;
    if (this.params.isolatedGV && !this.params.occluded.C5) return 0;   // BRTO closes the shunt: esophageal varices can form
    const ch = EDGES[this.ei.C1a], chMin = dMinOf(ch);
    return clamp((this.slow.d.C1a - chMin) / (ch.dMax - chMin) / VARIX.mature, 0, 1);
  }

  /** The varix at the pressures P. air (mmHg) is the pressure of the air in the lumen round it, read view-only: it is taken off the pressure
   *  across the wall and so off the radius seen, and nothing else moves. It is never sent through the solver, which would collapse the varix
   *  and choke its own collateral (the balloon's way; HVPG 16.5 → 18.0 at 20 mmHg). r0: the resting radius, when a caller has it already. */
  varix(site, P = this.P, air = 0, r0 = this.varixTarget(site), ext = this.ext) {
    const i = this.ni[site];
    // (`ext` goes with `P`: the shown means of pressure and of the outside pressure, or this instant's of both. Pressure held at its mean under the breath's
    // swing of the intrathoracic and abdominal pressure made the drawn and printed diameter swing with every breath, 16 Nov 2026.)
    const ptm = P[i] - ext[i] - air;
    const ref = this.refP ? this.refP[i] : this.Pbase[i];
    // The vein swells with the pressure above its own resting level, not with a rise shared by the whole venous
    // bed: central venous pressure above its baseline (right heart failure, constriction) lifts every vein
    // together and is not a varix, so it is taken off the distending pressure. The wall stress below still
    // uses the full transmural pressure.
    const ra = this.ni.RA, raRise = Math.max(0, P[ra] - (this.refP ? this.refP[ra] : this.Pbase[ra]));
    // A vein that has not yet remodeled into a varix is not distended into one either.
    const r = r0 * (1 + this.varixMature(site) * (Math.sqrt(tubeArea(ptm - raRise, 0.08) / tubeArea(ref, 0.08)) - 1));
    const w = Math.max(0.12, VARIX.w0 / r0) * (site === 'GV' ? 1.4 : 1);
    const T = Math.max(0, ptm) * r / w;
    // (ratioShown: the stress index as the tiles show it (wall-read.js), over the tear point, so every percentage printed agrees with the index beside it.)
    return { ptm, r, r0, w, T, ratio: T / VARIX.Tcrit, ratioShown: wallIndex(ptm, r, w) / VARIX.Tcrit };
  }

  /** The diameter (mm) a varix is seen at with 0, 1, … n − 1 mmHg of air in the lumen round it (varix above). The pressures are held. */
  varixAir(site, P = this.P, n = 21, ext = this.ext) {
    const r0 = this.varixTarget(site);
    return Array.from({ length: n }, (_, a) => 2 * this.varix(site, P, a, r0, ext).r);
  }

  /** One hepatic vein as a catheter finds it (v: 'R', 'M' or 'L'): its free pressure (the vein's own node), its wedged pressure (the pressure its wedge
   *  compartment settles to with the balloon up: the weighted mean of the sinusoids and central veins its stagnant column and leak join, the
   *  compartment's outflow shut) and whether a catheter can reach it from the cava (its ostium less than HV_ACCESS.shut occluded). The wedged and free
   *  pressures are always the SAME vein's (Baveno VII: WHVP and FHVP in one hepatic vein); a vein narrowed at its ostium (HV_ACCESS.narrow) is read
   *  but carries a caveat: the free pressure is then upstream of the narrowing, not the cava's. */
  hepaticVein(v, P = this.P) {
    const ei = this.ei, k = HV_WEDGE[v], lc = this.G[ei[k.col]], ll = this.G[ei[k.leak]];
    const sc = this.ni[EDGES[ei[k.col]].from], sl = this.ni[EDGES[ei[k.leak]].from];
    const whvp = lc + ll > 0 ? (lc * P[sc] + ll * P[sl]) / (lc + ll) : P[sc], fhvp = P[this.ni[k.hv]], occ = this.occlusion(k.ostium);
    return { vein: v, whvp, fhvp, hvpg: whvp - fhvp, occlusion: occ, accessible: occ < HV_ACCESS.shut, narrowed: occ >= HV_ACCESS.narrow && occ < HV_ACCESS.shut };
  }
  /** The wedged pressure of vein v while a venovenous collateral of bore d (mm) drains the segment behind the balloon (WEDGE_LEAK): blood still crosses the segment's own
   *  sinusoids and venules (gs, this liver's) and leaves by the collateral (gc), so the pressure settles between the isolated wedge's and the next vein's. flow: mL/s.
   *  A reading, not a vessel of the graph: that flow is under 0.15 L/min and reached a hepatic vein anyway; solved as a real vessel it moved the portal pressure by 0.5 mmHg
   *  at most and the reading by 0.2, and a new vessel would refuse every saved patient (GRAPH_ID). */
  wedgeLeak(v, P = this.P, d = WEDGE_LEAK.d) {
    const w = this.hepaticVein(v, P), way = WEDGE_WAY[v], ei = this.ei, next = P[this.ni[way.to]], own = this.G[ei[way.own]];
    let all = 0;
    for (const id of way.all) all += this.G[ei[id]];
    const sin = all > 0 ? this.G[ei[way.sin]] * own / all : 0;
    const gs = sin + own > 0 ? WEDGE_LEAK.share * sin * own / (sin + own) : 0;
    const gc = Math.PI * (d * 1e-3) ** 4 / (128 * WEDGE_LEAK.mu * this.viscosity() * WEDGE_LEAK.L * 1e-3) * 1e6 * 133.322;   // (m^3/s per Pa to mL/s per mmHg)
    const whvp = gs + gc > 0 ? (gs * w.whvp + gc * next) / (gs + gc) : w.whvp;
    return { vein: v, whvp, fhvp: w.fhvp, hvpg: whvp - w.fhvp, flow: gc * (whvp - next), gs, gc };
  }
  /** The HVPG as a catheter would read it: WHVP and FHVP in the same hepatic vein. The vein is the catheter's (params.catheter.vein) when one is
   *  placed, otherwise the first a catheter can reach of the right, middle and left (the right is the usual one). valid is false, with a reason, when
   *  no reading can be taken: the chosen vein is shut at its ostium ('vein-occluded') or every hepatic vein is ('no-accessible-hepatic-vein', a
   *  Budd–Chiari with all three veins blocked, where the HVPG is not measurable and a number would mislead). The numbers are still given (the right
   *  vein's, or the catheter's vein's) so a reader that only plots keeps working; a reader that shows them must check valid. caveat: 'ostial-narrowing'
   *  when the vein read is narrowed at its ostium (its free pressure then sits above the cava's, so the gradient understates the liver's). */
  hvpgTrue(P = this.P) { return this._hvpgIn(P, this.params.catheter?.vein); }
  /** The HVPG and free hepatic vein pressure the LIVER has, read with no catheter placed: the pair of the first hepatic vein a catheter could reach (the right one,
   *  the one a transient-elastography probe sits over), whatever vein the catheter is in. The stiffness reads this (metrics.lsm), not hvpgTrue: with the lobes unequal
   *  (right sinusoids 6 times normal, left normal) the stiffness read 9.1 kPa with the catheter in the right vein and 6.9 in the left, at the same portal pressure, because
   *  the one number a probe takes from the skin followed a catheter's choice of vein (18 Dec 2026). With no catheter, or none in another vein, it is hvpgTrue exactly. */
  hvpgLiver(P = this.P) { return this._hvpgIn(P, null); }
  _hvpgIn(P, want) {
    let v = want && HV_WEDGE[want] ? want : null, valid = true, reason = null;
    if (!v) { v = HV_ORDER.find((x) => this.occlusion(HV_WEDGE[x].ostium) < HV_ACCESS.shut) ?? null; if (!v) { v = 'R'; valid = false; reason = 'no-accessible-hepatic-vein'; } }
    const r = this.hepaticVein(v, P);
    if (valid && !r.accessible) { valid = false; reason = 'vein-occluded'; }
    return { whvp: r.whvp, fhvp: r.fhvp, hvpg: r.hvpg, vein: v, valid, reason, caveat: valid && r.narrowed ? 'ostial-narrowing' : null };
  }

  /** The HVPG and free hepatic vein pressure this liver would read without its beta-blocker, for the stiffness (metrics.lsm).
   *  A beta-blocker lowers the gradient through the portal inflow and the sinusoidal tone, not the scarring, and liver
   *  stiffness does not follow the fall (AASLD 2024 p. 1189: no role for LSM in judging the HVPG response to NSBB). `hv` is
   *  the reading as it stands (hvpgLiver, the catheter's vein not asked); with no beta-blocker on it comes back unchanged. Otherwise a copy of this model,
   *  the beta-blockers off and everything else as it is, is settled and read. The copy is taken again only when the
   *  state it depends on changes (the params but the drugs, the day, the blood, the slow state), and at most every
   *  half second of model time while a change eases in; in between, the last difference is carried on the live reading,
   *  so the number moves smoothly while a slider is dragged. */
  hvNoBlocker(hv) {
    const dr = this.params.drugs, nb = !!(dr?.propranolol || dr?.carvedilol), sh = madeShuntIn(this._ease?.to ?? this.params);
    if (!nb) this._nb = null;
    if (!sh) this._ns = null;
    if (!nb && !sh) return hv;
    const off = (p) => ({ ...p, drugs: { ...p.drugs, propranolol: false, carvedilol: false } });
    let out = hv;
    if (nb) { const d = this._twinRead(hv, '_nb', '_nbTwin', off); out = { ...hv, hvpg: hv.hvpg + d.dHvpg, fhvp: hv.fhvp + d.dFhvp }; }
    // (A stent or surgical shunt lifts the free hepatic pressure with the cava (FHVP 6.1 to 8.1 at a TIPS of 8 mm, 10.4 at a stent into the right hepatic
    // vein), and the congestion term read that as a congested liver: the stiffness rose about 4 kPa and the card said "Congestion" (engine review H5, 3 Dec 2026). The liver's outflow
    // is read on the same liver without the shunt, the lower of the two: a shunt never adds congestion, and one that drains a congested liver (a DIPS past clotted hepatic veins, 24.6 to 19.3)
    // still relieves it. A heart, a web or a clotted hepatic vein congests it as before.)
    if (sh) { const d = this._twinRead(hv, '_ns', '_nsTwin', (p) => offShunts(off(p))); out = { ...out, fhvp: hv.fhvp + Math.min(0, d.dFhvp) }; }
    return out;
  }
  /** One settled twin of this model with `patch` applied to its params, read for the HVPG and FHVP it differs by from the live reading (see hvNoBlocker). */
  _twinRead(hv, slot, twinSlot, patch) {
    const to = this._ease?.to ?? this.params, s = this.slow;
    const key = JSON.stringify([{ ...patch(to), seed: 0 }, this.day,
      Math.round(this.bloodVolume() / 10), Math.round(s.splTone * 1e3), Math.round(s.ascites / 50),
      // (The belly's STANDING pressure, not this instant's: `iap` carries the breath and a strain, and the twin is settled quiet, with neither, so a swing changes nothing it reads.
      // Keyed on the swing the twin was re-settled 38 to 76 times in 4 s on a beta-blocker or stent patient, re-audit 10 Dec 2026.)
      Math.round(s.spleen * 10), this.bands > 0, this._iapStillDev != null ? Math.round(this._iapStillDev * 10) : null]);
    const nb = this[slot];
    // (What the twin is held for is a DIFFERENCE from the live reading `hv` of the moment it was settled, so it is only good while `hv` stands where it did: a patient taken from its quiet settle
    // to the bedside's beat moves the free hepatic pressure by over a mmHg with nothing in the key changing, and the stale difference read 1.1 mmHg off. `hv` holds still within a breath (it is the
    // shown means), so this costs nothing at rest and follows a reading that really moves.)
    const drifted = nb && (Math.abs(hv.hvpg - nb.h0) > TWIN_DRIFT || Math.abs(hv.fhvp - nb.f0) > TWIN_DRIFT);
    if (!nb || ((nb.key !== key || drifted) && (!this._ease || this.t - nb.t >= 0.5 || this.t < nb.t))) {
      const h = this[twinSlot] ??= new Engine({ params: this.params, constants: this.constantsPatch });
      h.restore(this.snapshot());
      h.setParams(patch(h.params));
      h.bleed = { ...h.bleed, active: false }; h.infusions = [];
      h.settle();
      const t = h.hvpgLiver();   // (the liver's own pair, whatever vein the catheter is in: the live reading `hv` it is differenced from is the same pair, metrics.js)
      this[slot] = { key, t: this.t, h0: hv.hvpg, f0: hv.fhvp, dHvpg: t.hvpg - hv.hvpg, dFhvp: t.fhvp - hv.fhvp };
    }
    return this[slot];
  }

  // ───────────────────────── snapshot ─────────────────────────
  /** `rest`: the state is a settled patient whose shown means have converged (a slide's), so the page's restore holds its readings still while the
   *  display windows refill (display-mean.js seed) instead of reading the first seconds' partial windows. */
  snapshot({ rest = false } = {}) {
    this.assertSound('snapshot');
    return structuredClone({
      graph: GRAPH_ID, params: this.paramsTarget(), V: Array.from(this.V), P: Array.from(this.P), Q: Array.from(this.Q), t: this.t, day: this.day, clockS: this.clockS, daysS: this.daysS,
      baro: this.baro, baroMap: this.baroMap, MAPf: this.MAPf, habr: this.habr, hr: this.hr, slow: this.slow, blood: this.blood,
      cyc: this.cyc || 0, COf: this.COf, qpm: this.qpm, qsm: this.qsm, qFast: this.qFast ?? null,   // (qpm: the buffer response's averaged portal inflow, portalInflowMean; qFast: its fasting one, the meal's reference) (EXT-ENG-1: the beat's phase and the cardiac-output filter belong to the moment too)
      lv: this.lv,   // (the lungs' and ventricle's share of the beat, lvStep)
      bleed: this.bleed, infusions: this.infusions, bands: this.bands, rng: this.rng.state(), iap: this.iap,
      valsalva: this.valsalva, evState: this.evState,
      // (The shown readings, the means over the last breath and beat: a restored moment reads as it did, not as this instant's swing.)
      extf: this.extf ? Array.from(this.extf) : null,
      extAsc: this._extAsc ?? null,   // (the ascites the outside pressures were worked out with, at the start of the last step: restore)
      Pf: this.Pf ? Array.from(this.Pf) : null, Qf: this.Qf ? Array.from(this.Qf) : null, iapf: this.iapf,
      // (and the slow means the vitals and the portal flow read, with the shown ones: a restore that started them over from this instant's beat put 1 to 4 s of swing on the MAP, the pressures and the portal flow)
      vitM: this.vitM ? [...this.vitM] : null, vitM1: this.vitM1 ? [...this.vitM1] : null, pvQm: this.pvQm, pvVm: this.pvVm,
      // (the part day the sub-day clock has run, the Doppler's pulsatility index as it stands, and how often the engine has changed its own params: a restored moment carries all three, engine review L7, 3 Dec 2026)
      dayFrac: this.dayFrac || 0, pi: this.pi, paramsSelfRev: this.paramsSelfRev || 0,
      gapQ: this.gapQ ? Array.from(this.gapQ) : null,   // (the mean flow the IVC-to-atrium gap rides, GAP_TAU)
      // (and the patient's references, the healthy state reset() settles to: the varices, the collaterals and the buffer read against them. Settled again
      // in a new engine from that engine's own last state they land a little elsewhere (the unstressed volumes 1e-3 mL apart), so a restored patient
      // read 1e-4 mmHg off the one saved, test/belly-lift-rest.mjs.)
      ref: { P: Array.from(this.refP), Q: Array.from(this.refQ), Vbase: Array.from(this.Vbase), Qpref: this.Qpref },
      ...(rest ? { rest: true } : {}),
    });
  }
  restore(s) {
    const c = structuredClone(s);
    this.regraph(c);
    this.params = deepMerge(defaultParams(), c.params);
    oneBetaBlocker(this.params, null);   // (a state saved before one beta-blocker at a time)
    if (c.params && !Object.hasOwn(c.params, 'albuminSet')) this.params.albuminSet = Math.abs(this.params.albumin - albuminOfDisease(this.params.cirrhosis) - (c.slow?.albGiven || 0)) > 1e-9;   // (a state saved before the albumin followed the disease)
    this.V.set(c.V); this.P.set(c.P); if (c.Q) this.Q.set(c.Q);
    const fin = (a, n) => Array.isArray(a) && a.length === n && a.every(Number.isFinite);
    if (fin(c.ref?.P, this.N) && fin(c.ref.Q, this.E) && fin(c.ref.Vbase, this.N) && c.ref.Qpref > 0) {   // (one from before they were kept, or not whole: this engine's own)
      this.refP = Float64Array.from(c.ref.P); this.refQ = Float64Array.from(c.ref.Q); this.Vbase = Float64Array.from(c.ref.Vbase); this.Qpref = c.ref.Qpref;
    }
    Object.assign(this, { t: c.t, day: c.day, baro: c.baro, baroMap: c.baroMap ?? c.baro, MAPf: c.MAPf, habr: c.habr, hr: c.hr, slow: c.slow, blood: c.blood,
      bleed: c.bleed, infusions: c.infusions, bands: c.bands, iap: c.iap, valsalva: c.valsalva || { until: -1, start: -1 }, evState: c.evState || {} });
    // (A state saved before the clot's fresh share was kept (CLOT_LYSIS) has a clot of unknown age: it is taken as established, which anticoagulation leaves.)
    if (this.slow && !this.slow.clotSeen) { this.slow.clotSeen = { ...this.params.thrombus }; this.slow.clotFresh = {}; }
    // EXT-ENG-1: the moment's own beat phase and cardiac-output filter. A snapshot made before they were kept has neither: the beat then starts
    // at phase 0 and the filter at the first step's output, not the later moment's values this engine happened to hold.
    // (The stay clock is the moment's own. A snapshot from before it was kept: its day counter's seconds on top of its bedside seconds.)
    this.daysS = Number.isFinite(c.daysS) ? c.daysS : Number.isFinite(c.clockS) ? c.clockS - c.t : c.day * 86400;
    this.cyc = Number.isFinite(c.cyc) ? c.cyc : 0; this.COf = Number.isFinite(c.COf) ? c.COf : undefined;
    this.lv = c.lv || null;
    this.evAvg = null; this.evStart = null;   // (the events' breath average, events.js, starts over from the restored state, which is not a patient settling in)
    this.vGrow = { VAR: 1, GV: 1 };   // (a restored state shows its varices as they were: varixRegrow)
    this.rng.setState(c.rng);
    // A snapshot from before the bleeding reflexes: the volume it holds is the patient's own.
    if (!(this.blood.ref > 0)) Object.assign(this.blood, { ref: this.bloodVolume(), inf0: this.blood.infused || 0, shift: 0 });
    if (this.blood.fillRef != null && this.blood.baroRef == null) this.blood.baroRef = this.baro;
    // (One from before the red cells' clocks (RED): its patient's own red cell mass, worked out as it was then.)
    if (this.blood.own == null) this.blood.own = this.ownRbc();
    this.slow.caudate ??= 1;   // (one from before the caudate lobe grew: its own size)
    this.slow.vRest ||= { VAR: null, GV: null };   // (one from before the varix's lag on its fall (VARIX.tauFall) starts it at the size the pressure gives)
    if (!this.slow.drugD) { this.slow.drugD = {}; this.drugCourse(Infinity); }   // (a snapshot from before the drugs' time course: its patient at rest, a fading drug faded)
    this.Pf = Float64Array.from(c.Pf?.length === this.N ? c.Pf : this.P);
    this.Qf = Float64Array.from(c.Qf?.length === this.E ? c.Qf : this.Q);
    this.gapQ = fin(c.gapQ, this.E) ? Float64Array.from(c.gapQ) : null;   // (one from before it was kept: from the shown flows on the next live step, GAP_TAU)
    // diameterShown reads the filtered external pressures. Legacy saves fall back to this state's recomputed ext.
    this.extf = fin(c.extf, this.N) ? Float64Array.from(c.extf) : null;
    this.iapf = Number.isFinite(c.iapf) && c.Pf?.length === this.N ? c.iapf : undefined;
    this._held = null;   // (the readings' dead band, holdShown, starts over with the shown means)
    this.pvQm = Number.isFinite(c.pvQm) ? c.pvQm : undefined; this.pvVm = Number.isFinite(c.pvVm) ? c.pvVm : undefined;
    this.vitM = Array.isArray(c.vitM) && Array.isArray(c.vitM1) ? [...c.vitM] : null; this.vitM1 = this.vitM ? [...c.vitM1] : undefined;
    this._arrive = !!c.rest;
    this.qpm = Array.isArray(c.qpm) ? [...c.qpm] : null; this.qsm = Array.isArray(c.qsm) ? [...c.qsm] : null;   // (one from before it was kept starts it at this moment's inflow)
    this.qFast = Number.isFinite(c.qFast) ? c.qFast : null;   // (one from before it was kept, with a meal on: the healthy reference)
    this.dayFrac = Number.isFinite(c.dayFrac) ? c.dayFrac : 0; this.paramsSelfRev = Number.isFinite(c.paramsSelfRev) ? c.paramsSelfRev : 0;
    if (c.pi && typeof c.pi === 'object') this.pi = { ...this.pi, ...c.pi };
    this._hiddenOn = false; this._carry = null; this._ease = null; this._open = null;   // (a hidden copy being relaxed, and what it moved, belonged to the state before)
    this._drug = this.drugEffects();
    // (The saved engine worked its outside pressures out before its last step moved the ascites: from today's ascites they sat 1e-6 mmHg off, and the
    // next step's reflexes read them before it works them out again. A blended or edited state, and a snapshot from before this was kept, has its own.)
    const asc = this.slow.ascites;
    if (Number.isFinite(c.extAsc) && Math.abs(c.extAsc - asc) < EXT_ASC_OWN) this.slow.ascites = c.extAsc;
    this.computeExt(this.t);
    this.slow.ascites = asc;
    // Old snapshots lack the paired volume. The saved refill reference is
    // approximate if plasma was already retained before that save.
    if (this.blood.fillRef != null && this.blood.fillVolume == null) this.blood.fillVolume = this.blood.ref;
    this.computeG(this.P);
    // (A snapshot from before the kidney was the only path: its retired state (the plasma expansion's target, the overflow's hold, the albumin
    // given's decaying level, the paracentesis' held blood) is dropped, and its books start here, from the moment saved: kidneyStart.)
    for (const k of ['volExtra', 'volExtraT', 'ascHold', 'ascExS', 'albGiven']) delete this.slow[k];
    if (this.blood) delete this.blood.held;
    kidneyEnsure(this);
    this.fault = '';   // (last: a restore that throws part way leaves the mark; step)
  }
}

// The one elimination plan every engine shares: the graph is the same for every patient (a vessel not there has no conductance), so its links are all that stepOnce's
// assembly can write: each edge's two ends, and the heart's pump from the right atrium to the aorta. (Kept off the instance: test/support/patient.mjs copies its fields.)
const SOLVE_PLAN = (() => {
  const at = new Map(NODES.map((n, i) => [n.id, i]));
  return eliminationPlan(NODES.length, [...EDGES.map((e) => [at.get(e.from), at.get(e.to)]), [at.get('RA'), at.get('AO')]]);
})();
export const solvePlan = () => SOLVE_PLAN;
function solve(A, b) { return solveOnPlan(SOLVE_PLAN, A, b); }
import { eliminationPlan, solveOnPlan } from '../core/linalg.js';
import { wallIndex } from './wall-read.js';

export { SPLANCHNIC_ARTERIES, PORTOSYSTEMIC_EDGES };
/** Whether any vessel carries a narrowing or a clot (params.stenosis, params.thrombus): with none, every lumenFactor is 1 and computeG asks none. */
function anyNarrowed(o) {
  for (const id in o) if (o[id]) return true;
  return false;
}
/** A drug's multipliers (DRUGS entry) with `f` of each one's step away from 1 left (drugShare): f 1 the whole drug, 0 none of it. */
function fadeDrug(d, f) {
  const o = { ...d };
  for (const k of ['hr', 'contr', 'spl', 'sys', 'sin', 'baroHr', 'baroSlow', 'baroContr']) if (Number.isFinite(d[k])) o[k] = 1 + (d[k] - 1) * f;
  return o;
}

/** Whether a made shunt is in: a stent, a surgical shunt or a stent-tool shunt into a systemic vein (each lifts the cava a little with the blood it brings back). */
function madeShuntIn(p) {
  if (p.tips?.on || p.dips?.on || p.portocaval || p.mesocaval || p.dsrs) return true;
  for (const id in p.customShunts) if (p.customShunts[id] > 0 && !PORTAL_CUSTOM.has(id)) return true;
  return false;
}
const PORTAL_CUSTOM = new Set(EDGES.filter((e) => e.shunt === 'custom' && e.portal).map((e) => e.id));
/** Params with every made shunt into a systemic vein taken out: the liver as it drains without them. */
function offShunts(p) {
  const cs = { ...p.customShunts };
  for (const id of Object.keys(cs)) if (!PORTAL_CUSTOM.has(id)) delete cs[id];
  return { ...p, tips: { ...p.tips, on: false }, dips: { ...p.dips, on: false }, portocaval: false, mesocaval: false, dsrs: false, customShunts: cs };
}

// Constant tables, frozen all the way down (core/physiology.js deepFreeze; test/frozen-constants.mjs).
for (const t of [
  KD, DIA, HV_WEDGE, HV_ORDER, HV_ACCESS, REFLEX, HA_TONE, BELLY_LIFT,
  VARIX, CAUDATE, RESERVOIR, SPLEEN_INFARCT, SPLEEN_BED, SPLEEN_TONE, SPLENIC_TIE, HYPERDYNAMIC, RELAX, RED, PREGNANCY,
  CLOT_LYSIS, THORAX, PERIT, BREATH_BELLY, BEAT_LIVER,
]) deepFreeze(t);
