import { deepFreeze } from '../core/physiology.js';
import { profileAt, gateInvSq, geomOf, geomFix, kindOf, endOf, endSiteOf } from './stent-geom.js';
import { JUNCTION_ROWS, cutGraph } from './junctions.js';
// One belly-to-chest pressure frame (kept in topology.js since 6 Dec 2026 so the app's boot entry gains no file; design: plans/pressure-frame/DESIGN.md, 6 Dec 2026; Mohammad, 12:29 UTC: "Just do it and in parallel"). Always on,
// with no off switch (Mohammad, 6 Dec 2026).
//  1. Absolute outside pressures (gauge): the belly is REST.abd + its rise, the chest REST.thor + its rise. Every tube law reads its transmural pressure
//     against the class's resting reference, so this step alone moves no number; it names the reference (engine.js outsideAbs).
//  2. One diaphragm: the hepatic and caudate veins' outlets ('dia') and the hiatus read one formula, diaExt (DIA.share of the belly's standing rise and
//     the rest of the calm chest's, engine.js), as the PPG's and HVPG's reference does (ivcAtHepaticVeins; test/chest-share.mjs).
//  3. The diaphragm: a vein or collateral that leaves the belly for the chest (engine.js crossE) is a Starling resistor against the belly's absolute
//     pressure at the hiatus, its collapse point REST.abd + pcrit above the hiatus's rise. The caval gap is no longer a resistance (CAVAL_GAP's lift stays on
//     the belly's targets, the suprahepatic cava rests at its own 3.5, and the step at the diaphragm is the waterfall's, so FHVP − RA emerges as
//     max(Pab − RA, resistive)). The cava and the hepatic veins' ostia pass through the caval foramen, whose tendon holds them open (engine.js tetherE);
//     the caudate veins open into the cava's wall below it and keep their own collapse law against the same collapse point. A collateral that crosses
//     remodels on its excess against the hiatus's pressure (engine.js collateralDrive, routeExcessCrossing).
//  4. The gut's and liver's arterioles read what the belly lifts the bed they drain into by (engine.js bellyLift: BELLY_LIFT through the frame's ostial
//     reference, ivcAtHepaticVeins), as Sagarad 1998's inflow holds. (A gain on the belly's whole rise over-opened them wherever the bed is lifted by less
//     than the belly: a loop of inflow, portal pressure and ascites; the Budd-Chiari patient carried 9.7 L against 7.7. Removed in the joint fit.)
export const FRAME = {
  /** resting outside pressures, mmHg absolute (supine): belly 5 (WSACS normal 5 to 7), pleural −4 (end-expiratory mean, model choice) */
  REST: { abd: 5, liv: 5, dia: 5, gas: 5, thor: -4, eso: -4, none: 0 },
  /** the collapse point of a diaphragm crossing above the belly's pressure (mmHg): −2.5, the caval foramen's tendon holding the cava open below the
   *  belly's pressure. At 0 the resting cava sat on its collapse point (IVCS 5.02 against 5), so a web below the ostia (less return up the cava) held the
   *  free hepatic pressure at the belly's while the wedge fell with the flow: HVPG 1.7 against 2.4 (test/sampling-sites.mjs). Kravetz 1997: the lower
   *  IVC sits about 2.5 below a tense belly (15.5 at 18). Joint fit, re-base variant B, 6 Dec 2026, with DIA.share 0.6 and THORAX.share 0.2. */
  pcrit: -2.5,
};
deepFreeze(FRAME);

//
// Units: pressure mmHg, flow mL/s, resistance PRU (mmHg·s/mL), compliance mL/mmHg.
// Each node lists its *baseline target* pressure; each calibrated edge lists its
// baseline target flow. Resistances are derived as R = ΔP/Q at load time
// ("calibration by construction"), so the healthy state lands on the §7.8 targets.
//
// `ext` = which external pressure surrounds the node:
//   abd  – intra-abdominal (IAP deviation from baseline)
//   thor – pleural (respiration, Valsalva)
//   eso  – thoracic + esophageal lumen (balloon)
//   gas  – abdominal + gastric lumen (balloon)
//   none – not affected

/** A node of the network: id, label, resting pressure (mmHg), compliance, what presses on it from outside ('none', 'abd', 'liv', 'dia', 'thor', 'gas', 'eso', 'hep' ...) and its kind. */
/** @typedef {{ id: string, label: string, P: number, C: number, ext: string, kind: string, junction?: string }} NetNode */
/** @type {NetNode[]} */
// The IVC-to-atrium gap (Mohammad, 5 Dec 2026, card "Match the FHVP-RA gap (pooled)"). The free hepatic vein pressure is the IVC's at the hepatic veins (within 1 to
// 2 mmHg: Groszmann 2004, Baveno VII 1.8), and every cohort read it well above the right atrium: FHVP − RA 2.0 (Bosch 1984), 2.7 (Bañares 2002), 3.3 and 3.9
// (Villanueva 2016), 3.9 (Bañares 1999), against the model's 1.1 in every stage. Their absolute FHVP spreads 5.7 to 9.6 with each cohort's filling pressures, so
// the gap is what binds, not the level. Every node that drains through the IVC rests CAVAL_GAP higher than its listed pressure; the nodes above the cava (the
// arteries, the atrium, the upper body's veins, the azygos) do not move, so the gap sits on the IVC-to-atrium segment (IVCS_RA) as a resistance (calibration by
// construction, R = ΔP / Q). Being a resistance it shrinks when the output falls, as the cohorts saw on propranolol (Bosch: RA +1.8, FHVP +1.3). 1.5 gives
// FHVP − RA 2.6 to 2.7 in every stage (test/caval-gap.mjs); 2.0 (3.1) put the healthy portal vein on its 10 mmHg line. What was fitted to the old resting
// pressures follows it: the lymph's healthy offset (lymph.js) and the varix's tear point (engine.js VARIX.Tcrit).
export const CAVAL_GAP = 1.5;
// (topology.js FRAME step 3: the suprahepatic cava is in the chest and rests at its own pressure; the step down to it is the diaphragm's waterfall, topology.js FRAME.)
/** The lobes' arterial plexus (nodes PBP_R, PBP_L): resting pressure (mmHg, in the listed frame, between the hepatic artery's 88 and the sinusoids' 7)
 *  and compliance (mL/mmHg, right and left lobe in the lobes' arterial shares, 4.0 : 2.7). Phenomenological, not measured: the peribiliary plexus itself
 *  holds far less blood than 1.67 mL/mmHg (the hepatic arterial tree here is 0.03, the aorta 1.8); the node stands for all the distensibility between the
 *  lobar arterioles and the sinusoids, and is set so the hepatic artery's beat is damped (time constant about 2.7 s) before the arterial blood joins the
 *  portal blood (test/portal-beat-cirrhosis.mjs). The resting pressure splits the arterioles' resistance, 84 % before the plexus and 16 % after it
 *  (66.5 : 79.5 of 79.5 mmHg); both pieces carry the buffer response's tone, so the arterial inflow is the same as without the plexus.
 *  ap: the diffuse arterioportal shunt of cirrhosis (AP_R, AP_L) leaves the plexus, and its whole conductance (engine.js apConductance) is split in two
 *  pieces in series: its outlet from the plexus to the portal branch, ap times it, and its feeding arterioles, ap / (ap - 1) times it, beside the lobar
 *  arteriole into the plexus (in series the two are the whole). ap follows where the pressure falls along it (decompensated cirrhosis at 0.85: 42.4 mmHg
 *  from the hepatic artery to the plexus, 8.0 from the plexus to the portal branches, so ap = 50.4 / 8.0), so the shunt and the hepatic artery carry the
 *  flow they were calibrated to. A true arterioportal fistula (params.apShunt) stays artery to vein (AF_R, AF_L), so it still pulses the portal vein. */
export const ARTERIAL_PLEXUS = deepFreeze({ P: 20, C: { R: 1, L: 0.67 }, ap: 6.3 });
const CAVAL_ABOVE = new Set(['AO', 'HA', 'RA', 'SVC', 'AZY', 'UPPV']);
const BASE_NODES = [
  // id, label, P, C, ext, kind
  ['AO', 'Aorta', 93, 1.8, 'none', 'artery'],   // (arterial compliance, physiology.js ARTERY)
  // (The hepatic arterial tree's compliance, all of it past the Doppler's gate on the common hepatic artery: each systolic upstroke fills it
  // through the gate, so it alone sets the artery's resistive index and how sharp its systolic peak is. 0.05 was set before the heart beat
  // and read RI 0.70 to 0.80 with a 140 cm/s spike once it did; 0.03 reads RI about 0.62 healthy to 0.70 in CSPH, inside the native
  // artery's reported range (RI 0.76 ± 0.07, PSV 68 ± 33 cm/s in healthy volunteers, Iran J Radiol; RI varies by 0.08 between sonographers,
  // Paulson et al., Radiology 1996). No direct measurement of it exists: it is calibrated to the waveform. Mohammad, 13 Nov 2026.)
  ['HA', 'Hepatic artery', 88, 0.03, 'none', 'artery'],

  ['INT', 'Intestinal capillary bed', 12, 8, 'abd', 'bed'],
  ['COL', 'Colon / rectal bed', 12, 2, 'abd', 'bed'],
  ['SPL', 'Spleen (red pulp)', 12, 4, 'abd', 'bed'],
  ['STO', 'Gastric bed', 12, 1.5, 'abd', 'bed'],

  ['SMV', 'Superior mesenteric vein', 9.0, 4, 'abd', 'portal'],
  ['IMV', 'Inferior mesenteric vein', 9.3, 1, 'abd', 'portal'],
  ['SV', 'Splenic vein', 8.8, 1.5, 'abd', 'portal'],
  // Midway along the splenic vein, between the spleen and the IMV's junction: where a splenorenal shunt leaves it.
  ['SVD', 'Splenic vein (midway)', 8.9, 0.5, 'abd', 'portal'],
  ['LGV', 'Left gastric (coronary) vein', 8.6, 0.5, 'abd', 'portal'],
  ['CONF', 'Portal vein (main)', 7.8, 3, 'abd', 'portal'],
  ['PVH', 'Portal vein (hilum)', 7.5, 1.5, 'abd', 'portal'],
  ['RPV', 'Right portal vein', 7.3, 1, 'abd', 'portal'],
  ['LPV', 'Left portal vein', 7.3, 0.8, 'abd', 'portal'],
  ['VAR', 'Esophageal varices', 6.5, 0.08, 'eso', 'varix'],
  ['GV', 'Gastric fundal varices', 8.2, 0.08, 'gas', 'varix'],

  // (The lobes' arterial plexus: the hepatic arterial blood reaches the sinusoids through the terminal arterioles and the peribiliary plexus, a
  // capillary bed round the bile ducts that drains into the sinusoids and the portal venules (its 'internal roots of the portal vein'), and in
  // cirrhosis the arterioportal communications open mostly through it and the sinusoids (trans-plexal and trans-sinusoidal routes, Bookstein 1982),
  // not artery to vein. Its distensibility damps the beat of the arterial inflow before it joins the portal blood. Without it the arterioles fed the
  // sinusoid inlet and the arterioportal shunts the portal branches straight from the hepatic artery's pulse, and the stiffer the liver the more of
  // that pulse ran back up the portal vein: the portal vein's beat pulsatility rose with cirrhosis (breath held, decompensated: 0.08 at 0.5, 0.22 at
  // 0.92, 0.30 at 0.98), the cirrhotic vein out-beat the healthy one (0.05), and the deck's Before-TIPS patient read Phasic (app test
  // doppler-portal-phasic, 7 Dec 2026). ARTERIAL_PLEXUS: its resting pressure and compliance, model choices (no measurement of either exists),
  // set so the arterial beat no longer reaches the portal vein; not stiffened with the liver (liverStiff), as the fibrosis is the sinusoids'.)
  ['PBP_R', 'Arterial plexus (right lobe)', ARTERIAL_PLEXUS.P, ARTERIAL_PLEXUS.C.R, 'liv', 'plexus'],
  ['PBP_L', 'Arterial plexus (left lobe)', ARTERIAL_PLEXUS.P, ARTERIAL_PLEXUS.C.L, 'liv', 'plexus'],
  ['SIN_R', 'Sinusoids (inlet)', 7.0, 6, 'liv', 'liver'],
  ['SIN_L', 'Sinusoids (inlet)', 7.0, 4, 'liv', 'liver'],
  ['CV_R', 'Central veins', 4.8, 2, 'liv', 'liver'],
  ['CV_L', 'Central veins', 4.8, 1.5, 'liv', 'liver'],
  ['W_R', 'Wedge compartment (RHV)', 4.9, 0.3, 'liv', 'wedge'],
  ['W_M', 'Wedge compartment (MHV)', 4.9, 0.3, 'liv', 'wedge'],
  ['W_L', 'Wedge compartment (LHV)', 4.9, 0.3, 'liv', 'wedge'],
  ['RHV', 'Right hepatic vein', 4.1, 1, 'dia', 'hepvein'],
  ['MHV', 'Middle hepatic vein', 4.1, 0.8, 'dia', 'hepvein'],
  ['LHV', 'Left hepatic vein', 4.1, 0.8, 'dia', 'hepvein'],

  ['IVCI', 'IVC', 4.5, 10, 'abd', 'vein'],
  ['IVCS', 'IVC (suprahepatic)', 3.5, 3, 'thor', 'vein'],
  ['RA', 'Right atrium', 3.0, 5, 'thor', 'heart'],
  ['SVC', 'Superior vena cava', 4.0, 4, 'thor', 'vein'],
  ['AZY', 'Azygos vein', 5.0, 1, 'thor', 'vein'],
  ['UPPV', 'Upper-body veins', 8.0, 35, 'none', 'vein'],
  ['LOWV', 'Lower-body veins', 9.0, 40, 'none', 'vein'],
  ['ILI', 'Iliac veins', 6.0, 6, 'abd', 'vein'],
  ['EPI', 'Epigastric / umbilical veins', 6.6, 1, 'none', 'vein'],
  ['KID_L', 'Left kidney', 14, 1, 'abd', 'bed'],
  ['KID_R', 'Right kidney', 14, 1, 'abd', 'bed'],
  ['LRV', 'Left renal vein', 6.0, 1, 'abd', 'vein'],
  ['RRV', 'Right renal vein', 6.0, 1, 'abd', 'vein'],
].map((/** @type {[string, string, number, number, string, string]} */ [id, label, P, C, ext, kind]) => ({ id, label, P, C, ext, kind }));
const LIFTED_NODES = BASE_NODES.map((n) => ({ ...n, P: n.P + (CAVAL_ABOVE.has(n.id) ? 0 : CAVAL_GAP) }));

// Edge kinds:
//   arteriole – fixed-geometry resistance with vasomotor tone (group)
//   artery    – large artery
//   vein      – collapsible tube-law vessel
//   liver     – intrahepatic resistance segment (pre / sin / post, with lobe)
//   collateral– recruitable portosystemic collateral (slow diameter state)
//   wedge     – wedge-compartment conductances (fixed G)
//   shunt     – intervention (off unless enabled)
//   diode     – valved vein
//
// d = nominal diameter (mm) for velocity & drawing; Q = target baseline flow (mL/s).
/** @typedef {{ id: string, from: string, to: string, kind: string, label?: string, Q?: number, tone?: string, d?: number, vd?: number, lobar?: string, R?: number, lobe?: string,
 *   zone?: string, G?: number, role?: string, w?: string, route?: [string, string], dMax?: number, Ropen?: number, dMinRatio?: number, code?: string, open?: number,
 *   variant?: boolean, spontaneous?: boolean, systemic?: boolean, shunt?: string, len?: number, portal?: boolean,
 *   bedP?: number, part?: string, share?: number, clot?: boolean, junction?: string, venules?: string, plexus?: boolean }} NetEdge (plexus: the arterial plexus's outflow to the sinusoids, ARTERIAL_PLEXUS; venules: a vein whose blood first crosses a lobe's central venules, the id of that lobe's venule edge, computeG; bedP: a vein that lumps its organ's venous bed into the drawn vein, the pressure where it leaves the organ; part, share, clot: a piece of a cut vein, its host's id, its share of the host's length and whether the host's clot or narrowing sits on it) */
/** @type {NetEdge[]} */
const BASE_EDGES = [
  // Arterial supply
  { id: 'A_SMA', from: 'AO', to: 'INT', Q: 10.0, kind: 'arteriole', tone: 'splanchnic', d: 7, label: 'Superior mesenteric artery' },
  { id: 'A_IMA', from: 'AO', to: 'COL', Q: 1.7, kind: 'arteriole', tone: 'splanchnic', d: 3.5, label: 'Inferior mesenteric artery' },
  { id: 'A_SPL', from: 'AO', to: 'SPL', Q: 5.0, kind: 'arteriole', tone: 'splanchnic', d: 5, label: 'Splenic artery' },
  { id: 'A_LGA', from: 'AO', to: 'STO', Q: 1.6, kind: 'arteriole', tone: 'splanchnic', d: 3, label: 'Left gastric artery' },
  { id: 'A_HEP', from: 'AO', to: 'HA', Q: 6.7, kind: 'artery', d: 5, label: 'Common hepatic artery' },
  // (A_HR and A_HL are the lobes' arterioles up to the arterial plexus, where most of the arterial resistance and the buffer response's tone sit, and also the lobar arteries
  // the Doppler samples (lobar: the lobe's arterioportal fistula, AF_R / AF_L). Sampled, each is the conduit before its lobe's tree: its arterioles' flow (which
  // carries the diffuse arterioportal shunt too, as it leaves the plexus), its lobe's fistula (intrahepatic, past the lobar artery) and its share of the tree's filling
  // (engine.js velocity), at the lobar artery's width vd, from Murray's law (d³ shared as the flow: 5 mm × 0.6^⅓ = 4.2, × 0.4^⅓ = 3.7 mm).
  // Read through the arterioles' own drawn width they ran at 120 cm/s with an RI of 0.32, 13 Nov 2026.)
  { id: 'A_HR', from: 'HA', to: 'PBP_R', Q: 4.0, kind: 'arteriole', tone: 'habr', d: 3, vd: 4.2, lobar: 'AF_R', label: 'Right hepatic artery' },
  { id: 'A_HL', from: 'HA', to: 'PBP_L', Q: 2.7, kind: 'arteriole', tone: 'habr', d: 2.5, vd: 3.7, lobar: 'AF_L', label: 'Left hepatic artery' },
  // (The plexus's outflow to the sinusoids: the last of the arterioles' resistance, with their tone (habr), so the two pieces share the buffer response
  // and a drug's tone as the one arteriole did. plexus: the belly's lift (engine.js BELLY_LIFT) is made up once, on the lobar arteriole: the plexus's
  // pressure rises with the sinusoids it drains into, so the lift takes its drive from the arteriole above it, not from this piece.)
  { id: 'PBP_RS', from: 'PBP_R', to: 'SIN_R', Q: 4.0, kind: 'arteriole', tone: 'habr', plexus: true, d: 1, label: 'Arterial plexus → sinusoids' },
  { id: 'PBP_LS', from: 'PBP_L', to: 'SIN_L', Q: 2.7, kind: 'arteriole', tone: 'habr', plexus: true, d: 1, label: 'Arterial plexus → sinusoids' },
  { id: 'A_REN_L', from: 'AO', to: 'KID_L', Q: 8.3, kind: 'arteriole', tone: 'systemic', renal: true, d: 5, label: 'Left renal artery' },
  { id: 'A_REN_R', from: 'AO', to: 'KID_R', Q: 8.3, kind: 'arteriole', tone: 'systemic', renal: true, d: 5, label: 'Right renal artery' },
  { id: 'A_LOW', from: 'AO', to: 'LOWV', Q: 17.0, kind: 'arteriole', tone: 'systemic', d: 9, label: 'Lower-body arteries' },
  { id: 'A_UP', from: 'AO', to: 'UPPV', Q: 22.4, kind: 'arteriole', tone: 'systemic', d: 10, label: 'Upper-body arteries' },
  { id: 'A_AZY', from: 'AO', to: 'AZY', Q: 1.5, kind: 'arteriole', tone: 'systemic', d: 2, label: 'Intercostal arteries' },
  { id: 'A_EPI', from: 'AO', to: 'EPI', Q: 0.8, kind: 'arteriole', tone: 'systemic', d: 2, label: 'Abdominal-wall arteries' },

  // Splanchnic venous drainage
  { id: 'V_INT', from: 'INT', to: 'SMV', Q: 10.0, kind: 'vein', d: 6, vd: 9.5, bedP: 9.3, label: 'Jejunal & ileal veins' },
  { id: 'V_COL', from: 'COL', to: 'IMV', Q: 1.7, kind: 'vein', d: 4, label: 'Colic veins' },
  { id: 'V_IMV', from: 'IMV', to: 'SV', Q: 1.7, kind: 'vein', d: 5, label: 'Inferior mesenteric vein' },
  { id: 'V_SPL', from: 'SPL', to: 'SVD', Q: 5.0, kind: 'vein', d: 8, bedP: 9.1, label: 'Splenic vein (distal)' },
  { id: 'SV_MID', from: 'SVD', to: 'SV', Q: 5.0, kind: 'vein', d: 8, label: 'Splenic vein (mid)' },
  { id: 'V_STO', from: 'STO', to: 'LGV', Q: 1.6, kind: 'vein', d: 3, label: 'Gastric veins' },
  // The stomach's other drainage, the short gastric veins into the splenic vein: shut (engine.js) until a Warren shunt ties off the coronary vein and
  // the stomach drains through the spleen to the renal vein instead. Modeled, not drawn (anatomy.js HIDDEN_EDGES).
  { id: 'V_STO_SG', from: 'STO', to: 'SVD', R: 2, kind: 'vein', d: 3, label: 'Short gastric veins' },
  { id: 'SMV_CONF', from: 'SMV', to: 'CONF', Q: 10.0, kind: 'vein', d: 10, label: 'Superior mesenteric vein' },
  { id: 'SV_CONF', from: 'SV', to: 'CONF', Q: 6.7, kind: 'vein', d: 8, label: 'Splenic vein (proximal)' },
  { id: 'LGV_CONF', from: 'LGV', to: 'CONF', Q: 1.6, kind: 'vein', d: 4, label: 'Left gastric (coronary) vein' },
  { id: 'PV_TRUNK', from: 'CONF', to: 'PVH', Q: 18.3, kind: 'vein', d: 12, label: 'Portal vein' },
  { id: 'PVH_R', from: 'PVH', to: 'RPV', Q: 11.0, kind: 'vein', d: 9, label: 'Right portal vein' },
  { id: 'PVH_L', from: 'PVH', to: 'LPV', Q: 7.3, kind: 'vein', d: 8, label: 'Left portal vein' },

  // Liver microcirculation
  { id: 'PRE_R', from: 'RPV', to: 'SIN_R', Q: 11.0, kind: 'liver', lobe: 'R', zone: 'pre', d: 6, label: 'Portal venules (right)' },
  { id: 'PRE_L', from: 'LPV', to: 'SIN_L', Q: 7.3, kind: 'liver', lobe: 'L', zone: 'pre', d: 6, label: 'Portal venules (left)' },
  { id: 'SIN_RR', from: 'SIN_R', to: 'CV_R', Q: 15.0, kind: 'liver', lobe: 'R', zone: 'sin', d: 6, label: 'Sinusoids' },
  { id: 'SIN_LL', from: 'SIN_L', to: 'CV_L', Q: 10.0, kind: 'liver', lobe: 'L', zone: 'sin', d: 6, label: 'Sinusoids' },
  { id: 'SIN_RL', from: 'SIN_R', to: 'SIN_L', R: 0.5, kind: 'liver', lobe: 'X', zone: 'inter', d: 3, label: 'Inter-lobar sinusoids' },
  { id: 'POST_R_RHV', from: 'CV_R', to: 'RHV', Q: 9.0, kind: 'liver', lobe: 'R', zone: 'post', d: 6, label: 'Central veins → RHV' },
  { id: 'POST_R_MHV', from: 'CV_R', to: 'MHV', Q: 5.2, kind: 'liver', lobe: 'R', zone: 'post', d: 5, label: 'Central veins → MHV' },
  { id: 'POST_L_LHV', from: 'CV_L', to: 'LHV', Q: 7.0, kind: 'liver', lobe: 'L', zone: 'post', d: 5, label: 'Central veins → LHV' },
  { id: 'POST_L_MHV', from: 'CV_L', to: 'MHV', Q: 3.0, kind: 'liver', lobe: 'L', zone: 'post', d: 4, label: 'Central veins → MHV' },
  // (The caudate lobe's blood crosses its own central venules before its veins: `venules` names the lobe's venule edge whose post-sinusoidal (zone
  // 'post') disease and share of the drop they carry, computeG. The caudate is spared in Budd-Chiari because its veins open straight into the cava, not
  // because its venules are.)
  { id: 'CAUD', from: 'CV_R', to: 'IVCS', Q: 0.8, kind: 'vein', d: 3, venules: 'POST_R_RHV', label: 'Caudate lobe veins' },

  // Wedge compartments (§7.2): stagnant column to sinusoid inlet, leak to central veins, outflow to HV
  { id: 'WC_R', from: 'SIN_R', to: 'W_R', G: 0.02, kind: 'wedge', role: 'col', w: 'R' },
  { id: 'WL_R', from: 'CV_R', to: 'W_R', G: 0.005, kind: 'wedge', role: 'leak', w: 'R' },
  { id: 'WO_R', from: 'W_R', to: 'RHV', G: 0.05, kind: 'wedge', role: 'out', w: 'R' },
  { id: 'WC_M', from: 'SIN_R', to: 'W_M', G: 0.02, kind: 'wedge', role: 'col', w: 'M' },
  { id: 'WL_M', from: 'CV_R', to: 'W_M', G: 0.005, kind: 'wedge', role: 'leak', w: 'M' },
  { id: 'WO_M', from: 'W_M', to: 'MHV', G: 0.05, kind: 'wedge', role: 'out', w: 'M' },
  { id: 'WC_L', from: 'SIN_L', to: 'W_L', G: 0.02, kind: 'wedge', role: 'col', w: 'L' },
  { id: 'WL_L', from: 'CV_L', to: 'W_L', G: 0.005, kind: 'wedge', role: 'leak', w: 'L' },
  { id: 'WO_L', from: 'W_L', to: 'LHV', G: 0.05, kind: 'wedge', role: 'out', w: 'L' },

  // Hepatic veins & caval system
  { id: 'RHV_IVC', from: 'RHV', to: 'IVCS', Q: 9.0, kind: 'vein', d: 9, label: 'Right hepatic vein' },
  { id: 'MHV_IVC', from: 'MHV', to: 'IVCS', Q: 8.2, kind: 'vein', d: 8, label: 'Middle hepatic vein' },
  { id: 'LHV_IVC', from: 'LHV', to: 'IVCS', Q: 7.0, kind: 'vein', d: 8, label: 'Left hepatic vein' },
  { id: 'IVC_IS', from: 'IVCI', to: 'IVCS', Q: 34.3, kind: 'vein', d: 20, label: 'IVC' },
  { id: 'IVCS_RA', from: 'IVCS', to: 'RA', Q: 59.3, kind: 'vein', d: 22, label: 'IVC' },
  { id: 'V_KID_L', from: 'KID_L', to: 'LRV', Q: 8.3, kind: 'vein', d: 6, bedP: 6.3, label: 'Left intrarenal veins' },
  { id: 'V_KID_R', from: 'KID_R', to: 'RRV', Q: 8.3, kind: 'vein', d: 6, label: 'Right intrarenal veins' },
  { id: 'LRV_IVC', from: 'LRV', to: 'IVCI', Q: 8.3, kind: 'vein', d: 8, label: 'Left renal vein' },
  { id: 'RRV_IVC', from: 'RRV', to: 'IVCI', Q: 8.3, kind: 'vein', d: 8, label: 'Right renal vein' },
  { id: 'V_LOW', from: 'LOWV', to: 'ILI', Q: 17.0, kind: 'diode', d: 12, label: 'Lower-limb veins (valved)' },
  { id: 'ILI_IVC', from: 'ILI', to: 'IVCI', Q: 17.7, kind: 'vein', d: 16, label: 'IVC' },
  { id: 'EPI_ILI', from: 'EPI', to: 'ILI', Q: 0.7, kind: 'vein', d: 2.5, label: 'Inferior epigastric veins' },
  { id: 'EPI_SVC', from: 'EPI', to: 'SVC', Q: 0.1, kind: 'vein', d: 2, label: 'Superior epigastric / internal thoracic veins' },
  { id: 'V_UP', from: 'UPPV', to: 'SVC', Q: 22.4, kind: 'vein', d: 14, label: 'Brachiocephalic veins' },
  { id: 'AZY_SVC', from: 'AZY', to: 'SVC', Q: 1.5, kind: 'vein', d: 6, label: 'Azygos arch' },
  { id: 'SVC_RA', from: 'SVC', to: 'RA', Q: 24.0, kind: 'vein', d: 18, label: 'Superior vena cava' },

  // Portosystemic collaterals (§6.3). dMax/Ropen: fully recruited geometry.
  // route = [upstream, downstream] nodes whose gradient (above healthy) drives remodeling.
  { id: 'C1a', from: 'LGV', to: 'VAR', kind: 'collateral', route: ['LGV', 'AZY'], dMax: 6, Ropen: 0.0133, dMinRatio: 0.12, label: 'Coronary vein → esophageal varices', code: 'C1' },
  { id: 'C1b', from: 'VAR', to: 'AZY', kind: 'collateral', route: ['LGV', 'AZY'], dMax: 6, Ropen: 0.0265, dMinRatio: 0.12, label: 'Esophageal varices → azygos', code: 'C1' },
  { id: 'C2', from: 'SVD', to: 'GV', kind: 'collateral', route: ['SV', 'IVCI'], dMax: 6, Ropen: 0.3, label: 'Short / posterior gastric veins', code: 'C2' },
  // Fundal varices (gastric fundus) drain through the gastrorenal shunt (C5), never through the coronary vein.
  { id: 'C3', from: 'LPV', to: 'EPI', kind: 'collateral', route: ['LPV', 'ILI'], dMax: 8, Ropen: 0.6, label: 'Paraumbilical vein', code: 'C3' },
  { id: 'C4', from: 'IMV', to: 'ILI', kind: 'collateral', route: ['IMV', 'ILI'], dMax: 5, Ropen: 1.0, label: 'Superior ↔ middle/inferior rectal veins', code: 'C4' },
  { id: 'C5', from: 'GV', to: 'LRV', kind: 'collateral', route: ['SV', 'IVCI'], dMax: 7, Ropen: 1.0, open: 6, label: 'Gastrorenal shunt', code: 'C5', variant: true },
  { id: 'C6', from: 'SVD', to: 'LRV', kind: 'collateral', route: ['SV', 'IVCI'], dMax: 12, Ropen: 0.1, label: 'Spontaneous splenorenal shunt', code: 'C6', spontaneous: true },
  { id: 'C7', from: 'SMV', to: 'IVCI', kind: 'collateral', route: ['SMV', 'IVCI'], dMax: 4, Ropen: 1.5, label: 'Retroperitoneal (Retzius) veins', code: 'C7' },
  // (C9 opens at an excess of 2 mmHg, not COLLATERAL.open's 7.5: it crosses the diaphragm, so its excess is read against the hiatus's absolute pressure
  // (engine.js routeExcessCrossing), which takes up the belly's squeeze the old reading counted as drive (about 2.3 mmHg in Budd-Chiari), and in the
  // one belly-to-chest frame the caval gap is the waterfall's step, not a resistance, so the cava below a block reads about 3 to 4 mmHg lower for the
  // same block (Budd-Chiari at 240 days, severe caudate: 14.6 against 17.7). 7.5 less both is about 2. Re-based with the frame, 6 Dec 2026:
  // Budd-Chiari with the hepatic veins alone blocked reads -0.9 to -0.4, treated or not, the 90 % caudate 4.1, the IVC web 10.7.)
  { id: 'C9', from: 'IVCI', to: 'AZY', kind: 'collateral', route: ['IVCI', 'SVC'], dMax: 10, Ropen: 0.2, open: 2, label: 'Ascending lumbar → azygos (caval collateral)', code: 'C9', systemic: true },
  { id: 'C8', from: 'CONF', to: 'PVH', kind: 'collateral', route: ['CONF', 'PVH'], dMax: 6, Ropen: 0.15, label: 'Periportal collaterals (cavernoma)', code: 'C8' },

  // Arterioportal shunting (scales with cirrhosis): from the lobe's arterial plexus (the trans-plexal route, ARTERIAL_PLEXUS), past the lobar artery.
  { id: 'AP_R', from: 'PBP_R', to: 'RPV', kind: 'shunt', shunt: 'ap', label: 'Arterioportal shunt (right)' },
  { id: 'AP_L', from: 'PBP_L', to: 'LPV', kind: 'shunt', shunt: 'ap', label: 'Arterioportal shunt (left)' },
  // (The extra arterioportal shunting, params.apShunt: a fistula, artery to portal branch with no bed between, so its beat reaches the portal vein whole.)
  { id: 'AF_R', from: 'HA', to: 'RPV', kind: 'shunt', shunt: 'apf', label: 'Arterioportal fistula (right)' },
  { id: 'AF_L', from: 'HA', to: 'LPV', kind: 'shunt', shunt: 'apf', label: 'Arterioportal fistula (left)' },

  // Interventions (off unless enabled)
  // (The TIPS leaves the right portal vein at RPV_T and drains into the right hepatic vein at RHV_T, at its junction with the cava (JUNCTION_ROWS, 0.95 of the vein since 8 Dec 2026): the stretch of
  // hepatic vein from there to the cava is a real piece the TIPS's blood runs through together with the vein's own, so a clot at the hepatic vein's ostium
  // (the piece past RHV_T) cannot be drained round by the TIPS (Budd–Chiari, 17 Nov 2026), and the stent's tract term (stent-geom.js) holds the stent only.)
  { id: 'TIPS', from: 'RPV', to: 'RHV', kind: 'shunt', shunt: 'tips', len: 8, label: 'TIPS' },
  // DIPS: a direct intrahepatic portosystemic shunt, from the proximal right portal vein (at the portal
  // bifurcation, PVH, so it sits upstream of the PVH → RPV segment) → the intrahepatic IVC, through the
  // caudate lobe. It leaves the hepatic veins out altogether, so it is the option when they are blocked
  // (Budd–Chiari) and the cava below them is open. The IVC node is the one below the hepatic veins.
  { id: 'DIPS', from: 'PVH', to: 'IVCI', kind: 'shunt', shunt: 'dips', label: 'DIPS' },
  { id: 'S_PC', from: 'CONF', to: 'IVCI', kind: 'shunt', shunt: 'portocaval', d: 14, label: 'Portocaval shunt' },
  { id: 'S_DSR', from: 'SVD', to: 'LRV', kind: 'shunt', shunt: 'dsrs', d: 9, label: 'Distal splenorenal shunt (DSRS)' },
  { id: 'S_MC', from: 'SMV', to: 'IVCI', kind: 'shunt', shunt: 'mesocaval', d: 10, label: 'Mesocaval shunt' },
  // The Meso-Rex bypass: a vein graft from the superior mesenteric vein, upstream of the clotted portal trunk, to the left portal
  // vein at the Rex recess (its umbilical part). The one shunt that joins two portal vessels: it is not in PORTOSYSTEMIC_EDGES, so
  // its blood counts as portal blood reaching the liver (the sinusoids), never as shunted. Closed unless params.rex is on.
  { id: 'REX', from: 'SMV', to: 'LPV', kind: 'shunt', shunt: 'rex', d: 8, label: 'Meso-Rex bypass' },
];

/** Where the caudate lobe lies on the cava: the share of the IVC (IVC_IS, from the renal veins at 0 to the hepatic veins' ostia at 1) that runs behind it, the
 *  retrohepatic IVC in the caudate's groove (Couinaud's segment I lies in front of the cava from the ostia down; the retrohepatic cava is about half the
 *  renal-to-atrial course). A model choice from anatomy, not a measurement; the DIPS, which passes through the caudate into the cava, joins it inside this span
 *  (test/caudate-ivc.mjs). cm: that stretch's length, the retrohepatic IVC's (about 7 cm; a model choice from anatomy). The engine dents it as the lobe
 *  enlarges (engine.js CAUDATE). */
export const CAUDATE_ON_IVC = { host: 'IVC_IS', from: 0.5, to: 1, cm: 7 };

// ── Junctions: the table is junctions.js (JUNCTION_ROWS); the graph below is the base graph cut at its rows, built once ──────────────────────────────────────────
export { JUNCTION_ROWS };
const cut = cutGraph(LIFTED_NODES, BASE_EDGES.map((e) => (e.bedP != null ? { ...e, bedP: e.bedP + CAVAL_GAP } : e)), JUNCTION_ROWS);
const unlifted = new Map(cutGraph(BASE_NODES, BASE_EDGES, JUNCTION_ROWS).nodes.map((n) => [n.id, n.P]));
/** How far each node (junction nodes too) rests above its listed pressure by the IVC-to-atrium gap: CAVAL_GAP below the cava's way to the atrium, 0 above it. An edge
 *  whose ends differ by it (the cava into the atrium) carries the gap as part of its resistance, which is not its lumen's: a narrowing of it (an IVC web) narrows the lumen only (engine.js hostR). */
export const CAVAL_LIFT = Object.freeze(Object.fromEntries(cut.nodes.map((n) => [n.id, Math.round((n.P - unlifted.get(n.id)) * 1e9) / 1e9])));
export const NODES = cut.nodes;
export const EDGES = cut.edges;
/** The ids of the pieces a host is cut into, from its `from` end, for each host that is cut (a vein that is whole is not a key). */
export const JUNCTION_PIECES = cut.pieces;
/** For a piece: its host's id (a vein cut in pieces is one vein: a name given to it reaches every piece, and its clot or narrowing is read on it). */
export const PART_OF = cut.partOf;
/** For a cut vein: [the node its whole course starts at, the node it ends at]. */
export const JUNCTION_HOST_ENDS = cut.hostEnds;
/** How each cut host is made: { host, ids (the pieces in order), nodes (the junction nodes between consecutive pieces), at (their share of the vein's length), taps (per junction: [shunt id, +1 | -1], +1 into the junction) }. */
export const JUNCTION_CHAINS = cut.chains;
/** The host vein of an edge: its own id, or the vein it is a piece of (a vein with a shunt joining it part-way along is split into pieces). */
export const partOf = (id) => PART_OF[id] || id;

// Custom portosystemic shunts: any portal vessel to any systemic vein (and, below, any two portal veins), created with the stent
// tool. Each exists in the topology from the start, closed (zero conductance) until the learner
// opens it; params.customShunts[id] holds its diameter in mm.
export const SHUNT_PORTAL = ['SMV', 'IMV', 'SV', 'SVD', 'LGV', 'CONF', 'PVH', 'RPV', 'LPV', 'VAR', 'GV'];
export const SHUNT_SYSTEMIC = ['RHV', 'MHV', 'LHV', 'IVCI', 'IVCS', 'SVC', 'AZY', 'ILI', 'LRV'];
const NAMED_SHUNTS = new Set(['RPV>RHV', 'PVH>IVCI', 'RPV>IVCS', 'CONF>IVCI', 'SV>LRV', 'SVD>LRV', 'SMV>IVCI']);
const nodeLabel = (id) => { const n = NODES.find((x) => (Array.isArray(x) ? x[0] : x.id) === id); return Array.isArray(n) ? n[1] : n?.label || id; };
// A node's short name for a stent's course: its id (RPV, RHV), with the hilum portal vein as PV and both IVC levels as IVC.
const NODE_SHORT = { PVH: 'PV', IVCI: 'IVC', IVCS: 'IVC', ...Object.fromEntries(JUNCTION_ROWS.map((r) => [r.node, r.short])) };   // (a junction node reads as the vein it is on: the table's `short`)
// The stents drawn as the covered Viatorr device (partly covered, with its bare stretch at the portal end): the TIPS, the DIPS and every stent-tool shunt from the portal vein or a branch
// of it (the hilum, the right or the left branch) into a hepatic vein (13 Nov 2026, Mohammad: "any portal vein branch -> hepatic vein branch should be the Viatorr looking stent").
export const LIVER_STENT_FROM = ['PVH', 'RPV', 'LPV'], LIVER_STENT_TO = ['RHV', 'MHV', 'LHV'];
export const isLiverStent = (e) => e?.shunt === 'custom' && LIVER_STENT_FROM.includes(e.from) && LIVER_STENT_TO.includes(e.to);
export const isCoveredStent = (e) => e?.shunt === 'tips' || e?.shunt === 'dips' || isLiverStent(e);
// A stent's course from its portal end to its systemic end, read from the model's own connection: "RPV → RHV" for the TIPS.
const COURSES = new WeakMap();   // alloc-rare: made once; one kept entry per edge
export const stentCourse = (e) => {
  let c = COURSES.get(e);
  if (!c || c.from !== e.from || c.to !== e.to) { c = { from: e.from, to: e.to, text: `${NODE_SHORT[e.from] || e.from} ${e.portal ? '↔' : '→'} ${NODE_SHORT[e.to] || e.to}` }; COURSES.set(e, c); }   // alloc-rare: built when an edge is first named, or when its ends change
  return c.text;
};
export const customShuntId = (p, q) => `X_${p}_${q}`;
for (const p of SHUNT_PORTAL) for (const q of SHUNT_SYSTEMIC) {
  if (NAMED_SHUNTS.has(`${p}>${q}`)) continue;
  EDGES.push({ id: customShuntId(p, q), from: p, to: q, kind: 'shunt', shunt: 'custom', label: `${nodeLabel(p)} → ${nodeLabel(q)} shunt` });
}
// Portal-to-portal shunts (13 Nov 2026, Mohammad: "who cares if it's not real", e.g. splenic vein to the right or left portal vein): a stent between
// any two portal-system veins that no vessel already joins. They are custom shunts like the rest (one diameter in params.customShunts, the same stent look
// and conductance), flagged `portal`: their blood stays in the portal system, so it is never counted as shunted. The pair is stored upstream end first (a
// vein nearer the gut before one nearer the liver); the flow takes whichever way the pressure gives, so a link between equals can run either way.
export const SHUNT_PORTAL_VEINS = SHUNT_PORTAL.filter((n) => n !== 'VAR' && n !== 'GV');   // (the varices are what a shunt relieves, not a vein to sew one to)
const PORTAL_RANK = { SMV: 0, IMV: 0, SVD: 0, SV: 1, LGV: 1, CONF: 2, PVH: 3, RPV: 4, LPV: 4 };
const JOINED = new Set(EDGES.filter((e) => e.kind !== 'wedge').flatMap((e) => { const [a, b] = cut.listedEnds.get(e.part ?? e.id) ?? [e.from, e.to]; return [`${a}>${b}`, `${b}>${a}`]; }));   // (every vessel joins the two veins it was listed between, whatever junction it now lands on)
const PORTAL_ORDER = [...SHUNT_PORTAL_VEINS].sort((a, b) => PORTAL_RANK[a] - PORTAL_RANK[b] || SHUNT_PORTAL.indexOf(a) - SHUNT_PORTAL.indexOf(b));
for (let i = 0; i < PORTAL_ORDER.length; i++) for (let j = i + 1; j < PORTAL_ORDER.length; j++) {
  const p = PORTAL_ORDER[i], q = PORTAL_ORDER[j];
  if (JOINED.has(`${p}>${q}`)) continue;
  EDGES.push({ id: customShuntId(p, q), from: p, to: q, kind: 'shunt', shunt: 'custom', portal: true, label: `${nodeLabel(p)} ↔ ${nodeLabel(q)} shunt` });
}
/** A custom shunt between two portal-system veins (its blood never leaves the portal system). */
export const isPortalLink = (e) => e?.shunt === 'custom' && !!e.portal;

// Collaterals: diameter floor. R(d) = Ropen·(dMax/d)^4, closed ≈ 256·Ropen.
export const COLLATERAL_DMIN_RATIO = 1 / 4;
/** How far the periportal collaterals (C8, the cavernoma's route) are open the day a portal trunk clots, as the engine shows it: recruitFrac = (D - dMin)/(dMax - dMin) at the acute preset
 *  (COLLATERAL.acuteClot opens the small preformed veins at once, to hold the portal vein near 30 mmHg). It is not a cavernoma: that forms over weeks, on the disease clock, above this floor.
 *  The figure draws the cavernoma's extra channels only from recruitment above it. The app's tests/pathology-spec.test.ts reads the acute preset and fails if this value drifts from it. */
export const ACUTE_CLOT_RECRUITMENT = 0.27;
/** Resting (unrecruited) diameter of a collateral; a route may set its own ratio (dMinRatio). */
export const dMinOf = (e) => e.dMax * (e.dMinRatio ?? COLLATERAL_DMIN_RATIO);
/** Whether a collateral exists in this patient: a spontaneous shunt only when present, an
 *  anatomical variant unless absent, any other collateral always. */
/** BRTO plugs the shunt (outflow) and the short gastric feeder (inflow) of the fundal varices.
 *  Isolated fundal varices (IGV1) have no communication with the coronary vein: the coronary-to-oesophageal route (C1a) and its run on to the azygos (C1b)
 *  are shut for as long as the gastrorenal shunt (C5) is open; plugging the shunt (BRTO) lets them recruit again, as `occluded.C1a` shuts them by hand. */
export const isOccluded = (p, id) => !!p.occluded?.[id] || (id === 'C2' && !!p.occluded?.C5)
  || ((id === 'C1a' || id === 'C1b') && !!p.isolatedGV && !p.occluded?.C5);
/** Whether a placed device (a stent, a surgical shunt, a shunt of the learner's own) is in the patient: the params key that places it (params.tips.on, params.dsrs,
 *  params.customShunts[id]…). Every other edge is in the patient whatever the params say (its own flow, or its variant, is edgePresent's business). */
export const deviceInPlace = (e, p) => {
  if (e?.kind !== 'shunt') return true;
  switch (e.shunt) {
    case 'tips': return !!p.tips?.on;
    case 'dips': return !!p.dips?.on;
    case 'custom': return !!p.customShunts?.[e.id];
    case 'portocaval': case 'dsrs': case 'mesocaval': case 'rex': return !!p[e.shunt];
    default: return true;
  }
};
export const edgePresent = (e, p) => (e.spontaneous ? !!p.spontaneous?.[e.id] : e.variant ? p.spontaneous?.[e.id] !== false : e.id === 'C2' ? p.spontaneous?.C5 !== false : true);

export const TARGETS = {
  MAP: 93, CO_Lmin: 5.0, RA: 3, IVC: 3.5, FHVP: 4, HVPG: 3, PV: 7.5,
  hepaticFlow_Lmin: 1.5, pvFlow_Lmin: 1.1, haFlow_Lmin: 0.4,
};

/** The coronary vein a Warren shunt ties off, and its station: they read "—", not a pressure (7 Nov: nothing flows in it, and the stomach drains by the short gastric veins). */
export const tiedOff = (p, id) => !!p?.dsrs && (id === 'LGV_CONF' || id === 'LGV');

const PORTAL_VEINS = ['SMV', 'IMV', 'SV', 'SVD', 'LGV', 'CONF', 'PVH', 'RPV', 'LPV', 'VAR', 'GV'];
// (A junction node is in the portal territory when both of its host's ends that are not an organ's bed are: the mesenteric and splenic veins leave their bed, the portal veins are portal throughout.)
export const PORTAL_TERRITORY = new Set([...PORTAL_VEINS, ...JUNCTION_ROWS.filter((r) => { const [a, b] = JUNCTION_HOST_ENDS[r.host].map((id) => NODES.find((n) => n.id === id)); return [a, b].every((n) => n.kind === 'bed' || PORTAL_VEINS.includes(n.id)); }).map((r) => r.node)]);
// Edges that carry portal blood into systemic veins (for shunt fraction). Positive sign = toward systemic.
export const PORTOSYSTEMIC_EDGES = ['C1b', 'C3', 'C4', 'C5', 'C6', 'C7', 'TIPS', 'DIPS', 'S_PC', 'S_DSR', 'S_MC'];
export const SPLANCHNIC_ARTERIES = ['A_SMA', 'A_IMA', 'A_SPL', 'A_LGA'];

// Doppler reads the peak of the velocity spectrum (blood at the centre of the vessel), averaged over
// time; the model's velocity is flow over area, the mean across the lumen. Mean ≈ 0.57 × peak in the
// portal vein (Moriyasu 1986), ≈ 0.5 × peak for laminar flow in a smooth stent. The usual Doppler
// ranges (portal vein 15–40 cm/s, TIPS 90–190 cm/s) are peak velocities.
// A stent (TIPS, DIPS, a drawn stent) is read higher again (app review H4, 5 Nov 2026: open 8 and 10 mm stents read 60–100 cm/s at K 2,
// "Low velocity: suggests stenosis"): the scanner takes the spectrum's peak systolic velocity at an angle-corrected gate, in a lumen that the
// pseudointima, an underdilated covered stent and its curve leave narrower than the stent's nominal diameter, where the model's velocity is the
// time-mean flow over the nominal lumen. STENT_DOPPLER_K = 2.4 is fitted (validation/parameters.json): the flow is still developing along the
// stent, where the peak is only 1.1 to 1.3 times the mean, so the rest is the scanner's peak systolic reading in a narrower real lumen. Patent 8 and 10 mm stents in compensated and decompensated cirrhosis read about 105–190 cm/s, as patent stents read on
// follow-up scans (Mitchell et al., Abdom Radiol 2025: 141–185 cm/s at 8 mm, 141–149 at 10 mm). (It was 3.4 until 5 Dec 2026, fitted while the
// stent carried a fifth too little flow: its lumped tract term, stent-geom.js. With the flow right, the factor came back to the physical one and the
// readings stayed where they were: an 8 mm stent in decompensated cirrhosis 198 then, 187 now. 2.5 since 6 Dec 2026: the reflex's arm on the heart
// fades in decompensated cirrhosis (engine.js REFLEX), so a TIPS raises the output 23 % (Colombato 1996: 32 %) and the stent carries 4 % more; at 2.6 the
// 8 mm stent read 194, over Mitchell's 185. 2.4 since 13 Dec 2026: the hepatic-vein stent end moved to the cava (RHV_T 0.529 to 0.95, 8 Dec) and the stent carried 4 % more again, so an 8 mm stent in decompensated cirrhosis read 194 and a gastric-varix patient's 206, over the 190 and 200 bands of tips-shunt-rules; refit the way this paragraph says, not by moving a band.)
export const STENT_DOPPLER_K = 2.4;
// The hepatic arteries (the common hepatic artery and the two lobar arteries, the only arteries the Doppler samples) are read with their own factor,
// ARTERY_DOPPLER_K, not the portal vein's 1/0.57 (10 Dec 2026, his pick A after the re-audit's A12: with the portal factor a healthy common hepatic artery read
// 109/35 cm/s). No source gives a peak-to-mean factor for the hepatic artery, so it is fitted, as the stent's is, to the published peak systolic velocities
// (PubMed abstracts, read 10 Dec 2026): healthy 47.7 (left, Hübner 2005, n 9) and 66 (proximal right, Han 2002, n 17); cirrhosis 69.6 (proper, Popov 2012,
// n 67: Child A 70.2, C 71.6), 67 (Han) and 65.9 (Hübner); before TIPS 79 (Foshager 1995), 77 (Ferral 1993) and 60.8 (Patel 2001). Paired with the model's
// probes and patients the ratios average 0.96 to 1.02, so 1: healthy reads 62/20, compensated cirrhosis 63/18, decompensated 87/24. The resistive index is
// a ratio and does not move (healthy 0.68; published 0.67 to 0.72).
export const ARTERY_DOPPLER_K = 1;
export const isHepaticArteryProbe = (e) => e?.kind === 'artery' || !!e?.lobar;
export const dopplerK = (e) => (e?.kind !== 'shunt' ? (isHepaticArteryProbe(e) ? ARTERY_DOPPLER_K : 1 / 0.57) : isStent(e) ? STENT_DOPPLER_K : 2);
// Stents: the TIPS, the DIPS and the shunts drawn with the stent tool. Each is sampled by Doppler at its portal end
// (proximal), its middle and its systemic end (distal). A stent may hold two narrowings (stent-geom.js): an end stenosis, a short
// pinch at the portal (proximal) or hepatic vein (distal) end (params.stenosisSite, distal by default, where a TIPS usually narrows),
// and a waist, mid stent (params.stentGeom[id].red over its length). The drawn path of a stent runs from its portal end, so
// STENT_SITES places them along it (0–1).
export const STENT_SITES = { proximal: 1 / 6, mid: 0.5, distal: 5 / 6 };
export const isStent = (e) => e?.kind === 'shunt' && (e.shunt === 'tips' || e.shunt === 'dips' || e.shunt === 'custom');
// ── The one "a shunt is in that the HVPG cannot be read beside" rule (engine review H2, 3 Dec 2026; his ruling Q2 B) ──────────────────────────────────────────
// A stent or a surgical shunt from a portal vein into a hepatic vein or the cava lifts the hepatic veins with the cava and drains the portal side past the liver, so
// the wedged and free pressures no longer measure the liver: the gradient across the shunt, the PSG, is read instead. That is the TIPS, the DIPS, the portocaval and
// the mesocaval shunt, and every stent drawn with the stent tool from a portal vessel into a hepatic vein or the cava. The distal splenorenal shunt (and any
// shunt into the renal, azygos, iliac or superior caval vein) drains elsewhere and leaves the hepatic veins alone: its HVPG is read as before.
const PSG_OUTLETS = new Set(['RHV', 'MHV', 'LHV', 'IVCI', 'IVCS']);
const PSG_NAMED = [['TIPS', (p) => p.tips?.on === true], ['DIPS', (p) => p.dips?.on === true], ['S_PC', (p) => p.portocaval === true], ['S_MC', (p) => p.mesocaval === true]];
/** The custom (stent-tool) shunts the PSG rule covers: from a portal vessel into a hepatic vein or the cava. */
export const PSG_CUSTOM = Object.freeze(EDGES.filter((e) => e.shunt === 'custom' && !e.portal && PSG_OUTLETS.has(e.to)).map((e) => e.id));
/** Every edge id the rule can cover, the named four first. */
export const PSG_SHUNTS = Object.freeze([...PSG_NAMED.map(([id]) => id), ...PSG_CUSTOM]);
/** Whether the shunt `id` (one of PSG_SHUNTS) is in, by the parameters. */
export const psgShuntOn = (p, id) => {
  if (!p) return false;
  for (let i = 0; i < PSG_NAMED.length; i++) if (PSG_NAMED[i][0] === id) return PSG_NAMED[i][1](p);
  const d = p.customShunts?.[id];
  return typeof d === 'number' && d > 0;
};
/** The ids of the shunts in, by the parameters, that the HVPG cannot be read beside (empty: the HVPG is read). */
export const stentsIn = (p) => PSG_SHUNTS.filter((id) => psgShuntOn(p, id));   // alloc-rare: asked when the parameters change, never by a drawn frame
/** Whether any is in: the page's "hide the HVPG, show the PSG" question, of the parameters. */
export const hvpgBesideShunt = (p) => { for (let i = 0; i < PSG_SHUNTS.length; i++) if (psgShuntOn(p, PSG_SHUNTS[i])) return true; return false; };
// The end a stent's stenosis sits at: 'proximal' or 'distal' (stent-geom.js endSiteOf; distal if unset). The waist is always mid stent.
export const stentSite = (p, id) => endSiteOf(p, id);
// Where a stent's tightest narrowing is: the waist's 'mid' when the waist is the narrower of the two, else the end stenosis's end. The Doppler's
// 'site' gate (stentGate) reads it, so a slide that samples "the narrowing" samples the tightest one.
export const tightSite = (p, id) => {
  const g = p?.stentGeom?.[id];
  if (g && g.red > 0) {
    const red = geomFix(g, kindOf(edgeById(id)) || 'tips', SITE_GEOM).red;
    if (red > endOf(p, id)) return 'mid';
  }
  return endSiteOf(p, id);
};
const SITE_GEOM = { len: 0, waist: 0, trans: 0, red: 0 };   // alloc-rare: made once (stentSite's geometry, read at once)
// The thirds of a stent the Doppler gate samples and a slide can highlight (0–1 along its drawn path, from its portal end).
export const STENT_SPANS = { proximal: [0, 1 / 3], mid: [1 / 3, 2 / 3], distal: [2 / 3, 1] };
// The segment a Doppler gate names: 'site' follows the stent's tightest narrowing (tightSite); anything else unknown is the mid stent.
export const stentGate = (gate, p, id) => (gate === 'site' ? tightSite(p, id) : STENT_SPANS[gate] ? gate : 'mid');
// A stent's velocity at its proximal, mid and distal segments (cm/s), as TIPS Doppler reports it. The same flow
// passes every point, so velocity goes with 1 / diameter²: v is the velocity in the open stent, and the segment
// holding a narrowing s (0..1 of the diameter) runs at v / (1 − s)².
// A working stent still reads a little differently along its length, as on real scans: slowest at the portal end and fastest
// mid stent (Mitchell et al., Abdom Radiol 2025: 141/185/172 cm/s in 8 mm and 147/149/141 in 10 mm patent stents), so
// proximal 0.9×, mid 1×, distal 0.95×, well under the 50 cm/s change that suggests stenosis.
// The spread fades out as a narrowing grows (gone by 30 %), so a narrowed stent reads its slow flow and its jet alone.
export const STENT_GRADIENT = { proximal: 0.9, mid: 1, distal: 0.95 };
const STENT_KEYS = ['proximal', 'mid', 'distal'];   // alloc-rare: made once
// `out` (optional): a list of 3 the numbers are written into and returned, so a drawn frame makes no list; without one a fresh list is made.
// `g` (optional): the stent's geometry (stent-geom.js geomOf), its waist (g.red) with it. Each gate then reads the lumen where it sits,
// v / (D/d)²: the end stenosis jets at its own end's gate, a long waist at every gate inside it, a gate on a tapered end reads in between, and
// the open stent reads v. Without one, the narrowing is the short pinch at its site's gate alone (the same numbers as the default geometry gives).
export const stentSegments = (v, s = 0, site = 'distal', out = null, g = null) => {
  const red = g ? g.red || 0 : 0, w = Math.max(0, 1 - Math.max(0, s, red) / 0.3);
  if (!out) out = [0, 0, 0];   // alloc-rare: only a caller that gives no list of its own (a test); the drawn paths pass one
  const narrowed = s > 0 && s < 0.995;
  for (let i = 0; i < 3; i++) {
    const k = STENT_KEYS[i];
    let x = v;
    if (g && (narrowed || red > 0)) {
      // (a gate on the deliberate waist reads its point lumen, as it always did; a gate on the end stenosis reads the mean over its sample volume, stent-geom.js gateInvSq)
      const u = STENT_SITES[k], sU = STENT_SITES[site] ?? STENT_SITES.distal;
      if (red > 0 && profileAt(g, 0, sU, u) < 1) { const r = profileAt(g, narrowed ? s : 0, sU, u); if (r < 1) x = v / (r * r); }
      else { const m = gateInvSq(g, narrowed ? s : 0, sU, u, g.len || 8); if (m > 1) x = v * m; }
    }
    else if (narrowed && k === site) x = v / ((1 - s) * (1 - s));
    out[i] = x * (1 + (STENT_GRADIENT[k] - 1) * w);
  }
  return out;
};
/** A stent's three gate velocities from params: its end stenosis (stenosis × thrombus) at its end, its waist and its geometry, for the stent `id`. */
export const stentReadsOf = (params, id, v, out = null) => {
  const kind = kindOf(edgeById(id));
  return stentSegments(v, endOf(params, id), endSiteOf(params, id), out, kind ? geomOf(params, id, kind, READS_GEOM) : null);
};
const READS_GEOM = { len: 0, waist: 0, trans: 0, red: 0 };   // alloc-rare: made once (stentReadsOf's geometry, read at once)
let BY_ID = null;
/** An edge by its id (a map made on the first ask, once every edge, the drawn stents' included, is in EDGES). */
export const edgeById = (id) => (BY_ID || (BY_ID = new Map(EDGES.map((e) => [e.id, e])))).get(id);   // alloc-rare: made once

// Constant tables, frozen all the way down (core/physiology.js deepFreeze; test/frozen-constants.mjs).
for (const t of [
  CAUDATE_ON_IVC, EDGES, JUNCTION_CHAINS, JUNCTION_HOST_ENDS, JUNCTION_PIECES, LIVER_STENT_FROM, LIVER_STENT_TO, NODES,
  PART_OF, PORTOSYSTEMIC_EDGES, SHUNT_PORTAL, SHUNT_PORTAL_VEINS, SHUNT_SYSTEMIC, SPLANCHNIC_ARTERIES, STENT_GRADIENT, STENT_SITES,
  STENT_SPANS, TARGETS,
]) deepFreeze(t);
