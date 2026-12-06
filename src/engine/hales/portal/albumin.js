// Albumin as conserved mass (grams), for the kidney (kidney.js): the books the engine's albumin parameter could not keep.
//
// Three pools: plasma Mp, interstitium Mi, peritoneum Ma (the ascites). Serum albumin = Mp / plasma volume; ascitic albumin = Ma / ascites.
// - Exchange: plasma albumin escapes to the interstitium at kE (transcapillary escape rate about 5 %/h: 1.2 per day; Henriksen 1985, Parving
//   1974) and the lymph brings it back at kL. About 40 % of the exchangeable albumin is in the plasma (Peters, All About Albumin, 1996), so at
//   steady state Mi = 1.5 Mp and kL = kE / 1.5.
// - The peritoneum: the lymph that overflows into the belly (starling().excess) carries its albumin (prot.inAlb) out of the interstitium; the
//   peritoneum's own lymphatic take-back (bulk) returns the fluid whole, at the ascites' own concentration, to the plasma. So the ascitic
//   albumin is set by these masses alone.
// - Catabolism: of the plasma pool, kC per day. A total pool falling by 1/27 a day (a half-life of about 19 days, ALB_GIVEN) with 40 % of it in
//   the plasma is kC = 2.5 / 27, about 9 % of the plasma pool a day (the textbook fractional catabolic rate is about 10 %).
// - Synthesis: the patient's own, read at the start (the preset is a patient at rest): S = kC·Mp0. Disease lowers the albumin through the
//   preset's own albumin (scenario.js albuminOfDisease), so it lowers S with it; nothing else sets it.
// - A tap removes its share of Ma; albumin given (an infusion, with a tap) adds grams to the plasma. A level set from outside (a slider) is booked
//   as `set`: the pools are rescaled to it.
// Globulin has no plasma pool in the engine (a function of the disease), so only its ascitic grams are kept (Mg), from the plasma's level.
// Exchange, synthesis and catabolism are stepped implicitly (stable at a day's step, exact at the steady state); the peritoneum exactly.
// The constants are frozen; an engine's own (new Engine({ constants: { ALB } })) are read through e.K.ALB.
export const ALB = Object.freeze({ kE: 1.2, ipShare: 0.4, kC: 2.5 / 27, min: 1.0, max: 5.0 });
const VMAX = 18000;   // (mL: the most the belly holds, engine.js slowStep's clamp)
const albOf = (e) => (e.K && e.K.ALB) || ALB;
const kLOf = (C) => C.kE * C.ipShare / (1 - C.ipShare);

const plasmaOf = (e) => e.bloodVolume() * (1 - e.hctEq());

/** Starts the pools on a patient at rest: Mp from the serum albumin, Ma from the ascitic, Mi where the exchange is in balance. */
export function albuminStart(e, k) {
  const vp = plasmaOf(e), V = e.slow.ascites;
  const mp = e.params.albumin * vp / 100;
  const ma = V > 0 && e.slow.ascAlb != null ? V * e.slow.ascAlb / 100 : 0;
  const mg = V > 0 && e.slow.ascGlob != null ? V * e.slow.ascGlob / 100 : 0;
  const st = e.starling(), fin = Math.max(0, st.excess) * 1440 * st.prot.inAlb / 100;   // g/day into the belly
  const C = albOf(e), mi = Math.max(0, (C.kE * mp - fin) / kLOf(C));
  k.alb = { mp, mi, ma, mg, syn: C.kC * mp, made: 0, cat: 0, lost: 0, given: 0, set: 0, m0: mp + mi + ma, at: e.params.albumin };
}

/** The peritoneum's protein over dtMin minutes with the fluxes `st` (starling()): exact for a constant inflow and take-back. Returns g moved back. */
function perit(c0, inG, outPerMin, dtMin) {
  if (!(outPerMin > 0)) return { c1: c0 + inG, back: 0 };
  const rate = inG / dtMin, eq = rate / outPerMin, c1 = eq + (c0 - eq) * Math.exp(-outPerMin * dtMin);
  return { c1, back: c0 + inG - c1 };
}

/** One step of dtMin minutes (both clocks call it, from ascitesProtein, before the ascites volume moves by st.net). */
export function albuminStep(e, st, dtMin) {
  const k = e.slow.kid, a = k && k.alb;
  if (!a || !(dtMin > 0)) return;
  sync(e, a);
  const C = albOf(e), kL = kLOf(C);
  const s = e.slow, V = s.ascites, q = Math.max(0, st.excess + (st.extra || 0)), days = dtMin / 1440;
  // (the volume the step ends at, as the caller moves it: the protein concentration is read against it)
  // (the belly holds at most VMAX, as the day step clamps it: lymph that could not enter brings no protein either, or the albumin of a belly held at
  // its ceiling climbed to the plasma's, a SAAG of 0.4 in a Budd-Chiari patient run to 18 L)
  const raw = V + st.net * dtMin, V1 = Math.min(VMAX, Math.max(0, raw)), inVol = q * dtMin;
  const admit = raw > VMAX && inVol > 0 ? Math.max(0, 1 - (raw - VMAX) / inVol) : 1;
  // Peritoneum: in with the overflow lymph (from the interstitium), out by the lymphatics whole and through the capillaries with a share held back.
  let back = 0, finG = 0;
  if (V1 < 1 && V < 1) { back = a.ma; a.ma = 0; a.mg = 0; s.ascAlb = s.ascGlob = null; }
  else {
    finG = Math.min(a.mi, admit * q * dtMin * st.prot.inAlb / 100);
    const Vm = Math.max(1, 0.5 * (V + V1));
    const out = Math.max(0, st.bulk) / Vm;   // per minute
    const r = perit(a.ma, finG, out, dtMin); a.ma = r.c1; back = r.back;
    const g = perit(a.mg, admit * q * dtMin * st.prot.inGlob / 100, out, dtMin); a.mg = g.c1;
    if (V1 < 1) { back += a.ma; a.ma = 0; a.mg = 0; s.ascAlb = s.ascGlob = null; }
    else { s.ascAlb = a.ma / V1 * 100; s.ascGlob = a.mg / V1 * 100; }
  }
  // Plasma and interstitium, implicit over the step: the escape, the lymph's return, synthesis and catabolism; the belly's in and out as rates.
  const d = days, A11 = 1 + d * (C.kC + C.kE), A12 = -d * kL, A21 = -d * C.kE, A22 = 1 + d * kL;
  const b1 = a.mp + d * a.syn + back, b2 = a.mi - finG, det = A11 * A22 - A12 * A21;
  const mp1 = (b1 * A22 - A12 * b2) / det, mi1 = (A11 * b2 - A21 * b1) / det;
  const cat = d * C.kC * mp1;
  a.mp = mp1; a.mi = mi1; a.made += d * a.syn; a.cat += cat;
  serum(e, a, dtMin < 60 ? 0.005 : 0);
}

/** After the day's volumes moved (the kidney's plasma, the belly's implicit step): the concentrations from the grams. */
export function albuminSync(e, k) {
  const a = k.alb, s = e.slow, V = s.ascites;
  if (!a) return;
  sync(e, a);
  if (V >= 1) { s.ascAlb = a.ma / V * 100; s.ascGlob = a.mg / V * 100; }
  else if (a.ma > 0 || a.mg > 0) { a.mp += a.ma; a.ma = 0; a.mg = 0; s.ascAlb = s.ascGlob = null; }
  serum(e, a);
}

/** A tap of `removed` mL from `vBefore` mL: its share of the ascitic grams leaves the body; with albumin, `gGiven` grams are given. */
export function albuminTap(e, k, removed, vBefore, gGiven) {
  const a = k.alb;
  if (!a) return;
  sync(e, a);
  const f = vBefore > 0 ? Math.min(1, removed / vBefore) : 0, g = a.ma * f;
  a.ma -= g; a.mg -= a.mg * f; a.lost += g;
  if (gGiven > 0) { a.mp += gGiven; a.given += gGiven; }
  serum(e, a);
}

/** Plasma `pl` mL lost to a bleed: the plasma's albumin leaves in proportion (its share of the plasma the bleed took, of what was there before). */
export function albuminBleed(e, k, pl) {
  const a = k.alb;
  if (!a) return;
  sync(e, a);
  const g = a.mp * Math.min(1, pl / (plasmaOf(e) + pl));
  a.mp -= g; a.lost += g;
  serum(e, a, 0.005);
}

/** Albumin given to the plasma, grams. */
export function albuminGive(e, k, g) {
  const a = k.alb;
  if (!a) return;
  sync(e, a);
  a.mp += g; a.given += g;
  serum(e, a);
}

/** The albumin books, g: err ≈ 0 when conserved. */
export function albuminLedger(k) {
  const a = k.alb;
  if (!a) return null;
  const now = a.mp + a.mi + a.ma;
  return { mp: a.mp, mi: a.mi, ma: a.ma, made: a.made, cat: a.cat, lost: a.lost, given: a.given, set: a.set, err: now - a.m0 - (a.made - a.cat - a.lost + a.given + a.set) };
}

// A level set from outside since the last step (a slider, a slide's patch): the patient's own now. The plasma and interstitial pools are scaled to it.
function sync(e, a) {
  const p = e.params;
  if (a.at == null || Math.abs(p.albumin - a.at) < 1e-12) return;
  const vp = Math.max(1000, plasmaOf(e)), want = p.albumin * vp / 100, f = a.mp > 0 ? want / a.mp : 1;
  const before = a.mp + a.mi;
  a.mp = want; a.mi *= f; a.syn *= f;
  a.set += a.mp + a.mi - before;
  a.at = p.albumin;
}

// (`tol`, g/dL: on the live clock the serum albumin is written only when it has moved by this much, so the host is not sent new params at every
// step as the plasma volume breathes; the grams are kept exactly whatever is shown, and a day's step writes it exactly.)
function serum(e, a, tol = 0) {
  const vp = Math.max(1000, plasmaOf(e)), p = e.params, C = albOf(e);
  const c = Math.min(C.max, Math.max(C.min, a.mp / vp * 100));
  if (Math.abs(c - p.albumin) > tol) { p.albumin = c; p.albuminSet = true; e.slow.albAt = c; e.paramsSelfRev = (e.paramsSelfRev || 0) + 1; }
  a.at = p.albumin;   // (what the params hold: a value set from outside differs from it, one held back by `tol` does not)
}
