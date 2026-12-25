// A state's fingerprint for the ladder, the presenter's data and tables: the pressures from the portal vein to the
// heart, the gradients, the ascites (volume, SAAG, protein, albumin) and the lymph that makes it, the sinusoidal and
// central vein pressures, varices, spleen, flow and shunting.
// The fluid balance (engine.js starling, mL/min): lymphCap, what the lymphatics can carry; lymphOver, the lymph made beyond
// it, which becomes ascites; lymphBack, what the peritoneum takes back; lymphNet, the ascites made (overflow less take-back).
// rih: the resistance inside the liver (mmHg per L/min): each lobe's venules, sinusoids and outflow in series, the
// two lobes in parallel, as the circuit view's liver resistor reads it. (PPG ÷ portal flow also counts the collaterals.)
// The worker builds one for each slide's state (worker-core.js), the presenter one for the live model while a time-lapse plays
// (presenter.js liveFp): both here, so a tile or chart reads the same keys either way.
import { NODES, EDGES } from './topology.js';
import { tenthGap } from '../core/gap.js';
import { EUS_SITES } from './pressure-cuts.js';

const NI = Object.fromEntries(NODES.map((n, i) => [n.id, i]));
const EI = Object.fromEntries(EDGES.map((e, i) => [e.id, i]));
const LOBES = [['PRE_R', 'SIN_RR', 'POST_R_RHV'], ['PRE_L', 'SIN_LL', 'POST_L_LHV']];

// (The lobes' edges and their end nodes as plain indices, so liverRes reads the network with no lookup and no closure.)
const LOBE_K = LOBES.map((ids) => ids.map((id) => EI[id]));
const EDGE_FROM = EDGES.map((ed) => NI[ed.from]), EDGE_TO = EDGES.map((ed) => NI[ed.to]);
const NO_OPTS = {};

// (Whether the EUS needle's hepatic vein can be reached, metrics gradients.eusValid; a metrics record without it, an older one, reads as reachable.)
const eusOk = (m) => m.gradients?.eusValid !== false;
const rihOf = (P, Q) => { if (!(P && Q)) return { rih: null, rihValid: false, rihReason: 'no-network' }; const r = liverResRead(P, Q); return { rih: r.value, rihValid: r.valid, rihReason: r.reason }; };   // alloc-rare: made with the record

/** The flow (mL/s) under which a liver segment's resistance is not read: ΔP over a flow that small is the quotient of two numbers that are mostly the smoothing's noise
 *  (0.05 mL/s, 3 mL/min, under a hundredth of a healthy lobe's flow; a hepatic lobe carries 5 to 20 mL/s). */
export const LIVER_RES_Q_MIN = 0.05;

/** The resistance inside the liver (mmHg per L/min) from the network's pressures and flows (smoothed, in the topology's order), and whether it can be read at all: `{ value, valid, reason }`.
 *  Each segment of a lobe is a passive resistor, so its resistance is its SIGNED pressure drop over its SIGNED flow, ΔP/Q: the same number whichever way the blood runs (audit M2, 20 Dec 2026:
 *  signed ΔP over |Q| made a reversed segment, bleed-72h's PRE_R at ΔP −0.34 mmHg and Q −5.6 mL/s, subtract 0.0 from its lobe's sum; 104 of 565 baked states). A segment with |Q| under
 *  LIVER_RES_Q_MIN, or a drop against its flow (a transient while the smoothed means disagree), has no resistance to read: its lobe is unavailable, and so is the composite (`valid` false, `value` null,
 *  `reason` 'flow-too-low', 'flow-against-gradient' or 'no-pressure-drop'), never floored to a number. The composite is an illustrative series-parallel index (each lobe's three segments in series, the two lobes in parallel,
 *  as the circuit view draws them), not a measured quantity: the collaterals and the stent are not in it. A healthy liver's number is what the |Q| form gave (every segment concordant and well above the floor). */
export function liverResRead(P, Q) {
  let g = 0, reason = null;
  for (let l = 0; l < LOBE_K.length; l++) {
    const ks = LOBE_K[l];
    let s = 0;
    for (let j = 0; j < ks.length; j++) {
      const k = ks[j], dp = P[EDGE_FROM[k]] - P[EDGE_TO[k]], q = Q[k];
      if (!(Math.abs(q) >= LIVER_RES_Q_MIN)) { reason = 'flow-too-low'; continue; }
      if (dp * q < 0) { reason = reason || 'flow-against-gradient'; continue; }
      s += dp / (q * 0.06);
    }
    if (reason) break;
    // (s is 0 only for a lobe with no drop at all: an infinite conductance is no reading either)
    if (!(s > 0)) { reason = 'no-pressure-drop'; break; }
    g += 1 / s;
  }
  return reason ? { value: null, valid: false, reason } : { value: 1 / g, valid: true, reason: null };   // alloc-rare: made with the record
}
/** The resistance inside the liver (mmHg per L/min), or null when it cannot be read (liverResRead says why). */
export function liverRes(P, Q) { return liverResRead(P, Q).value; }

// (The stent readings that are a card's own, beside the geometry thread's tipsFlow, tipsDp, tipsVw, tipsFric and tipsLocal (mmHg): null for a stent that is not in.)
const stentTiles = (k, t) => ({
  [`${k}Bench`]: t ? t.bench : null, [`${k}Vel`]: t ? t.vPeak : null, [`${k}Lumen`]: t ? t.dWaist : null,
  [`${k}Stn`]: t ? t.end : null, [`${k}Red`]: t ? t.red : null, [`${k}StnSite`]: t ? t.site : null,   // (its end stenosis and where, and its deliberate waist: whose jet each Doppler gate reads, stent-geom.js gateKindsOf)
  [`${k}D`]: t ? t.d : null,   // (its open diameter in mm: the range its peak velocity is read against follows it, stent-geom.js stentBand)
  // (and the rest of its geometry at that moment, cm: a card pinned to the slide draws the stent the numbers came from, never the live params' next one)
  [`${k}Len`]: t ? t.geom.len : null, [`${k}WaistLen`]: t ? t.geom.waist : null, [`${k}Trans`]: t ? t.geom.trans : null, [`${k}Resid`]: t ? t.resid : null,
  // (The stent cards' own: the three Doppler points as the scanner reads them, and the drop's four parts: tract, wall friction, the two ends, the narrowing's jet.)
  [`${k}G0`]: t ? t.peaks[0] : null, [`${k}G1`]: t ? t.peaks[1] : null, [`${k}G2`]: t ? t.peaks[2] : null,
  [`${k}Tract`]: t ? t.parts.tract : null, [`${k}Wall`]: t ? t.parts.wall : null, [`${k}Ends`]: t ? t.parts.entry : null, [`${k}Jet`]: t ? t.parts.jet + t.parts.inlet : null,
  [`${k}LocalPct`]: t && t.dp > 0.05 ? (100 * (t.parts.entry + t.parts.jet + t.parts.inlet)) / t.dp : t ? 0 : null,
  ...(k === 'dips' ? { dipsFlow: t ? t.flow : null, dipsDp: t ? t.dp : null } : null),
});
/** The fingerprint of model metrics `m` (computeMetrics). `P`, `Q`, `D`: the network as it stood (pressures and flows smoothed,
 *  diameters, in the topology's order), kept as the fingerprint's `at`, so a slide's callouts and figure labels read its numbers as the
 *  tiles do: the same on every screen (`copy`: as copies, for arrays the engine goes on writing). `params`: the patient's settings
 *  (albumin, clot). `fluid`: the engine's starling(); only the engine side has it, and without it the lymph's overflow, take-back and
 *  net are left out (undefined, not null: tool-fluid.js reads a null as 0 and would pin the card to nothing), so the fluid card follows
 *  the live frames. */
export function fingerprintOf(m, { P = null, Q = null, D = null, copy = false, params = null, fluid = null } = NO_OPTS) {
  const a = m.ascites;
  // (The network as it stood, kept by the record. alloc-rare below: it is made with the record.)
  // alloc-rare: made with the record: one per slide state in the worker, in the presenter only while a time-lapse plays, polled every 150 ms
  const at = P && Q && D ? (copy ? { P: Float32Array.from(P), Q: Float32Array.from(Q), D } : { P, Q, D }) : null;
  // alloc-rare: a state's fingerprint is a new record by design (callers keep it, e.g. cath.fp): one per slide state in the worker, in the presenter only while a time-lapse or what-if plays, polled every 150 ms (wait(150)), never per frame
  return {
    pv: m.pv, whvp: m.whvp, fhvp: m.fhvp, hvpg: tenthGap(m.whvp, m.fhvp, m.hvpg), ra: m.vitals?.ra ?? m.ra, ivc: m.ivc, ppg: tenthGap(m.pv, m.ivc, m.ppg),
    // The EUS-PPG: the left portal vein less the left hepatic vein, null (never a number, never a zero) when metrics says the needle's hepatic vein is shut (gradients.eusValid false: audit H3,
    // 20 Dec 2026; the subtraction of the two raw site pressures went on printing 1.9 behind a shut left vein and 0.3 in Budd-Chiari). eusValid, eusReason ('left-hepatic-vein-shut') and eusSite say so
    // for a page that must suppress the bracket and explain why; a valid zero is a number and eusValid true. lpv and lhv stay the two sites' pressures (a reader that only plots them keeps working;
    // one that prints a difference of them checks eusValid first).
    eus: P && eusOk(m) ? tenthGap(P[NI[EUS_SITES.portal]], P[NI[EUS_SITES.hepatic]], P[NI[EUS_SITES.portal]] - P[NI[EUS_SITES.hepatic]]) : null,
    eusValid: eusOk(m), eusReason: m.gradients?.eusReason ?? null, eusSite: EUS_SITES,
    lpv: P ? P[NI[EUS_SITES.portal]] : null, lhv: P ? P[NI[EUS_SITES.hepatic]] : null,   // (the EUS needle's two veins: the readings the EUS-PPG takes)
    // (The SAAG as the screen shows it: the serum albumin less the fluid's, each as printed, as the pressure gradients above: a room that subtracts 4.0 and 2.5 reads 1.5, never the model's 1.4.
    //  Owner, 21 Dec 2026. Without the patient's settings there is no serum albumin to print, and it is the model's own.)
    asc: a.volume, saag: tenthGap(params?.albumin, a.albumin, a.saag), tp: a.totalProtein, aalb: a.albumin, salb: params?.albumin, sigma: a.lymphSigma, lymphProt: a.lymphProt, hepLymph: a.hepLymph, splLymph: a.splLymph,
    sin: P ? P[NI.SIN_R] : null, cv: P ? P[NI.CV_R] : null, int: P ? P[NI.INT] : null, varix: m.varix.d, redWale: m.varix.redWale === true, varixAir: m.varix.air, wall: m.varix.ratioShown, gv: m.gastricVarix.d, spleen: m.spleen.length, plt: m.spleen.platelets,
    pvFlow: m.pvFlowMean, shunt: m.shuntFraction, he: m.heRisk?.index, liver: m.liverPerfPct, lsm: m.lsm, hvCongest: m.hvCongest ?? null, stentFlow: m.stentFlow ?? null, scar: m.scar, ssm: m.ssm, pvVel: m.pvVelMean, map: m.map, sbp: m.sbp, dbp: m.dbp, rpp: m.rpp, iap: a.iap, hr: m.hr, hb: m.blood?.hb, hbTo: m.blood?.hbSettled, co: m.co, bv: m.blood?.volume,
    // The kidney's day as a slide's data card reads it (metrics.kidney, kidney.js kidneyRead; null before the kidney starts): the urine sodium (mmol/day, the kidney's own plus
    // the diuretic's), renin (× the healthy patient's), the renal perfusion pressure (mmHg: the renal artery's mean less the renal vein, not the abdominal perfusion pressure rpp)
    // and the renal blood flow (L/min). The Tests > Kidney card reads the same numbers from the same record, so a tile and the card agree.
    una: m.kidney?.una ?? null, renin: m.kidney?.renin ?? null, renalPerf: m.kidney?.perf ?? null, rbf: m.kidney?.rbf ?? null,
    // Whether the HVPG could be taken at all (metrics hvpgValid, engine hvpgTrue): false, with hvpgReason ('vein-occluded', 'no-accessible-hepatic-vein'),
    // when no catheter reaches a hepatic vein (Budd–Chiari), so a page prints no number for hvpg, whvp or fhvp; hvpgCaveat 'ostial-narrowing' when the vein
    // read is narrowed at its ostium; hvpgVein the vein the pair was read in. A page reads these and never decides validity from the parameters itself.
    hvpgValid: m.hvpgValid !== false, hvpgReason: m.hvpgReason ?? null, hvpgCaveat: m.hvpgCaveat ?? null, hvpgVein: m.hvpgVein ?? 'R',
    // The catheter study's verdict (metrics measured, 18 Dec 2026): wedgeValid false with wedgeReason 'vein-to-vein-communication' while the balloon has not been re-wedged past a
    // hepatic vein-to-vein branch (no HVPG is reported then); venogram 'contained' or 'escapes' (null: no wedged injection). hvpgValid above is untouched: it is the Budd-Chiari rule.
    wedgeValid: m.measured?.valid !== false, wedgeReason: m.measured?.reason ?? null, venogram: m.measured?.venogram ?? null,
    // (What that leaking wedge reads, falsely low (metrics whvpLeak, hvpgLeak): only on a state whose wedge leaks, so no other state carries the keys.)
    ...(m.measured?.whvpLeak != null ? { whvpLeak: m.measured.whvpLeak, hvpgLeak: m.measured.hvpgLeak } : null),
    svr: m.svr, spl: m.splanchnicIn,   // (the systemic vascular resistance, (MAP − RA) ÷ CO in mmHg·min/L, and the splanchnic arterial inflow in L/min: the change-from-healthy chart, tool-shift.js)
    // (rihValid and rihReason: false and 'flow-too-low' or 'flow-against-gradient' when a segment of a lobe carries too little flow, or runs against its drop, for a resistance to be read: then rih is null and a page prints no number. liverResRead.)
    ...rihOf(P, Q),
    // The TIPS (metrics tips, engine stentState): its flow (L/min), the pressure across it (mmHg, portal end less hepatic vein end), the waist's
    // mean velocity (cm/s), and the drop its friction (tract and wall) and its local losses (entrance, exit, the waist's jet and inlet) take. null without one.
    tipsFlow: m.tips ? m.tips.flow : null, tipsDp: m.tips ? m.tips.dp : null, tipsVw: m.tips ? m.tips.vWaist : null,
    tipsFric: m.tips ? m.tips.parts.tract + m.tips.parts.wall : null, tipsLocal: m.tips ? m.tips.parts.entry + m.tips.parts.jet + m.tips.parts.inlet : null,
    // The stents as a card or tile reads them (the stent cards, src/ui/tool-stent.js): the highest of the three Doppler points (cm/s, the Doppler card's
    // own reads), the narrowest lumen (mm) and the local losses' share of the pressure across it (%), for the TIPS and for the DIPS.
    ...stentTiles('tips', m.tips), ...stentTiles('dips', m.dips),
    lymphCap: a.lymphCap, lymphOver: fluid?.excess, lymphBack: fluid ? fluid.bulk + fluid.water : undefined, lymphNet: fluid?.net,
    clot: +params?.thrombus?.PV_TRUNK || 0,
    at };
}
