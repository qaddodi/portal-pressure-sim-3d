// Pressure natriuresis and neurohormonal signals determine urinary sodium.
// Sodium balance changes extracellular fluid. Starling filtration and the
// oncotic partition move fluid between plasma, interstitium and ascites.
// Kidney state and the volume and albumin ledgers live in slow.kid.
import { albuminStart, albuminSync, albuminTap, albuminGive, albuminBleed, albuminLedger, albuminAscites } from './albumin.js';
import { EDGES } from './topology.js';
import { REFILL_TAU_S } from './hb-refill.js';

// Provenance and calibration targets are recorded by symbol in validation/parameters.json.
// Plasma and interstitium equilibrate over REFILL_TAU_S (10 hours).
export const KID = Object.freeze({ kRen: 0.45, uMax: 1000, kE: 14, kS0: 0.0025, kS: 1.3, sThr: 12, nS: 2.3, kH: 0.0083, kB: 0.0151, sA: 4, capP: 3.83, betaRenin: 0.65, Dmax: 308, sR: 30, vD: 5000, dFloor: 0, tauH: 35, naIn: 88, naLoss: 10, na: 140, u0: 78, toneKnee: 5, toneMax: 10,
  vpShare: 0.25, gProx: 0, cPool: 0, vDil: 0, kPoolSym: 0, gTap: 8, gInfusion: 20, viDry: 3000, tauEx: 10 / 24 });
const kidOf = (e) => (e.K && e.K.KID) || KID;
// (viDry, mL: an interstitium this far below its start is dry, its tissue pressure low and stiff (Guyton's interstitial compliance), so what the
// belly or the kidney takes beyond it comes from the plasma: the plasma's share rises to 1 there. Without it a growing posthepatic ascites drew
// the interstitium 545 L below zero over 180 days, the books closed and the body did not exist. Provisional, not fitted.)

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const Hof = (e) => clamp((1 - e.slow.splTone) / 0.45, 0, 1);
/** Diagnostic arterial filling relative to the healthy reference. */
export const eabvOf = (e) => (REF ? e.MAPf / REF.map : 1);
// The renal vein pressure the kidney reads: the renal veins' own, with the drop their flow makes into the cava taken at the flow they would carry unnarrowed
// (Q/G x renalToneOf). Narrowing the renal arterioles lowers the flow and so the renal vein pressure, and read raw that made the
// narrowing natriuretic, its own perfusion pressure rising (decompensated: renal vein 11.5 to 9.8 mmHg, ascites 2.06 to 1.73 L; the propranolol HVPG fall
// fading at 3 months and the treated Budd-Chiari belly drying, 8 Dec 2026). At tone 1, every patient before, it is the renal veins' own mean.
// C5 and custom shunts enter LRV. C6 and the distal splenorenal shunt enter
// upstream at LRV_S. Their pressure is already in P[LRV]. Only the renal
// share of the forward outflow through LRV_IVC passed the renal arterioles.
const leftBypass = EDGES.flatMap((edge, i) =>
  (edge.to === 'LRV' || edge.to === 'LRV_S') && (edge.kind === 'shunt' || edge.kind === 'collateral') ? [i] : []);
const prvOf = (e) => {
  const t = renalToneOf(e), v = 0.5 * (e.P[e.ni.LRV] + e.P[e.ni.RRV]);
  if (t === 1) return v;
  const l = e.ei.LRV_IVC, r = e.ei.RRV_IVC;
  let bypass = 0;
  for (const i of leftBypass) bypass += e.Q[i];
  // Caval backflow did not cross the renal arterioles. Keep the measured
  // pressure on both sides, including when an outlet has zero conductance.
  const q = Math.max(0, e.Q[l]);
  const left = e.G[l] > 0 ? (q - clamp(bypass, 0, q)) / e.G[l] : 0;
  const right = e.G[r] > 0 ? Math.max(0, e.Q[r]) / e.G[r] : 0;
  return v + (t - 1) * 0.5 * (left + right);
};
// The hepatorenal reflex (fork E, 6 Dec 2026): a raised SINUSOIDAL pressure drives renal sympathetic sodium retention on its own, which a
// presinusoidal block does not. Dogs with biliary cirrhosis whose intrahepatic pressure was kept normal by a side-to-side portacaval shunt did not
// retain sodium or form ascites, and did once the shunt closed (Unikowsky, Wexler & Levy, J Clin Invest 1983 72:1594, n 13: grade D, animal);
// occluding a TIPS in 20 patients raised the portal pressure and cut renal blood flow 43.5 % (289 to 155) with MAP, RA and the hormones unchanged
// (Jalan et al., Gut 1997 40:664: grade C, renal blood flow, not sodium). So schistosomiasis, PSVD and a portal vein clot (sinusoids near normal)
// keep their sodium, and cirrhosis and a blocked hepatic outflow retain it. S = max(0, G − G0), G the gradient below, P_sin the sinusoids'
// mean (0.6 right, 0.4 left, as starling() weighs the lobes), G0 the healthy patient's; it rises at once and falls with tauH as the drive does (a TIPS lowers the
// sinusoidal pressure at once, the natriuresis follows over weeks: Quiroga 1995). kS, sThr and tauH were refit by hand probes on 7 Dec 2026 (validation/parameters.json KID.kS).
export const psinOf = (e) => 0.6 * e.P[e.ni.SIN_R] + 0.4 * e.P[e.ni.SIN_L];
// (What the drive reads is the sinusoids' pressure ABOVE the free hepatic venous pressure, the gradient the HVPG measures: the cava where the hepatic
// veins open, ivcAtHepaticVeins, the reference the engine's PPG takes (its HVPG reads the free hepatic vein itself, which sits at it in a patent vein).
// Ascites does not form under an HVPG of about 10 to 12 (Ripoll 2007, Gastroenterology 133:481) and a
// TIPS that brings the gradient under it clears the ascites over weeks (Quiroga 1995). Read as the absolute sinusoidal pressure (7 Dec 2026, before this),
// the drive answered its own retention: the fluid kept raised the right atrium and the cava (RA 10 to 19 after a TIPS), the sinusoids rose with them and
// read as portal hypertension, so a TIPS without diuretics never cleared the ascites, and a tense belly's pressure on the sinusoids needed a share taken
// off by hand. The gradient carries neither: the cava and the belly's pressure reach both ends. A congested liver (right heart failure) has a raised
// sinusoidal pressure but no gradient; its kidney retains through the heart's own terms (a falling output and an atrium whose natriuresis is
// spent, sA). Budd-Chiari and SOS block the outflow above the sinusoids: their gradient is high, as their HVPG would be.)
// (The belly's standing pressure does NOT reach both ends equally: the liver's tissue takes it whole ('liv') and the hepatic vein outlets only through
// the frame ('dia', diaExt). Read raw, the gradient rose with the ascites the drive itself made (14.7 to 17.3 mmHg at cirrhosis 0.67 as the belly went
// 5 to 14.9), the kidney kept more, the belly filled more, and past cirrhosis 0.66 the loop ran away: no ascites and RA 5.1 at 0.65, 7.6 L and RA 15.7 at
// 0.675 (stress sweep, 7 Dec 2026). Patients' gradient does not follow the belly: 7.7 L drained left the HVPG at 18.0 +/- 1.0 (Ruiz-del-Arbol 1997,
// Table 2). So the drive reads the gradient net of that step, the 'liv' minus 'dia' outside pressures (0.32 of the standing pressure above rest), and the
// slope past the threshold is kS 0.4 (0.6 still jumped 3.5 L between 0.70 and 0.725; Mohammad's card "Reopen, make it a ramp", 7 Dec 2026).)
export const bellyStepOf = (e) => { const s = e._iapStillDev ?? 0; return Math.max(0, s - e.diaExt(s, s)); };
export const sinGradOf = (e) => psinOf(e) - e.ivcAtHepaticVeins(e.P, e.iap) - bellyStepOf(e);
// The splanchnic venous pool (fork G, volume foundation, 6 Dec 2026). Today the engine holds only stressed volume and its splanchnic bed is small and
// stiff (about 30 mL/mmHg before the liver, against 0.7 to 1 mL/mmHg/kg, 50 to 70 mL/mmHg, in man: Greenway & Lister 1974; Gelman 2008), so every mL
// the kidney keeps lifts the portal and sinusoidal pressures and leaks to the belly. The pool is the splanchnic veins' capacitance the nodes lack, and
// the unstressed volume the chronic vasodilation adds to it (the venous side of the splanchnic vasodilation; Henriksen: central and arterial blood
// volume low, non-central volume high, in decompensated cirrhosis). Pool = cPool·(1 + H)·max(0, P_spl − P_spl0) + vDil·H − kPoolSym·(baro − 1),
// P_spl the portal confluence's pressure referenced to the healthy patient (0 at healthy rest: the healthy patient is unchanged). The pool's blood
// is counted in bloodVolume (blood.pool) and leaves and rejoins the stressed volume through the systemic veins, as RESERVOIR's does.
export const psplOf = (e) => e.P[e.ni.CONF];
/** The pool's equilibrium for the present pressures and drive, mL. */
export function poolTarget(e, H) {
  if (!REF) return 0;
  const KID = kidOf(e);
  return Math.max(0, KID.cPool * (1 + H) * Math.max(0, psplOf(e) - REF.pspl) + KID.vDil * H - KID.kPoolSym * ((e.baroMap ?? e.baro) - 1));
}

let REF = null, building = false;
/** Healthy references from the settled circulation before the renal ledger starts. */
function refs(Ctor) {
  if (REF) return REF;
  building = true;
  try {
    const h = new Ctor();
    h.loadPreset('healthy');
    const prv = prvOf(h);
    REF = { map: h.MAPf, set: h.mapSetOf(), rpp: h.MAPf - prv, prv, ra: h.raFill(), grad: sinGradOf(h), pspl: psplOf(h) };
    return REF;
  } finally { building = false; }
}

/** Plasma volume, mL: the blood volume less its red cells. */
const plasmaOf = (e) => e.bloodVolume() * (1 - e.hctEq());

/** Starts the kidney on a patient at rest (end of loadPreset). */
export function kidneyStart(e) {
  if (building) return;   // (the reference patient refs() loads has no kidney)
  const r = refs(e.constructor), KID = kidOf(e);
  const vp = plasmaOf(e);
  e.slow.kid = {
    H: Hof(e), S: Math.max(0, sinGradOf(e) - r.grad), vp0: vp, bv0: e.bloodVolume(), dVp: 0, vi: 0, asc0: e.slow.ascites, ecf: 0, out: 0,   // volumes, mL (vi, ecf, out: changes since the start)
    una: KID.u0, d: 0, n: 0, ascLast: e.slow.ascites,
    // The boundary flows, each counted where it crosses the body's edge (never from the pools): sodium in the diet, in the urine and lost otherwise, as the
    // water that goes with it (mL of extracellular fluid at the plasma's sodium); fluid infused (saline at 154 mmol/L is 1.1 mL of extracellular fluid per mL);
    // blood lost to a bleed; and refill, mL moved from the interstitium to the blood by the engine's own refill (a transfer, not a flow). The blood is the
    // engine's blood volume, red cells and plasma: its red cell mass grows by the marrow without a volume of its own, so only the volume is booked.
    take: 0, urine: 0, insens: 0, inf: 0, bled: 0, refill: 0,
  };
  albuminStart(e, e.slow.kid);   // (albumin as grams in plasma, interstitium and peritoneum: albumin.js)
}

/** Starts the kidney if it has not started: an engine that never loaded a preset, a snapshot from before the kidney. */
export function kidneyEnsure(e) {
  if (building) return;
  if (!e.slow.kid) kidneyStart(e);
  // A saved patient brings its own fluid and protein history, but the
  // healthy reference is local to this worker. Never restart those books.
  else if (!REF) refs(e.constructor);
}

/** The natriuretic signal and its terms. */
export function kidneyTerms(e, k = e.slow.kid) {
  const KID = kidOf(e), r = REF ?? refs(e.constructor);
  const H = k?.H ?? Hof(e), S = k?.S ?? Math.max(0, sinGradOf(e) - r.grad), prv = prvOf(e);
  // Cap the renal venous contribution to the chronic pressure response. Diuretic
  // delivery uses the full perfusion gradient. The reference follows endogenous
  // vasodilation and is independent of the pressure measured under therapy.
  const effectiveRpp = Math.max(1, e.MAPf - Math.min(prv, r.prv + KID.capP));
  const rppSet = Math.max(1, r.rpp + e.mapSetOf() - r.set);
  const pressure = KID.kE * Math.log(effectiveRpp / rppSet);
  const beta1 = e._drug?.b1 ?? 0;
  // (The hepatorenal drive past its threshold: sThr mmHg of sinusoid-to-cava gradient above the healthy patient's (3.5), a gradient of 15.5, past the
  // never-decompensated CSPH patients' (HVPG 14.7, no ascites: Villanueva 2016 Table 2) and under the decompensated patient's (16.9), then kS per mmHg up to nS. Under it the slope kS0 holds.)
  const sDrive = (KID.kS0 ?? 0) * S + Math.min(KID.nS ?? Infinity, (KID.kS ?? 0) * Math.max(0, S - (KID.sThr ?? 0)));
  // A beta-blocker's renal share (DRUGS[k].renin, else its beta-1 share): propranolol 0, since Bañares 2002 (Table 3) saw its urinary sodium,
  // plasma volume, GFR and renin unchanged at 11 weeks (Mohammad's card, 7 Dec 2026); carvedilol keeps its beta-1 share.
  const renal = e._drug?.renin ?? beta1;
  const h = pressure - KID.kH * H - sDrive + KID.betaRenin * renal;
  const b = -KID.kB * (1 - beta1) * ((e.baroMap ?? e.baro) - 1);
  // The natriuretic response to stretch is limited in congestive failure.
  // (Untreated at cirrhosis 100 % this term is what closes the balance, at a transmural RA of about 10.5: why the atrium reads 10 to 13 there.
  // Kept by Mohammad's ruling, 10 Dec 2026; the arithmetic and the laws tried are in literature/notes/untreated-ra-overflow.md.)
  const a = Math.tanh((e.raFill() - r.ra) / KID.sA);
  return { h, b, a, N: h + b + a, rpp: e.MAPf - prv, prv };
}

/** The renal arterioles' resistance over the healthy patient's: the kidney's retaining drive (the day's, slow.kid.drive) narrows them, kRen per unit, so the renal flow
 *  falls as cirrhosis decompensates instead of rising with the hyperdynamic output (Mohammad's card "Constrict with the kidney's drive", 8 Dec 2026; Baldus 1964:
 *  1,102 mL/min with no or responsive ascites, 439 with refractory ascites; Maroto 1994: resistive index 0.64, 0.67 with ascites, 0.74 in kidney failure).
 *  Bounded (11 Dec 2026, a severe IVC web: 85 % stenosis held 800 mL). The drive is not: with the output at 0.14 L/min and the arterial mean at 15 mmHg on the patient's first day it read
 *  44 (the log of the retaining signal, -N), and exp(0.45 x 44) is 4e8 times the healthy resistance, which kidney.js prvOf multiplies by the renal veins' own pressure drop (a few thousandths
 *  of a mmHg, the sign of the last solve) to give the renal vein pressure: -280,000 mmHg on the next sub-step, a renal perfusion pressure of +280,000, a natriuresis at its ceiling for a day,
 *  1.2 L of the 5 L of blood excreted, and the loop kept on until the blood volume was -29 L and the right atrium -190 mmHg. A renal arteriole narrows by a bounded amount (Baldus's refractory
 *  patients, the model's own ceiling so far, are 2.5 times; Budd-Chiari reaches 4.0): exact up to toneKnee (5, above every state the engine's checks reach), then eased (C1) toward
 *  toneMax (10), never past it. A bound, not a fit: no source gives the ceiling of a renal arteriole in cirrhosis, and the hemorrhagic-shock measurements (Jakschik 1974, intrarenal vessels
 *  narrowed 70 % in diameter) say it is high, so it is set high. */
export const renalToneOf = (e) => {
  const d = e.slow?.kid?.drive, KID = kidOf(e);
  return typeof d === 'number' && !Number.isNaN(d) ? softCap(Math.exp(KID.kRen * Math.max(0, d)), KID.toneKnee, KID.toneMax) : 1;
};

/** x left as it is up to `knee`, then eased (C1) toward `max`, which it never passes (boundRenin's shape). A value that is not a finite number below `max` reads `max`. */
const softCap = (x, knee, max) => (x <= knee ? x : knee + (max - knee) * (1 - Math.exp(-(Number.isFinite(x) ? x - knee : Infinity) / (max - knee))));

/** Urinary sodium, mmol/day. */
export function kidneyUna(e) {
  const k = e.slow.kid, t = kidneyTerms(e, k), KID = kidOf(e);
  // (The diuretic acts distally, on a share of the sodium delivered past the proximal tubule; that delivery falls with renal perfusion (sR) and with
  // proximal retention (gProx per unit of N below 0), so a refractory patient's response collapses (EASL 2010). gProx 0 is the earlier law.)
  // (The regimen is titrated to the belly, as the guidelines direct: stepped up while ascites is there, cut to the least that keeps it away once it
  // has gone (EASL 2018, AASLD 2021). So the natriuresis it adds scales with the ascites, V/(V + vD): a full dose on a tense belly, less on a dry
  // one, never under the maintenance dose dFloor that keeps a tapped responder's belly from refilling, and the treated patient settles with a
  // little ascites instead of being dried to a falling pressure.)
  const V = e.slow.ascites, titr = KID.vD > 0 ? Math.max(KID.dFloor ?? 0, V / (V + KID.vD)) : 1;
  // (The diuretic's exponential in the renal perfusion pressure had no ceiling either: a perfusion pressure of 15,946 mmHg, from a belly set from outside and booked as plasma lost
  // (validation/lib.mjs, tips.pv.3d.quiroga), gave 7.6e+231 mmol/day and a blood volume of -4e+231 mL. It is bounded as the kidney's own natriuresis is, at uMax: left as it was
  // up to half of it (every state the engine's checks reach), then easing toward uMax, never past it (re-audit 10 Dec 2026, A2b). A bound, not a fit.)
  const dRaw = e.params.diuretics ? titr * KID.Dmax * Math.exp((t.rpp - REF.rpp) / KID.sR) * Math.exp(KID.gProx * Math.min(0, t.N)) : 0;
  const d = softCap(dRaw, KID.uMax / 2, KID.uMax);
  // (The kidney's natriuresis saturates at uMax mmol/day: an unbounded exponential let a stretched atrium (right heart failure, RA 18) excrete
  // tens of thousands of mmol a day, emptied the plasma in five days and turned the engine to NaN (fork H, 6 Dec 2026). Healthy people excrete
  // intakes up to about 1,500 mmol/day in balance (Luft 1979, Circulation 60:697, salt loading; from memory, grade C), so uMax 1,000 is a bound, not a fit.)
  const x = KID.u0 * Math.exp(t.N), una = KID.uMax * x / (KID.uMax + x - KID.u0);
  return { una: una + d, d, N: t.N, rpp: t.rpp, prv: t.prv, drive: -(t.h + t.b) };
}

/** Renin relative to the healthy patient's: e^−N (the drive the kidney retains sodium on), bounded for the readout.
 *  (Unbounded, e^−N reached 1e27 when the renal perfusion pressure floors at 1 mmHg and 147 in the Budd-Chiari preset at day 0. Plasma renin
 *  activity in the sickest group measured, patients who went on to circulatory dysfunction after paracentesis, was 28.8 ± 19.0 ng/mL/h against
 *  1.35 ± 0.94 in healthy people on a low-sodium diet (Ruiz-del-Arbol 1997, literature/pdf/ruizdelarbol1997.txt:202, :136-138): about 21 times,
 *  35 at one SD above. So the readout follows e^−N exactly up to RENIN_KNEE (25), then eases (C1) toward RENIN_MAX (50) and never passes it.
 *  It is a readout only: nothing in the engine reads it, N itself is not touched.) */
export const RENIN_KNEE = 25, RENIN_MAX = 50;
export const boundRenin = (x) => x <= RENIN_KNEE ? x : RENIN_KNEE + (RENIN_MAX - RENIN_KNEE) * (1 - Math.exp(-(x - RENIN_KNEE) / (RENIN_MAX - RENIN_KNEE)));
export const kidneyRenin = (e) => (e.slow.kid ? boundRenin(Math.exp(-kidneyTerms(e).N)) : 1);

/** One day step (or a fraction), after the engine's ascites update. The ascites moved since the last step (by the day's Starling balance or the
 *  live steps' trickle; a tap is booked by kidneyTap) is what the plasma and interstitium gave. */
export function kidneyDay(e, days, partitionDays = days) {
  const k = e.slow.kid;
  if (!k || !(days > 0)) return;
  const KID = kidOf(e);
  const dA = e.slow.ascites - k.ascLast; k.ascLast = e.slow.ascites;
  const Hn = Hof(e);
  k.H = Hn >= k.H ? Hn : Hn + (k.H - Hn) * Math.exp(-days / KID.tauH);
  const Sn = Math.max(0, sinGradOf(e) - REF.grad), S0 = k.S ?? Sn;
  k.S = Sn >= S0 ? Sn : Sn + (S0 - Sn) * Math.exp(-days / KID.tauH);
  { // (the splanchnic pool, fork G: relaxes to its equilibrium within the day; the blood moves between the stressed veins and the pool, the total kept)
    const want = poolTarget(e, k.H), was = e.blood.pool || 0, dv = want - was;
    if (Math.abs(dv) > 0.01) { for (const id of ['UPPV', 'LOWV']) e.shiftVolume(id, -dv / 2); e.blood.pool = was + dv; }
  }
  const u = kidneyUna(e);
  k.una = u.una; k.d = u.d; k.n = u.N;
  // (the day's renal perfusion, its two ends from the same reading: the arterial mean the kidney reads (MAPf) and the renal vein, kidneyRead's perf)
  k.rpp = u.rpp; k.prv = u.prv;
  // (the day's retaining drive, the natriuretic signal less the atrial stretch's answer: what the renin shows and what narrows the renal arterioles, renalToneOf)
  k.drive = u.drive;
  const dE = (KID.naIn - KID.naLoss - u.una) / KID.na * 1000 * days;
  k.take += KID.naIn / KID.na * 1000 * days; k.urine += u.una / KID.na * 1000 * days; k.insens += KID.naLoss / KID.na * 1000 * days;
  // The kidney's balance enters the plasma (absorbed and excreted through it); what the belly formed left the plasma. Then the plasma and the
  // interstitium relax toward their oncotic partition (plasma share 0.25·albumin/4 of the excess; of a deficit past viDry, the plasma's) with tauEx.
  let dP = dE - dA;
  const base = KID.vpShare * clamp(e.params.albumin / 4.0, 0, 1.25);
  const tot = k.dVp + dP + k.vi, dry = clamp(-k.vi / KID.viDry, 0, 1);
  const share = tot < 0 ? base + (1 - base) * dry : base;
  const partition = (share * tot - (k.dVp + dP)) * (1 - Math.exp(-partitionDays / KID.tauEx));
  dP += partitionDays < days ? Math.min(partition, Math.max(0, k.vi + KID.viDry)) : partition;
  e.addVolume(dP, 0, true, 'renal');
  k.dVp += dP; k.vi += dE - dA - dP; k.ecf += dE;
  albuminSync(e, k);   // (the grams moved with the belly's fluxes in albuminStep, from ascitesProtein; here the concentrations follow the day's volumes)
}

/** A tap of `removed` mL: the fluid leaves the body with its albumin; with albumin, KID.gTap grams per litre are given. Replaces the PICD rule. */
export function kidneyTap(e, removed, ascAlbBefore, vBefore, albumin) {
  const k = e.slow.kid;
  if (!k) return;
  k.out += removed; k.ascLast -= removed;
  albuminTap(e, k, removed, vBefore, albumin ? kidOf(e).gTap * removed / 1000 : 0);
}

/** The belly's fluid set to `V1` mL from outside (engine.js setAscites): the fluid arrives with the patient, it is not plasma the belly took, so the books start where it is
 *  (ascLast and asc0 move with it) and its albumin comes at the concentration the fluid has (the pools' total m0 moves with it). */
export function kidneyAscites(e, V1, inAlb, inGlob) {
  const k = e.slow.kid;
  if (!k) return;
  const add = V1 - e.slow.ascites;
  k.ascLast += add; k.asc0 += add;
  albuminAscites(e, k, V1, inAlb, inGlob);
}

/** Albumin given, grams. */
export function kidneyAlbumin(e, g) {
  if (!e.slow.kid) return;
  albuminGive(e, e.slow.kid, g);
}

/** Moves `mv` mL from the interstitium into the blood (a negative `mv`: the other way): the engine's transcapillary refill and a pregnancy's plasma. A
 *  transfer inside the body: the blood gains what the interstitium gives. (Before this the engine's refill made plasma from nowhere: +909 mL
 *  within a day of a 1 L bleed, independent QA 6 Dec 2026.) */
export function kidneyTransfer(e, mv) {
  const k = e.slow.kid;
  if (!k) return;
  k.vi -= mv; k.refill += mv;
}

// Acute systemic exchange after IV albumin. Different from local gut/liver
// filtration (engine.starling) and the slow whole-body volume partition.
// Whole-body Kf in mL/min/mmHg (PMID 36088359, dialysis model sensitivity).
// Sigma borrows the gut estimate. Fast tissue compliance approximates the
// 600–800 mL expansion that raises pressure from between −4 and −2 mmHg to zero.
// This is a net flux approximation, not sustained reversed filtration.
// Interstitial return includes lymph (PMIDs 20200043, 37156370).
const ACUTE = Object.freeze({ Kf: 6, sigma: 0.9, compliance: 700 / 3 });

// Colloid osmotic pressure, mmHg. Albumin and globulin in g/dL, the
// corrected protein equation (PMID 7324049). Use mass before display limits.
function cop(a, g) {
  const c = a + g;
  return a * (2.8 + 0.18 * c + 0.012 * c * c) + g * (0.9 + 0.12 * c + 0.004 * c * c);
}

function peripheralPressure(e, w) {
  // A resistance-divider proxy for systemic capillary pressure. Assume
  // nine tenths of the arteriovenous drop is upstream of the capillaries.
  const P = e.pulsing() && e.Pf ? e.Pf : e.P;
  const vein = w * P[e.ni.UPPV] + (1 - w) * P[e.ni.LOWV];
  return 0.9 * vein + 0.1 * P[e.ni.AO];
}

// Start with the pressures before the first drop, even when multiple bags
// run together. All running state belongs to the saved kidney, in plain data.
export function startColloid(e) {
  const k = e.slow.kid;
  if (!k?.alb) return;
  if (!k.colloid) {
    const up = Math.max(0, e.Q[e.ei.A_UP]), low = Math.max(0, e.Q[e.ei.A_LOW]);
    const w = up + low > 0 ? up / (up + low) : 0.5;
    const vp = Math.max(1000, plasmaOf(e)), g = 3 + 0.8 * e.params.cirrhosis;
    const a = 100 * k.alb.mp / vp, protein = a + g;
    // Restoring pressure per mL of recruited water. The dilution term is
    // -dCOP/dVp at fixed albumin and globulin mass; tissue pressure also
    // falls. Their sum gives the linearized exchange time in seconds.
    const slope = (a * (2.8 + 0.36 * protein + 0.036 * protein ** 2) +
      g * (0.9 + 0.24 * protein + 0.012 * protein ** 2)) / vp;
    const tau = 60 / (ACUTE.Kf * (ACUTE.sigma * slope + 1 / ACUTE.compliance));
    k.colloid = { w, pc: peripheralPressure(e, w), pi: cop(a, g),
      globulin: vp * g / 100, vi: k.vi, age: 0, tau,
      priorDeficit: e.refillTarget() - e.bloodVolume() + (e.blood.salineExcess || 0) };
  } else if (k.colloid.age > 0) {
    // A later dose adds to the residual gradient, without restoring the
    // full original pressure difference after most of it has dissipated.
    const c = k.colloid, vp = Math.max(1000, plasmaOf(e));
    const fresh = -Math.expm1(-c.age / c.tau);
    c.pc += fresh * (peripheralPressure(e, c.w) - c.pc);
    c.pi += fresh * (cop(100 * k.alb.mp / vp, 100 * c.globulin / vp) - c.pi);
    c.vi += fresh * (k.vi - c.vi);
    c.priorDeficit += fresh * (e.refillTarget() - e.bloodVolume() + (e.blood.salineExcess || 0) - c.priorDeficit);
    c.age = 0;
  }
}

// Share the clock with saline distribution. One second of patient time
// cannot also count as another full second of passive distribution.
export function colloidSeconds(c, dt, running) {
  return running ? dt : Math.exp(-c.age / c.tau) * c.tau * -Math.expm1(-dt / c.tau);
}

// Incremental Starling forces. The pre-dose filtration and lymphatic return
// cancel. Tissue expansion increases back-pressure. A positive flow recruits
// water, not protein. The usual albumin exchange accounts for the latter.
export function colloidStep(e, dt, running) {
  const k = e.slow.kid, c = k.colloid;
  const vp = Math.max(1000, plasmaOf(e));
  const oncotic = ACUTE.sigma * (cop(100 * k.alb.mp / vp, 100 * c.globulin / vp) - c.pi);
  const hydro = peripheralPressure(e, c.w) - c.pc - (k.vi - c.vi) / ACUTE.compliance;
  // Blend back into ordinary exchange smoothly after the pump stops.
  // Integrate the exponential exactly over this step. Five time constants
  // leave <0.7% fast weight. Duration follows the patient's own state.
  const active = colloidSeconds(c, dt, running);
  // The pressure differences begin at the first drop. Retain the refill
  // already in progress then (e.g. after bleeding) for this share of time.
  // The ordinary refill handles the complementary share.
  const prior = c.priorDeficit * -Math.expm1(-active / REFILL_TAU_S);
  c.priorDeficit *= Math.exp(-dt / REFILL_TAU_S);
  const mv = clamp(prior + ACUTE.Kf * (oncotic - hydro) * active / 60, -e.bloodRoom(), Math.max(0, k.vi + kidOf(e).viDry));
  for (const id of ['UPPV', 'LOWV']) e.shiftVolume(id, mv / 2);
  e.blood.refill = (e.blood.refill || 0) + mv;
  kidneyTransfer(e, mv);
  // An outward transfer already delivered this water to the tissues. Retire
  // up to that much pending saline so it cannot leave a second time.
  if (mv < 0 && e.blood.salineExcess) e.blood.salineExcess = Math.max(0, e.blood.salineExcess + mv);
  if (!running) ageColloid(e, dt);
  return active;
}

export function ageColloid(e, dt) {
  const k = e.slow.kid, c = k?.colloid;
  if (c && (c.age += dt) >= 5 * c.tau) delete k.colloid;
}

/** Blood `mL` lost to a bleed, of which `pl` mL was plasma: the plasma's share of its albumin goes with it. */
export function kidneyBleed(e, mL, pl) {
  const k = e.slow.kid;
  if (!k || !(mL > 0)) return;
  k.bled += mL;
  if (k.colloid) k.colloid.globulin *= 1 - Math.min(1, pl / (plasmaOf(e) + pl));
  albuminBleed(e, k, pl);
}

/** `v` mL of an infusion (engine.js infuse) has run in: `f.ecf` mL of extracellular fluid per mL (saline 154 mmol/L: 1.1 mL per mL of fluid, and the
 *  bolus's 1000 mL is 4 mL for each of the 250 the vessels keep). The blood took v (a unit of red cells with its plasma); the rest of what the infusion
 *  is worth in extracellular fluid went to the interstitium (a transfer inside the body, booked there); plasma given (f.alb g per mL) brings its albumin. */
export function kidneyInfused(e, f, v) {
  const k = e.slow.kid;
  if (!k || !(v > 0)) return;
  const ecf = v * (f.ecf ?? 1);
  k.inf += ecf; k.vi += ecf - v;
  if (k.colloid && f.kind === 'plasma') k.colloid.globulin += 0.03 * v;
  if (f.alb) albuminGive(e, k, f.alb * v);
}

/** What a kidney card shows, from the disease clock's last day (kidneyDay), never from the bedside's instant: the instant drive moves with every
 *  breath and with the bedside run (a healthy patient read 65 mmol/day and renin 1.21 at the bedside against 78 and 1.00 on its clock, 7 Dec 2026).
 *  All per day. Sodium in mmol: `una` urine (kidney's own `own` plus the diuretic's `diu`), `need` the urine that keeps balance (diet less other losses),
 *  `naIn` the diet. Water in L as the books count it, isotonic at the plasma's sodium (no free water): `inL`, `urineL`, `otherL`, `netL` (in less out).
 *  `renin` relative to the healthy patient (boundRenin). Volumes in L above the patient's first day (its dry weight): `plasma` (the blood volume),
 *  `interstitial`, `ascites`. The diuretic's share follows the switch at once: on, the last day's share (or the instant's when the clock has not yet
 *  run a day with it on); off, none, so the card shows what stopping does before a day passes. null before the kidney starts. Writes into `out`. */
export function kidneyRead(e, out = null) {
  const k = e.slow.kid;
  if (!k) return null;
  const KID = kidOf(e), r = out || {};   // alloc-rare: a reader that gives no record gets one of its own; the metrics tick gives its kept record
  const own = Math.max(0, k.una - k.d);
  const diu = e.params.diuretics ? (k.d > 0 ? k.d : kidneyUna(e).d) : 0;
  const una = own + diu, toL = 1 / KID.na;
  r.una = una; r.own = own; r.diu = diu; r.naIn = KID.naIn; r.need = KID.naIn - KID.naLoss;
  // Renin follows the retaining drive, -(h + b): the pressure, the hepatorenal and the beta-blocker's terms, not the sodium balance N, which the atrial stretch
  // brings back to 0 whatever holds the patient there (it read 1.0 with tense ascites 60 days off diuretics). Mohammad's card "Show the retaining drive" (8 Dec 2026;
  // Ruiz-del-Arbol 2005: tense ascites PRA 9.9 ng/mL/h, 17.5 at HRS). A snapshot from before the day stored it reads the balance until its next day.
  r.renin = boundRenin(Math.exp(Number.isFinite(k.drive) ? k.drive : -k.n));
  // Renal perfusion pressure, mmHg: the kidney's own (kidneyTerms, the one definition), the arterial mean it reads less the renal vein, so perf = perfMap - perfVein
  // exactly. Not metrics.rpp, which is the abdominal perfusion pressure, MAP - IAP (its key keeps its first name). The day's once the clock has run one; before that the
  // instant's, read the same way (kidneyTerms: MAPf less the renal vein), as the diuretic's share is: it was null then, and the card hid its Blood view on every new patient
  // (Mohammad, 9 Dec 2026: "no blood tab anymore?").
  const hasP = Number.isFinite(k.rpp) && Number.isFinite(k.prv), prv = hasP ? k.prv : prvOf(e), rpp = hasP ? k.rpp : e.MAPf - prv;
  r.perfVein = prv; r.perf = rpp; r.perfMap = rpp + prv;
  // Renal blood flow, L/min: both renal arteries now (the bedside's, as the arterial readings are; renalToneOf narrows them with the day's drive).
  r.rbf = (Math.max(0, e.Q[e.ei.A_REN_L]) + Math.max(0, e.Q[e.ei.A_REN_R])) * 0.06;
  r.inL = KID.naIn * toL; r.urineL = una * toL; r.otherL = KID.naLoss * toL; r.netL = r.inL - r.urineL - r.otherL;
  r.plasma = (e.bloodVolume() - k.bv0) / 1000; r.interstitial = k.vi / 1000; r.ascites = (e.slow.ascites - k.asc0) / 1000;
  return r;
}

/** The books: water/sodium (mL) and albumin (g). err ≈ 0 when conserved, and it is not zero by construction: it sets what the body holds (the engine's own
 *  plasma and ascites, read now, and the interstitium the kidney and the transfers keep) against what crossed the body's edge (the diet, the urine, other
 *  losses, infusions, bleeding, taps: each counted where it happens). Anything that moves the plasma or the belly without booking it shows as err. */
export function kidneyLedger(e) {
  const k = e.slow.kid;
  if (!k) return null;
  const blood = e.bloodVolume() - k.bv0, dA = e.slow.ascites - k.asc0;   // (measured: the engine's blood and its belly)
  const body = blood + k.vi + dA;
  // Signed volume explicitly kept or given up since the books started. Older
  // snapshots have no such counter. Never infer it from a balance discrepancy.
  const retained = k.retained ?? 0;
  const into = k.take + k.inf, out = k.urine + k.insens + k.bled + k.out, net = into - out + retained;
  return {
    water: { intake: k.take, infused: k.inf, retained, urine: k.urine, insensible: k.insens, bled: k.bled, tapped: k.out, net,
      blood, interstitium: k.vi, ascites: dA, refill: k.refill, body, ecf: k.ecf, err: body - net },
    albumin: albuminLedger(k),
  };
}
