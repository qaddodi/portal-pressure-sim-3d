// Clinical readouts derived from engine state (blueprint §9.1).

import { PORTOSYSTEMIC_EDGES, SPLANCHNIC_ARTERIES, EDGES, PSG_SHUNTS, psgShuntOn, CAVAL_GAP } from './topology.js';
import { clamp } from '../core/physiology.js';
import { kidneyRead } from './kidney.js';
import { shuntShareOf } from './shunt-share.js';
import { tenthGap } from '../core/gap.js';
import { EUS_SITES } from './pressure-cuts.js';
import { ssmOf } from './ssm-cuts.js';
import { graftReadings } from './graft.js';
import { bedsideMean } from './bedside-mean.js';
import { isRedWale, redWaleFlag } from './wall-read.js';
// (The grades and their cut-offs live in grades.js, a leaf a page can import without the metrics and all they read; re-exported for every reader that has them from here.)
import { VARIX_NONE_MM, VARIX_LARGE_MM, varixGrade, ASCITES_CUTS, ascitesGrade } from './grades.js';

const SHARE = { shunted: 0, stentQ: 0, sinusoid: 0, share: 0 };   // alloc-rare: made once (computeMetrics reads its share at once)

export { VARIX_NONE_MM, VARIX_LARGE_MM, varixGrade, ASCITES_CUTS, ascitesGrade };
// Whether there are varices to look at: the diameter reaches the "none" cut-off, or banded columns are still on the wall
// (esophageal only; bands shrink a varix under the cut-off for weeks). The one answer every view reads (store.varicesPresent).
const varixPresent = (d, banded) => d >= VARIX_NONE_MM || banded;

// (The catheter's vein → its hepatic vein node and its wedged node, read for every frame: no object or string built to look them up.)
const HV_NODE = { R: 'RHV', M: 'MHV', L: 'LHV' }, WEDGE_NODE = { R: 'W_R', M: 'W_M', L: 'W_L' };
const qf = (eng, id) => (eng.Qf ? eng.Qf[eng.ei[id]] : eng.Q[eng.ei[id]]);

// Liver stiffness (kPa): the larger of what the portal gradient would give and what the scarring itself gives, plus the congestion of the hepatic veins.
// The stiffness follows the scar (the cirrhosis slider) and does not fall when a clot in the portal vein lowers the gradient (Work-backward review E5, 15 Nov 2026:
// a cirrhotic liver with a portal clot kept the gradient's stiffness and read 17 kPa); for a liver with only sinusoidal scar the two agree up to 60 %, and
// beyond it the scar goes on stiffening the liver to decompensation (the gradient formula alone stopped at 30 kPa). FIB_LSM: slider → kPa.
const FIB_LSM = [[0, 5], [0.1, 5], [0.2, 5.9], [0.3, 8.4], [0.4, 12.4], [0.5, 18.3], [0.6, 23.7], [0.8, 36], [1, 48]];
const fibLsm = (c) => {
  if (!(c > 0)) return 5;
  for (let i = 1; i < FIB_LSM.length; i++) if (c <= FIB_LSM[i][0]) { const [x0, y0] = FIB_LSM[i - 1], [x1, y1] = FIB_LSM[i]; return y0 + ((y1 - y0) * (c - x0)) / (x1 - x0); }
  return FIB_LSM[FIB_LSM.length - 1][1];
};
const lsmOf = (hv, scar) => Math.max(5 + 2.2 * Math.max(0, Math.min(hv.hvpg, 12) - 3) + 0.8 * Math.max(0, hv.hvpg - 12), fibLsm(scar)) + 2 * Math.max(0, hv.fhvp - 6 - CAVAL_GAP);   // (congestion: 2 above the hepatic vein's normal, 4 + CAVAL_GAP, topology.js)

// (The tick's record: computeMetrics(eng, out) writes into the `out` it is given, and the records inside it, in place, so a frame makes none
// of them; the frame is posted (cloned) before the next tick writes it again. With no `out` a call makes a record of its own, for the readers
// that keep what they ask for: tests, the compare and explain requests.)
const copyInto = (o, src) => { for (const k in src) o[k] = src[k]; return o; };
// (The records a field switches between, kept beside the metrics record that holds one of them: not fields of it, so the posted frame carries only the fields.)
const spares = new WeakMap();
const spareOf = (r) => spares.get(r) || (spares.set(r, { meas: {}, gOn: {}, gOff: {}, bleed: {} }), spares.get(r));   // alloc-rare: made once for a record
// (A reading through the dead band at its printed precision, engine holdShown; an engine without it, a stand-in in a test, reads as it is.)
const hold = (eng, k, v, step) => (eng.holdShown ? eng.holdShown(k, v, step) : v);
const part = (r, k) => r[k] || (r[k] = {});   // alloc-rare: a record inside the metrics, made when the metrics record is (once for the tick's, per call for a reader that gave none)
// The healthy liver's flow as the bedside SHOWS it (the mean over beats and breaths) over the quiet settle's steady flow the reference is taken from: the beat is not linear, so the shown mean
// is lower. Without it a healthy liver read 99% of healthy, and 98 to 99 by the read time (3 Dec 2026, capture review). Measured once, offline: the shown mean over 1,000 s of bedside steps
// (test/liver-reference.mjs recomputes it and fails when the engine moves it).
export const SHOWN_OVER_SETTLED = 0.9884;   // (0.9916 before the IVC-to-atrium gap, 0.9896 with it in the resistance, 0.9914 with it on the mean flow, engine.js GAP_TAU;
// 0.9884 once the beat starts the same at every moment of the beat and the breath, 10 Dec 2026: lvEject, test/beat-start.mjs)
export function computeMetrics(eng, out = null, opts = null) {
  eng.assertSound?.('readings');   // (a step that threw left the state half advanced: Engine.step)
  const P = eng.Pf || eng.P, ni = eng.ni, ei = eng.ei, p = eng.params;
  if (!eng.baseHepFlow) eng.baseHepFlow = eng.refQ ? (eng.refQ[ei.SIN_RR] + eng.refQ[ei.SIN_LL]) * SHOWN_OVER_SETTLED : 25;

  // (The wedged and free pressures through the dead band at one decimal, engine holdShown: a wedged pressure is a weighted mean of two
  // sinusoid nodes, so it can rest on a rounding boundary even when each node does not, and the HVPG is their difference as printed.)
  const hv = eng.hvpgTrue(P);   // (a record of its own each call, which this one writes in place)
  hv.whvp = hold(eng, 'whvp', hv.whvp); hv.fhvp = hold(eng, 'fhvp', hv.fhvp); hv.hvpg = hv.whvp - hv.fhvp;
  let splIn = 0;
  for (let i = 0; i < SPLANCHNIC_ARTERIES.length; i++) splIn += qf(eng, SPLANCHNIC_ARTERIES[i]);
  const r = out || {};   // alloc-rare: a reader that gives no record to write into gets one of its own; the tick always gives its kept record
  const collateralFlows = part(r, 'collateralFlows');
  const portalIn = Math.max(0, qf(eng, 'PRE_R')) + Math.max(0, qf(eng, 'PRE_L'));
  for (const id of PORTOSYSTEMIC_EDGES) collateralFlows[id] = qf(eng, id);
  for (const e of EDGES) if (e.kind === 'collateral') collateralFlows[e.id] = qf(eng, e.id);
  // Shunted share: the share of the liver-bound blood that bypasses the liver (shunt-share.js, the one definition the hyperdynamic drive reads too).
  // (It used to be taken over the splanchnic inflow, and a wider stent then read the same or lower.)
  const shuntFraction = shuntShareOf(eng.Qf || eng.Q, ei, eng.params, SHARE).share;

  const hepFlow = qf(eng, 'SIN_RR') + qf(eng, 'SIN_LL');
  // (the arterial blood that reaches the sinusoids: out of the lobes' arterial plexus, not the lobar arteries, which also carry the arterioportal shunt the portal inflow counts)
  const arterialIn = qf(eng, 'PBP_RS') + qf(eng, 'PBP_LS');

  const extS = eng.extf || eng.ext;   // (the shown means of the outside pressure go with the shown pressures: eng.varix)
  const varE = eng.varix('VAR', P, 0, undefined, extS), varG = eng.varix('GV', P, 0, undefined, extS);
  const noGRS = eng.params.spontaneous?.C5 === false;   // no gastrorenal shunt, no fundal varices
  const st = eng.starling(true);   // (the shown means: the lymph and its protein hold still at rest)
  const asc = ascitesGrade(eng.slow.ascites);
  const co = (eng.COf ?? 83.3) * 0.06;
  const map = eng.MAPf;
  const ra = P[ni.RA];
  const bv = eng.bloodVolume();
  // Share of the patient's own volume lost (ATLS class), counting what was drawn, not what was given back since.
  const b = eng.blood, ref = b.ref || 5000;
  // (The plasma the tissues refill over the next day does count: by then the circulation is full again, and the shock is over.)
  const lossPct = clamp((ref + b.infused - (b.inf0 || 0) - bv) / ref * 100, -50, 100);
  const shock = eng.blood.lost > 0 ? (lossPct >= 40 ? 4 : lossPct >= 30 ? 3 : lossPct >= 15 ? 2 : 1) : 0;
  const hct = eng.hct();
  // The encephalopathy index (0 to 1, a model index and not a clinical score): how much of the gut's blood misses the liver's work, from the two
  // things that say so: the share of the portal blood that skips the liver (shunt) and how little the liver itself is perfused (the sinusoidal flow
  // against its own normal). The share saturates near 94% after any TIPS from 6 to 12 mm, the perfusion does not, so the stent widths read apart.
  // Cirrhosis weighs both (a scarred liver clears less of what still reaches it); a normal liver keeps 0.8 of it (acute PVT, 0.34).
  const heIdx = (0.5 * shuntFraction + 0.5 * clamp(1 - hepFlow / eng.baseHepFlow, 0, 1)) * (0.8 + 0.2 * clamp(p.cirrhosis, 0, 1));

  const cath = p.catheter;
  let measured = null;
  if (cath.vein) {
    measured = spareOf(r).meas;
    measured.vein = cath.vein; measured.fhvp = hold(eng, 'mfhvp', P[ni[HV_NODE[cath.vein]]]); measured.wedged = cath.wedged; measured.whvp = cath.wedged ? hold(eng, 'mwhvp', P[ni[WEDGE_NODE[cath.vein]]]) : null;
    // The catheter study's own state (18 Dec 2026, PSVD): a hepatic vein-to-vein communication (params.catheter.communication) lets the wedged segment drain through a
    // neighbouring vein, so the balloon does not isolate it: the venogram shows the contrast escaping and no HVPG is reported, until the balloon is re-wedged past the branch
    // (params.catheter.beyond). It is a finding of the STUDY, not of the liver: nothing here reaches hvpgTrue, lsm or any pressure the physiology reads. What the operator sees
    // meanwhile, falsely low, is whvpLeak and hvpgLeak (engine wedgeLeak; null when nothing leaks). Seijo 2012 (PMID 22721839): communications in 49 % of 39, no reading in 12.
    const leaks = !!(cath.communication && !cath.beyond && cath.wedged);
    measured.valid = !leaks; measured.reason = leaks ? 'vein-to-vein-communication' : null;
    measured.venogram = cath.wedged ? (leaks ? 'escapes' : 'contained') : null;
    if (leaks) measured.whvp = null;
    measured.hvpg = measured.whvp != null ? measured.whvp - measured.fhvp : null;
    const low = leaks ? hold(eng, 'mleak', eng.wedgeLeak(cath.vein, P).whvp) : null;
    measured.whvpLeak = low; measured.hvpgLeak = low != null ? tenthGap(low, measured.fhvp, low - measured.fhvp) : null;
  }
  // (the red wale is the event's own state (the two-breath mean, with the event's hold and its lower clear), so the scope, the cards and the event say one thing: wall-read.js redWaleFlag)
  const ratioMean = eng.vitM?.[4] ?? varE.ratio;
  const vx = part(r, 'varix'), gx = noGRS ? spareOf(r).gOff : spareOf(r).gOn;
  copyInto(vx, varE); vx.d = 2 * varE.r; vx.air = eng.varixAir('VAR', P, 21, extS); vx.grade = varixGrade(eng.varixGraded('VAR', 2 * varE.r)); vx.present = varixPresent(2 * varE.r, eng.bands > 0); vx.redWale = redWaleFlag(eng.evState?.RED_WALE, ratioMean); vx.closed = eng.varixObliterated('VAR'); vx.ratioMean = ratioMean;
  copyInto(gx, varG);
  gx.closed = !noGRS && eng.varixObliterated('GV');   // (obliterated: BRTO or coils closed it, so its card reads no pressure)
  if (noGRS) { gx.d = 0; gx.grade = varixGrade(0); gx.present = false; gx.redWale = false; }
  else { gx.d = 2 * varG.r; gx.grade = varixGrade(eng.varixGraded('GV', 2 * varG.r)); gx.present = varixPresent(2 * varG.r, false); gx.redWale = isRedWale(varG.ratio); }
  const ax = part(r, 'ascites');
  ax.volume = eng.slow.ascites; ax.ratePerDay = st.net * 1440; ax.iap = eng.iapf ?? eng.iap ?? 5; ax.grade = asc.grade; ax.label = asc.label;
  ax.highProtein = st.highProtein; ax.totalProtein = st.ascTP; ax.albumin = st.ascAlb; ax.saag = st.saag; ax.lymphProt = st.prot.lymphProt; ax.lymphSigma = st.prot.sigma;
  ax.hepLymph = st.hep; ax.splLymph = st.spl; ax.lymphCap = eng.slow.lymphCap; ax.lymphOver = st.excess;   // (formed, liver and gut; what the lymphatics can carry; what is made beyond it)
  const sp = part(r, 'spleen');
  if (eng.params.splenicRx === 2) { sp.length = 0; sp.platelets = 380; } else { sp.length = eng.slow.spleen * Math.cbrt(1 - (eng.slow.spInf || 0)); sp.platelets = clamp(clamp(250 * Math.pow(11 / sp.length, 3), 25, 400) * (eng.params.plateletOutput ?? 1), 10, 800); }   // (plateletOutput: the marrow's side, 1 the spleen's pooling alone)   // (an embolized spleen is the smaller one it has left: SPLEEN_INFARCT)
  const he = part(r, 'heRisk'); he.index = heIdx; he.label = heIdx < 0.35 ? 'Low' : heIdx < 0.45 ? 'Moderate' : 'High';
  const bl = part(r, 'blood');
  bl.volume = bv + eng.pregnancyPlasma(); bl.lossPct = lossPct; bl.lost = eng.blood.lost; bl.hct = hct; bl.hb = (hct * 100) / 3; bl.shock = shock;
  bl.room = eng.bloodRoom();   // (mL an instant loss can still take before the floor, engine.js hemorrhage)
  // (Where the hemoglobin is heading once the plasma has refilled, or a unit's extra plasma has gone: the reading lags a bleed by a day.)
  bl.hbSettled = eng.hbSettled();
  let bleeding = null;
  if (eng.bleed.active) { bleeding = spareOf(r).bleed; bleeding.site = eng.bleed.site; bleeding.rate = eng.Qbleed * 60; bleeding.total = eng.bleed.total; }
  const vt = part(r, 'vitals');
  vt.co = eng.vitM?.[0] ?? co; vt.map = eng.vitM?.[1] ?? map; vt.hr = eng.vitM?.[2] ?? eng.hr; vt.ra = eng.vitM?.[3] ?? ra;
  // (Systolic and diastolic, engine bpNow: the arm cuff's reading, beside the MAP, which stays the true mean.)
  const bp = eng.bpNow ? eng.bpNow(spareOf(r).bp || (spareOf(r).bp = { sbp: NaN, dbp: NaN })) : { sbp: NaN, dbp: NaN };
  vt.sbp = eng.vitM?.[5] ?? bp.sbp; vt.dbp = eng.vitM?.[6] ?? bp.dbp;
  // (The blood pressure is one triple everywhere: the mean is the bedside one, diastolic plus a third of the pulse pressure, which a physician checks by hand
  // against "S/D (M)". The model's own time-mean of the aortic pressure ran 2 to 4 mmHg under it; the engine keeps it for its flows (MAPf).)
  if (Number.isFinite(vt.sbp) && Number.isFinite(vt.dbp)) vt.map = bedsideMean(vt.sbp, vt.dbp);

  r.t = eng.t; r.day = eng.day;
  // (The gradients are the difference of the two readings as every screen shows them, at one decimal: WHVP 16.6 and
  // FHVP 4.9 read HVPG 11.7 in Tests, Over time, the figure's bracket and the bottom bar alike, never 11.6.)
  r.hvpg = tenthGap(hv.whvp, hv.fhvp, hv.hvpg); r.whvp = hv.whvp; r.fhvp = hv.fhvp;
  // (Which hepatic vein the pair was read in, and whether it could be read at all: engine hvpgTrue. With every hepatic vein shut (Budd–Chiari) the HVPG is
  // not measurable and a page must not show the number as one; hvpgReason says why, hvpgCaveat flags a vein narrowed at its ostium.)
  r.hvpgVein = hv.vein ?? 'R'; r.hvpgValid = hv.valid !== false; r.hvpgReason = hv.reason ?? null; r.hvpgCaveat = hv.caveat ?? null;
  // Liver stiffness (transient elastography, kPa), an estimate from the model. It rises with the sinusoidal
  // gradient (about 20 kPa at an HVPG of 10), flattens above an HVPG of 12 where fibrosis is already
  // advanced, and with congestion at about 2 kPa per mmHg of free hepatic vein pressure above normal
  // (heart failure and hepatic outflow block stiffen the liver too). It reads the gradient the liver would have without a
  // beta-blocker (Engine.hvNoBlocker): the drug lowers the HVPG, not the stiffness (AASLD 2024 p. 1189).
  // (opts.noLsm: a reader that never looks at the stiffness leaves it out: with a beta-blocker on, it costs a whole settle of a twin model, and a time-lapse's trail read it on every one of its days)
  // (hvCongest: the free hepatic vein pressure the liver's congestion is read from, the one the stiffness's congestion term reads and the stiffness card's context (lsm-cuts.js lsmContext):
  // the FHVP, but with a made shunt in, the lower of it and the FHVP the liver has without the shunt, so a TIPS never reads as a congested liver (engine review H5, 3 Dec 2026).)
  // (It belongs with the stiffness: read from the same twin without the beta-blocker, so the lean reading leaves it out too, rather than give the treated FHVP under its name
  // (carvedilol now lowers the cardiac output and with it the FHVP, his Q1 A); a state without it reads the FHVP, lsm-cuts.js.)
  // (The stiffness reads the liver's own pair (Engine.hvpgLiver, the first reachable hepatic vein), never the catheter's vein: a probe on the skin does not move when a catheter changes vein. With no catheter,
  // or none in another vein, it is the very reading above; with it in another, a record of its own through the same dead band under keys of its own. 18 Dec 2026.)
  if (!opts?.noLsm) { let lv = hv; if (eng.hvpgLiver && cath.vein) { lv = eng.hvpgLiver(P); if (lv.vein === hv.vein) lv = hv; else { lv.whvp = hold(eng, 'lwhvp', lv.whvp); lv.fhvp = hold(eng, 'lfhvp', lv.fhvp); lv.hvpg = lv.whvp - lv.fhvp; } }
    const hl = eng.hvNoBlocker ? eng.hvNoBlocker(lv) : lv; r.lsm = hold(eng, 'lsm', lsmOf(hl, eng.params.cirrhosis)); r.hvCongest = hl.fhvp; }
  r.scar = eng.params.cirrhosis;   // (the liver's sinusoidal scar, 0 to 1: lsm-cuts.js lsmContext tells a vascular liver from a fibrotic one by it)
  // Spleen stiffness (the 100 Hz spleen probe, kPa), an estimate from the model (ssm-cuts.js): the red pulp's transmural pressure
  // (its pressure less the abdomen's) and the spleen's size. Unlike the liver's, it follows the pressure as it stands, beta-blocker
  // and TIPS included. No spleen (splenectomy), no reading.
  // (The spleen's outside pressure averaged as its pressure is, engine shownMean: this instant's would put the breath back in.)
  const X = eng.extf || eng.ext;
  r.ssm = eng.params.splenicRx === 2 ? null : hold(eng, 'ssm', ssmOf(P[ni.SPL] - (X ? X[ni.SPL] : 0), sp.length));
  r.measured = measured;
  // (The portal and IVC pressures through the dead band at one decimal, as the wedged and free ones: the PPG is their difference as printed.)
  // (The IVC at the hepatic veins' mouths, not the suprahepatic node: Engine.ivcAtHepaticVeins.)
  const pv = hold(eng, 'pv', P[ni.CONF]), ivc = hold(eng, 'ivc', eng.ivcAtHepaticVeins ? eng.ivcAtHepaticVeins(P) : P[ni.IVCS]);
  r.ppg = tenthGap(pv, ivc, pv - ivc);
  r.pv = pv; r.pvh = P[ni.PVH]; r.sv = P[ni.SV]; r.ra = hold(eng, 'ra', ra); r.ivc = ivc;
  // The gradients a clinician can mean by "the portal gradient", each at its own sampling sites (external review item 2, 6 Dec 2026), so no reading
  // borrows another's reference:
  //   portocaval  r.ppg: the portal vein less the IVC at the hepatic veins' ostia (Baveno VII's IVC reference)
  //   portoatrial the portal vein less the right atrium (the reference of the older TIPS series, e.g. Huonker 1999)
  //   eus         the left portal vein less the left hepatic vein's free pressure (EUS-guided PPG: a needle in each, EUS_SITES), null when that vein is shut
  //   shunt       per open portosystemic shunt, the portal vein less the solved node the shunt drains into (TIPS: the hepatic vein piece it enters;
  //               DIPS, portocaval and mesocaval shunts: the infrahepatic IVC): the direct portal-to-outflow gradient across the shunt's course
  //   device      per stent, the drop across the device alone (its portal end less its systemic end, stentState dp)
  //   ivcSolved   the suprahepatic IVC node the hepatic veins drain into, and ivcOffset the ostial reference's lift above it (the diaphragm's share of
  //               the belly's pressure, engine ivcAtHepaticVeins): a reference that is not a solved node is flagged, not hidden.
  const gr = part(r, 'gradients'), gsh = part(gr, 'shunt'), gdev = part(gr, 'device');
  gr.portocaval = r.ppg; gr.portoatrial = tenthGap(pv, r.ra, pv - r.ra);
  const eI = eng.hepaticVein ? eng.hepaticVein(EUS_SITES.vein, P) : null, lpv = P[ni[EUS_SITES.portal]];
  gr.eus = eI && eI.accessible ? tenthGap(lpv, eI.fhvp, lpv - eI.fhvp) : null;
  // The EUS-PPG's site, validity and reason travel with it (audit H3, 20 Dec 2026): a page never decides from the parameters, or from the HVPG's flag (the right vein is the HVPG's, the left the
  // EUS needle's), whether the needle's reference vein can be reached. eusSite: the two nodes and the vein it reads (EUS_SITES); eusValid: false when the left hepatic vein is shut at its ostium,
  // when gr.eus is null and a page prints no bracket or number; eusReason: 'left-hepatic-vein-shut' then, else null; A valid zero stays a zero.
  gr.eusSite = EUS_SITES;
  gr.eusValid = !!(eI && eI.accessible); gr.eusReason = gr.eusValid ? null : 'left-hepatic-vein-shut';
  gr.ivcSolved = P[ni.IVCS]; gr.ivcOffset = ivc - P[ni.IVCS];
  for (const k in gsh) gsh[k] = null;
  for (const k in gdev) gdev[k] = null;
  for (let i = 0; i < PSG_SHUNTS.length; i++) {
    const id = PSG_SHUNTS[i], k = ei[id];
    if (k == null || !psgShuntOn(p, id)) continue;
    gsh[id] = pv - P[eng.edgeT[k]];
  }
  r.pvFlow = qf(eng, 'PV_TRUNK') * 0.06; r.pvVel = eng.dopplerVelocity('PV_TRUNK');
  // Portal flow is the blood the portal system brings to the liver. With the trunk thrombosed, that is what the cavernoma, the periportal collaterals (C8), carries round the clot: about a litre a minute months after the clot (chronic PVT: hepatopetal),
  // little in the first days, before it has formed (acute: the two-lesions deck's clot carries none); the trunk's own flow and Doppler velocity stay zero (pvVelMean), as the main portal vein shows on ultrasound (16 Nov 2026: "0.0 L/min, Stasis" beside a cavernoma).
  r.pvFlowMean = ((eng.params.thrombus?.PV_TRUNK ?? 0) >= 0.9 ? qf(eng, 'C8') : (eng.pvQm ?? qf(eng, 'PV_TRUNK'))) * 0.06; r.pvVelMean = hold(eng, 'pvVel', eng.pvVm ?? eng.dopplerVelocity('PV_TRUNK'), 1);
  // (the vitals over a breath, engine.js controllers: what the bar and Readouts show)
  r.vitals = vt;
  r.pvPI = p.pulsatile || eng.beat ? eng.pi.value : null;
  // (The liver's blood flow as perfusion imaging and Doppler measure it: what the hepatic artery and the portal vein bring INTO the liver, over a healthy liver's (his ruling Q5 A,
  // 3 Dec 2026). It was the flow through the sinusoids, which after a TIPS read 20 to 30%: the arterial blood the buffer sends in partly leaves again backward through the portal
  // venules to the stent, which the sinusoids' count missed and imaging does not. Without a reversed portal venule the two are the same.)
  r.hepaticFlow = hepFlow * 0.06; r.liverPerfPct = ((arterialIn + portalIn) / eng.baseHepFlow) * 100; r.sinPerfPct = (hepFlow / eng.baseHepFlow) * 100;
  r.portalIn = portalIn * 0.06; r.arterialIn = arterialIn * 0.06; r.splanchnicIn = splIn * 0.06;
  r.shuntFraction = shuntFraction; r.collateralFlows = collateralFlows;
  // The TIPS's and the DIPS's hydraulics (engine stentState: flow, the pressure across the stent, the waist's velocity and each part's share
  // of the drop), null when the stent is not in. The pressure across the stent is its portal end less its hepatic vein end: not the PPG,
  // which is the portal vein less the IVC, and never an HVPG.
  r.tips = eng.stentState ? eng.stentState('TIPS', r.tips || undefined) : null;
  r.dips = eng.stentState ? eng.stentState('DIPS', r.dips || undefined) : null;
  if (r.gradients) { r.gradients.device.TIPS = r.tips ? r.tips.dp : null; r.gradients.device.DIPS = r.dips ? r.dips.dp : null; }
  // (stentFlow: the flow (L/min) through every shunt the HVPG cannot be read beside (topology.js PSG_SHUNTS: the TIPS, the DIPS, the portocaval and mesocaval shunts and the
  // stent-tool stents into a hepatic vein or the cava), null when none is in: the one field a page asks "hide the HVPG, show the PSG" of (engine review H2, his ruling Q2 B, 3 Dec 2026).)
  let sf = null;
  for (let i = 0; i < PSG_SHUNTS.length; i++) if (psgShuntOn(p, PSG_SHUNTS[i])) sf = (sf ?? 0) + Math.max(0, qf(eng, PSG_SHUNTS[i])) * 0.06;
  r.stentFlow = sf;
  r.varix = vx; r.gastricVarix = gx; r.ascites = ax; r.spleen = sp;
  // (Abdominal perfusion pressure (APP; the key is rpp, its first name): the mean arterial pressure less the abdomen's, kidney-cuts.js. A pressure, not the kidney's own perfusion (MAP less the renal vein: metrics.kidney.perf, kidney.js, 8 Dec 2026) or a filtration rate.
  // Both over the breath, as the bar's MAP and the IAP read (full app review ENG-3: this instant's IAP swung the APP by 2 mmHg a breath).)
  r.rpp = hold(eng, 'rpp', vt.map - ax.iap, 1);
  // (The kidney's day, for the kidney card: urine sodium and its split, renin, the day's water in and out, the volume above dry weight. kidney.js kidneyRead.)
  r.kidney = kidneyRead(eng, r.kidney || null);
  // (The blood pressure's three numbers are one reading, the vitals' (vt): systolic, diastolic and mean all come through the same two-breath averaging.
  // The mean was the engine's raw MAPf, one fast stage, beside a systolic and a diastolic averaged over about eight seconds, so in any change of
  // pressure (the Valsalva strain, a bleed, a drug) a tile printed 102/72 (103), a mean outside its own systolic and diastolic: 16 Nov 2026.
  // The resistance below is physics and keeps the raw mean.)
  r.map = vt.map; r.sbp = vt.sbp; r.dbp = vt.dbp; r.co = vt.co; r.hr = eng.hr; r.svr = (map - ra) / Math.max(0.5, vt.co);   // (the cardiac output as the vitals show it, averaged over two breaths: the 2 s filter's `co` swung 3.9 to 5.6 L/min at rest in a healthy liver, and the heart's label and the tiles read this field)
  r.heRisk = he; r.blood = bl; r.bleeding = bleeding;
  r.habr = eng.habr; r.baro = eng.baro; r.splTone = eng.slow.splTone;
  // A liver smaller than a whole one (graft.js): its size and what flows into it by weight, with the spleen's volume. Only then, so every other patient's record is as it was.
  if ((eng.params.liverSize ?? 1) !== 1) {
    r.graft = graftReadings({ size: eng.params.liverSize, portalLmin: (qf(eng, 'PVH_R') + qf(eng, 'PVH_L')) * 0.06, arteryLmin: qf(eng, 'A_HEP') * 0.06, spleenCm: sp.length });
  } else if (r.graft) delete r.graft;
  return r;
}
