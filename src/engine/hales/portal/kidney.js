// The kidney: it closes the sodium, water and albumin books and is the engine's only path for them (no switch). Design: "Hales engine: minimal kidney design spike" (6 Dec 2026), approved in
// structure by Mohammad (decision 1); its constants are PROVISIONAL (decision 2: they are fitted later, jointly with the belly-to-chest
// frame's re-base, against the renal rows in spikes/kidney/renal-rows.json; none is tuned here to one row).
//
// The kidney starts as a preset begins its run (kidneyStart, from loadPreset) and keeps its state in engine.slow.kid, so a snapshot and a
// restore carry it; an engine that never loaded a preset, or a snapshot from before the kidney, starts it at its first need (kidneyEnsure).
// Its constants are frozen; an engine's own (new Engine({ constants: { KID } })) are read through e.K.KID.
//
// Law (per day of the disease clock):
//   N    = −kH·H_lag − kB·(baroMap − 1) + (RA_tm − RA0)/sA          (+ the pressure term, on RPP)
//   UNa  = u0·e^N + D,  D = Dmax·diuretics·e^((RPP − RPP0)/sR),  RPP = MAP − P_rv
//   dECF = (naIn − naLoss − UNa)/na                         (isotonic: the sodium ledger is the extracellular volume ledger)
// H is the engine's chronic vasodilation, (1 − splTone)/0.45: it rises at once and falls with tauH (ASC_HOLD.tauDays moved from the
// overflow onto the kidney's drive). P_rv is the renal veins' own pressure, the mean of P[LRV] and P[RRV] (frame thread, 6 Dec 2026: absolute,
// at or above the belly's pressure in the frame), so the belly reaches the kidney by ONE path: the renal perfusion pressure RPP = MAP − P_rv
// (the pressure natriuresis and the diuretic's reach). It used to reach it three times (QA 6 Dec 2026, finding 6): through the baroreflex's drive (the
// belly's own term, REFLEX.iap, raised baro: the kidney now reads baroMap, the drive without it), through a separate renal-vein term
// −min(capV, P_rv − P_rv0)/sV (removed), and through RPP. test/kidney-one-path.mjs pins it.
// RA0, P_rv0, RPP0 are read from the settled healthy preset, so a healthy patient is in exact balance by construction. kH is derived, not
// fitted: the value that puts the CSPH patient (no leak) in balance as loaded.
// The ascites the Starling balance forms each day is taken out of the plasma and interstitium (it came from nowhere before); what the
// kidney keeps or loses beyond it is split plasma : interstitium by oncotic pressure, 0.25·(albumin/4).
// Albumin is grams in plasma, interstitium and peritoneum (albumin.js): a tap takes its share out of the body, albumin given adds grams.
import { albuminStart, albuminSync, albuminTap, albuminGive, albuminBleed, albuminLedger } from './albumin.js';

/** Provisional constants (decision 2: joint refit later). sR 5, steeper than the prototype's 10, so the diuretic's natriuresis falls with
 *  renal perfusion enough for refractoriness to emerge (Quiroga 1995: 23 mmol/day on diuretics in refractory ascites); chosen once, not fitted. */
// The drive's constants (kH, kB, sA, sR, Dmax, tauH) are FITTED TOGETHER by spikes/kidney/fit.mjs against the renal rows
// (spikes/kidney/renal-rows.json) and the ascites courses, never one at a time; the fit sets them per engine (new Engine({ constants: { KID } }));
// the healthy references do not depend on them. kH is fitted, no longer derived from the CSPH patient (derived it was 0.015: urinary sodium 79 off diuretics in
// decompensated cirrhosis against under 10, Ruiz-del-Arbol 1997).
// tauEx: the plasma and interstitium equilibrate with the transcapillary refill's own time constant (hb-refill.js REFILL_TAU_S, 10 h), so what the
// belly forms leaves the plasma first (it is filtered from the splanchnic and sinusoidal capillaries) and the interstitium refills the plasma after.
// Fitted on the lymph layer (spikes/kidney/variants.md, variant B: no splanchnic store, the set point resets, pressure natriuresis on renal
// perfusion), 6 Dec 2026. Provisional: the joint refit on the integrated branch follows.
export const KID = Object.freeze({ uMax: 1000, kE: 9.11, uStar: 0, kS: 0.0025, kH: 0.0083, kB: 0.0151, sA: 4, Dmax: 400, sR: 8.24, tauH: 5, naIn: 88, naLoss: 10, na: 140, u0: 78,
  vpShare: 0.25, tau2: 0, gProx: 0, tauReset: 0.3, cPool: 0, vDil: 0, kPoolSym: 0, gTap: 8, gInfusion: 20, viDry: 3000, tauEx: 10 / 24 });
const kidOf = (e) => (e.K && e.K.KID) || KID;
// (viDry, mL: an interstitium this far below its start is dry, its tissue pressure low and stiff (Guyton's interstitial compliance), so what the
// belly or the kidney takes beyond it comes from the plasma: the plasma's share rises to 1 there. Without it a growing posthepatic ascites drew
// the interstitium 545 L below zero over 180 days, the books closed and the body did not exist. Provisional, not fitted.)

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const Hof = (e) => clamp((1 - e.slow.splTone) / 0.45, 0, 1);
// Effective arterial blood volume (fork D, 6 Dec 2026): the systemic arteries' stressed volume over what the healthy patient holds there. The engine's
// systemic arteries are one node (AO) with a fixed, linear compliance, and the bed's tone acts on its resistances, not on its capacity, so the volume
// the dilated bed needs for the healthy MAP is C·MAP0 whatever its tone and EABV reduces exactly to MAPf / MAP0 (derived, no scale fitted). The
// baroreflex's drive (baro, referenced to the reset set point) is the sympathetic arm that ends the retention once the expanded volume lifts the
// pressure over that set point.
// (Read off the beat-averaged MAP, as V[AO] / C swings with every beat.) The drive is kE·max(0, U − uStar), U = −ln EABV: no drive until the
// underfilling passes uStar (renin and noradrenaline are normal in compensated cirrhosis and rise steeply once the MAP falls below the low 80s,
// Llach 1988; uStar is fitted with the rest, not to one row).
export const eabvOf = (e) => (REF ? e.MAPf / REF.map : 1);
const prvOf = (e) => 0.5 * (e.P[e.ni.LRV] + e.P[e.ni.RRV]);
// The hepatorenal reflex (fork E, 6 Dec 2026): a raised SINUSOIDAL pressure drives renal sympathetic sodium retention on its own, which a
// presinusoidal block does not. Dogs with biliary cirrhosis whose intrahepatic pressure was kept normal by a side-to-side portacaval shunt did not
// retain sodium or form ascites, and did once the shunt closed (Unikowsky, Wexler & Levy, J Clin Invest 1983 72:1594, n 13: grade D, animal);
// occluding a TIPS in 20 patients raised the portal pressure and cut renal blood flow 43.5 % (289 to 155) with MAP, RA and the hormones unchanged
// (Jalan et al., Gut 1997 40:664: grade C, renal blood flow, not sodium). So schistosomiasis, PSVD and a portal vein clot (sinusoids near normal)
// keep their sodium, and cirrhosis and the congested liver retain it. S = max(0, P_sin − P_sin0), P_sin the sinusoids' mean (0.6 right, 0.4 left,
// as starling() weighs the lobes), referenced to the healthy patient; it rises at once and falls with tauH as the drive does (a TIPS lowers the
// sinusoidal pressure at once, the natriuresis follows over weeks: Quiroga 1995). kS is fitted with the rest (spikes/kidney/fit.mjs).
export const psinOf = (e) => 0.6 * e.P[e.ni.SIN_R] + 0.4 * e.P[e.ni.SIN_L];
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
/** The healthy references and the derived kH, read once from fresh engines of the same class (no import of engine.js: no cycle). */
function refs(Ctor) {
  if (REF) return REF;
  building = true;
  try {
  const h = new Ctor(); h.loadPreset('healthy');
  const r = { map: h.MAPf, prv: prvOf(h), ra: h.raFill(), psin: psinOf(h), pspl: psplOf(h) };
  r.rpp = r.map - r.prv;
  REF = r;
  return r;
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
    H: Hof(e), U: -Math.log(eabvOf(e)), S: Math.max(0, psinOf(e) - r.psin), vp0: vp, bv0: e.bloodVolume(), dVp: 0, vi: 0, asc0: e.slow.ascites, ecf: 0, out: 0,   // volumes, mL (vi, ecf, out: changes since the start)
    una: KID.u0, d: 0, n: 0, ascLast: e.slow.ascites,
    // The boundary flows, each counted where it crosses the body's edge (never from the pools): sodium in the diet, in the urine and lost otherwise, as the
    // water that goes with it (mL of extracellular fluid at the plasma's sodium); fluid infused (saline at 154 mmol/L is 1.1 mL of extracellular fluid per mL);
    // blood lost to a bleed; and refill, mL moved from the interstitium to the blood by the engine's own refill (a transfer, not a flow). The blood is the
    // engine's blood volume, red cells and plasma: its red cell mass grows by the marrow without a volume of its own, so only the volume is booked.
    take: 0, urine: 0, insens: 0, inf: 0, bled: 0, refill: 0,
    mapSet: null,   // (the baroreflex's set point once it resets toward the prevailing MAP, KID.tauReset days; null until the first day step)
  };
  albuminStart(e, e.slow.kid);   // (albumin as grams in plasma, interstitium and peritoneum: albumin.js)
}

/** Starts the kidney if it has not started: an engine that never loaded a preset, a snapshot from before the kidney. */
export function kidneyEnsure(e) {
  if (!e.slow.kid && !building) kidneyStart(e);
}

/** The natriuretic signal and its terms. */
export function kidneyTerms(e, k = e.slow.kid) {
  // (Two stages in series (KID.tau2 > 0): the drive the kidney acts on is the first lag's output lagged again, so a fall (a TIPS) starts slowly and
  // then speeds up, the delayed natriuresis Somberg and Quiroga measured. The drive's rise is at once in both.)
  const KID = kidOf(e), r = REF ?? refs(e.constructor), two = KID.tau2 > 0 && k;
  const H = k ? (two ? k.H2 ?? k.H : k.H) : Hof(e), prv = prvOf(e), U = k ? (two ? k.U2 ?? k.U : k.U) : -Math.log(eabvOf(e));
  const S = k && k.S != null ? (two ? k.S2 ?? k.S : k.S) : Math.max(0, psinOf(e) - r.psin);
  // (VOLUME DESIGN: with the set point resetting (tauReset) the pressure term is Guyton's pressure natriuresis, on the renal perfusion pressure,
  // two-sided and unlagged: kE per unit of ln(RPP/RPP0). The lagged neurohormonal parts are the vasodilation (kH) and the hepatorenal reflex (kS).)
  const pn = KID.tauReset < 1e8 ? KID.kE * Math.log(Math.max(1, e.MAPf - prv) / r.rpp) : -KID.kE * Math.max(0, U - KID.uStar);
  const h = -KID.kH * H + pn - KID.kS * S, b = -KID.kB * ((e.baroMap ?? e.baro) - 1), a = (e.raFill() - r.ra) / KID.sA;
  return { h, b, a, N: h + b + a, rpp: e.MAPf - prv, prv };
}

/** Urinary sodium, mmol/day. */
export function kidneyUna(e) {
  const k = e.slow.kid, t = kidneyTerms(e, k), KID = kidOf(e);
  // (The diuretic acts distally, on a share of the sodium delivered past the proximal tubule; that delivery falls with renal perfusion (sR) and with
  // proximal retention (gProx per unit of N below 0), so a refractory patient's response collapses (EASL 2010). gProx 0 is the earlier law.)
  const d = e.params.diuretics ? KID.Dmax * Math.exp((t.rpp - REF.rpp) / KID.sR) * Math.exp(KID.gProx * Math.min(0, t.N)) : 0;
  // (The kidney's natriuresis saturates at uMax mmol/day: an unbounded exponential let a stretched atrium (right heart failure, RA 18) excrete
  // tens of thousands of mmol a day, emptied the plasma in five days and turned the engine to NaN (fork H, 6 Dec 2026). Healthy people excrete
  // intakes up to about 1,500 mmol/day in balance (Luft 1979, Circulation 60:697, salt loading; from memory, grade C), so uMax 1,000 is a bound, not a fit.)
  const x = KID.u0 * Math.exp(t.N), una = KID.uMax * x / (KID.uMax + x - KID.u0);
  return { una: una + d, d, N: t.N };
}

/** Renin relative to the healthy patient's: e^−N (the drive the kidney retains sodium on). */
export const kidneyRenin = (e) => (e.slow.kid ? Math.exp(-kidneyTerms(e).N) : 1);

/** One day step (or a fraction), after the engine's ascites update. The ascites moved since the last step (by the day's Starling balance or the
 *  live steps' trickle; a tap is booked by kidneyTap) is what the plasma and interstitium gave. */
export function kidneyDay(e, days) {
  const k = e.slow.kid;
  if (!k || !(days > 0)) return;
  const KID = kidOf(e);
  const dA = e.slow.ascites - k.ascLast; k.ascLast = e.slow.ascites;
  const Hn = Hof(e);
  k.H = Hn >= k.H ? Hn : Hn + (k.H - Hn) * Math.exp(-days / KID.tauH);
  { const Un = -Math.log(eabvOf(e)), U0 = k.U ?? Un; k.U = Un >= U0 ? Un : Un + (U0 - Un) * Math.exp(-days / KID.tauH); }   // (underfilling: rises at once, falls with tauH)
  { const Sn = Math.max(0, psinOf(e) - REF.psin), S0 = k.S ?? Sn; k.S = Sn >= S0 ? Sn : Sn + (S0 - Sn) * Math.exp(-days / KID.tauH); }   // (the hepatorenal reflex: the same)
  if (KID.tau2 > 0) {   // (the second stage: follows the first's output, falling with tau2, rising at once)
    const f = Math.exp(-days / KID.tau2), st = (x, y) => (y == null || x >= y ? x : x + (y - x) * f);
    k.H2 = st(k.H, k.H2); k.U2 = st(k.U, k.U2); k.S2 = st(k.S, k.S2);
  }
  // Baroreflex resetting (VOLUME DESIGN, spikes/volume/DESIGN.md): the set point follows the prevailing MAP over days (Krieger 1970, Am J Physiol
  // 218:486: the carotid baroreceptors reset within 1 to 2 days of a sustained change; Cowley 1973, Circ Res 32:564: sinoaortic denervation leaves the
  // 24-h mean pressure unchanged), so the long-term pressure is where the kidney's sodium balance closes, not a fixed fitted set point.
  if (KID.tauReset < 1e8) { const m0 = k.mapSet ?? e.mapSetOf(); k.mapSet = m0 + (e.MAPf - m0) * (1 - Math.exp(-days / KID.tauReset)); }
  { // (the splanchnic pool, fork G: relaxes to its equilibrium within the day; the blood moves between the stressed veins and the pool, the total kept)
    const want = poolTarget(e, k.H), was = e.blood.pool || 0, dv = want - was;
    if (Math.abs(dv) > 0.01) { for (const id of ['UPPV', 'LOWV']) e.shiftVolume(id, -dv / 2); e.blood.pool = was + dv; }
  }
  const u = kidneyUna(e);
  k.una = u.una; k.d = u.d; k.n = u.N;
  const dE = (KID.naIn - KID.naLoss - u.una) / KID.na * 1000 * days;
  k.take += KID.naIn / KID.na * 1000 * days; k.urine += u.una / KID.na * 1000 * days; k.insens += KID.naLoss / KID.na * 1000 * days;
  // The kidney's balance enters the plasma (absorbed and excreted through it); what the belly formed left the plasma. Then the plasma and the
  // interstitium relax toward their oncotic partition (plasma share 0.25·albumin/4 of the excess; of a deficit past viDry, the plasma's) with tauEx.
  let dP = dE - dA;
  const base = KID.vpShare * clamp(e.params.albumin / 4.0, 0, 1.25);
  const tot = k.dVp + dP + k.vi, dry = clamp(-k.vi / KID.viDry, 0, 1);
  const share = tot < 0 ? base + (1 - base) * dry : base;
  dP += (share * tot - (k.dVp + dP)) * (1 - Math.exp(-days / KID.tauEx));
  e.addVolume(dP, 0, true);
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

/** Blood `mL` lost to a bleed, of which `pl` mL was plasma: the plasma's share of its albumin goes with it. */
export function kidneyBleed(e, mL, pl) {
  const k = e.slow.kid;
  if (!k || !(mL > 0)) return;
  k.bled += mL;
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
  if (f.alb) albuminGive(e, k, f.alb * v);
}

/** The books: water/sodium (mL) and albumin (g). err ≈ 0 when conserved, and it is not zero by construction: it sets what the body holds (the engine's own
 *  plasma and ascites, read now, and the interstitium the kidney and the transfers keep) against what crossed the body's edge (the diet, the urine, other
 *  losses, infusions, bleeding, taps: each counted where it happens). Anything that moves the plasma or the belly without booking it shows as err. */
export function kidneyLedger(e) {
  const k = e.slow.kid;
  if (!k) return null;
  const blood = e.bloodVolume() - k.bv0, dA = e.slow.ascites - k.asc0;   // (measured: the engine's blood and its belly)
  const body = blood + k.vi + dA;
  const into = k.take + k.inf, out = k.urine + k.insens + k.bled + k.out, net = into - out;
  return {
    water: { intake: k.take, infused: k.inf, urine: k.urine, insensible: k.insens, bled: k.bled, tapped: k.out, net,
      blood, interstitium: k.vi, ascites: dA, refill: k.refill, body, ecf: k.ecf, err: body - net },
    albumin: albuminLedger(k),
  };
}
