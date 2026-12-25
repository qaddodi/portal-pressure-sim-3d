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
// - Synthesis: the patient's own at the start (the preset is a patient at rest): S0 = kC·Mp0, and the liver's answer to the oncotic pressure
//   around it: S = S0·synF, synF following clamp(1 + gS·(1 − c/c0), synMin, synMax) with a lag of tauSyn days, where c is the serum albumin and c0 the patient's own level (the
//   disease's, scenario.js albuminOfDisease, or one set by hand). Hepatic albumin synthesis is regulated by the oncotic pressure of the hepatic
//   interstitium: it rises when the plasma's falls (hypoalbuminemia, plasmapheresis, nephrotic syndrome: up to 2 to 3 times; Rothschild, Oratz &
//   Schreiber, Hepatology 1988 8:385; Kaysen, Kidney Int 1987) and falls when albumin is given. Without it the synthesis was fixed in grams, so
//   the grams a filling belly sequesters and the plasma the kidney expands both lowered the serum albumin with nothing to answer them: Budd-Chiari
//   4.0 to 2.85 g/dL at 9 L, decompensated cirrhosis 2.25 to 1.88, and with the plasma's oncotic pressure the gut filtered more, thinner lymph,
//   so the congested liver's ascites read 2.2 g/dL of protein, where its open sinusoids make it rich (> 2.5; thread "Raise ascitic protein in
//   Budd-Chiari", 7 Dec 2026). The disease still sets the level: c0 is the cirrhotic liver's own low albumin.
// - A tap removes its share of Ma; albumin given (an infusion, with a tap) adds grams to the plasma. A level set from outside (a slider) is booked
//   as `set`: the pools are rescaled to it.
// Globulin has no plasma pool in the engine (a function of the disease), so only its ascitic grams are kept (Mg), from the plasma's level.
// Exchange and catabolism are stepped implicitly (stable at a day's step, exact at the steady state), synthesis at its lagged rate; the peritoneum exactly.
// The constants are frozen; an engine's own (new Engine({ constants: { ALB } })) are read through e.K.ALB.
export const ALB = Object.freeze({ kE: 1.2, ipShare: 0.4, kC: 2.5 / 27, min: 1.0, max: 5.0, gS: 2, synMin: 0.25, synMax: 2.5, tauSyn: 5 });
export const VMAX = 18000;   // (mL: the most the belly holds, engine.js slowStep's clamp)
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
  k.alb = { mp, mi, ma, mg, syn: C.kC * mp, c0: e.params.albumin, vp0: vp, made: 0, cat: 0, lost: 0, given: 0, set: 0, m0: mp + mi + ma, at: e.params.albumin, reported: e.params.albumin };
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
  let back = 0, finG = 0, swap = 0;
  if (V1 < 1 && V < 1) { back = a.ma; a.ma = 0; a.mg = 0; s.ascAlb = s.ascGlob = null; }
  else {
    // (The fluid exchanges both ways far faster than its net take-back: PERIT.turn of the belly a day leaves by the lymphatics and as much weeps in, lymph for
    // fluid, so the protein follows its inflow in a day or two whatever the net. Those grams come from the interstitium and go back to it: `swap`.)
    const Vm = Math.max(1, 0.5 * (V + V1)), kx = ((e.K && e.K.PERIT && e.K.PERIT.turn) || 0) / 1440, xIn = kx * Vm * dtMin;
    finG = Math.min(a.mi, (admit * q * dtMin + xIn) * st.prot.inAlb / 100);
    const net = Math.max(0, st.bulk) / Vm, out = net + kx;   // per minute
    const r = perit(a.ma, finG, out, dtMin); a.ma = r.c1; swap = out > 0 ? r.back * kx / out : 0; back = r.back - swap;
    const g = perit(a.mg, (admit * q * dtMin + xIn) * st.prot.inGlob / 100, out, dtMin); a.mg = g.c1;
    if (V1 < 1) { back += a.ma; a.ma = 0; a.mg = 0; s.ascAlb = s.ascGlob = null; }
    else { s.ascAlb = a.ma / V1 * 100; s.ascGlob = a.mg / V1 * 100; }
  }
  // Plasma and interstitium, implicit over the step: the escape, the lymph's return, synthesis and catabolism; the belly's in and out as rates.
  // (Synthesis answers the serum albumin's shortfall over tauSyn days, as the hepatocytes' transcription does: its share of the patient's own rate,
  // synF, relaxes toward clamp(1 + gS·(1 − c/c0)). At once (gS 5, no lag) an infused dose's extra grams were half gone in 5 days, against about
  // 19 for albumin's own half-life (independent review, 7 Dec 2026).)
  const d = days, A12 = -d * kL, A21 = -d * C.kE, A22 = 1 + d * kL, b2 = a.mi - finG + swap;
  const vp = Math.max(1000, plasmaOf(e)), c = a.mp / vp * 100, c0 = a.c0 ?? e.params.albumin;
  const want = Math.min(C.synMax ?? 1, Math.max(C.synMin ?? 1, 1 + (C.gS ?? 0) * (1 - c / c0)));
  a.synF = want + ((a.synF ?? 1) - want) * Math.exp(-d / (C.tauSyn || 1e-9));
  const A11 = 1 + d * (C.kC + C.kE), det = A11 * A22 - A12 * A21;
  // (The patient's own rate is what holds their own level c0 in today's plasma, kC·c0·Vp. Scaled to the first day's plasma, the years of disease
  // that expand it (the kidney: about a fifth in decompensated cirrhosis) diluted the serum albumin below the patient's own, 2.25 to 2.11; audit,
  // 7 Dec 2026, and Mohammad's card: the decompensated patient settles at 2.5 g/dL.)
  // A level set by hand is held: synthesis rises, as far as the liver can (synMax), so the plasma does not sag under the level named while the belly
  // takes protein and the plasma expands (hand-set 1.5 fell to 1.36 at day 30; engine sweep, 7 Dec 2026). It only lifts a shortfall: albumin given
  // above the level still wears off by the lagged law.)
  const synOwn = a.syn = C.kC * c0 * vp / 100;
  let held = a.synF;
  if (e.params.albuminSet && d > 0) {
    const need = (((c0 * vp / 100) * det + A12 * b2) / A22 - a.mp - back) / d;   // g/day that ends the step at c0
    held = Math.min(C.synMax ?? 1, Math.max(a.synF ?? 1, need / synOwn));
  }
  const syn = a.syn * held;   // (the hold is this step's only: the lagged synF is what carries over)
  const b1 = a.mp + d * syn + back;
  const mp1 = (b1 * A22 - A12 * b2) / det, mi1 = (A11 * b2 - A21 * b1) / det;
  const cat = d * C.kC * mp1;
  a.mp = mp1; a.mi = mi1; a.made += d * syn; a.cat += cat;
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

/** The belly's fluid set from outside to `V1` mL (kidney.js kidneyAscites): its ascitic albumin and globulin grams follow at the concentration the fluid has (`inAlb`,
 *  `inGlob`, the fluid being formed's, when the belly held none), and the books' start (m0) moves with the grams, as a patient who arrived with that fluid. */
export function albuminAscites(e, k, V1, inAlb, inGlob) {
  const a = k.alb, s = e.slow;
  if (!a) return;
  sync(e, a);
  const cA = s.ascAlb ?? inAlb, cG = s.ascGlob ?? inGlob;
  const ma = V1 >= 1 ? V1 * cA / 100 : 0, mg = V1 >= 1 ? V1 * cG / 100 : 0;
  a.m0 += ma - a.ma; a.ma = ma; a.mg = mg;
  if (V1 >= 1) { s.ascAlb = cA; s.ascGlob = cG; } else s.ascAlb = s.ascGlob = null;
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
  // (The page's copy of the albumin lags the engine's by under REPORT_DELTA (serum): handed back with the page's whole params, it is an echo, not a level
  // set by hand. Read as one, every round-trip reset the patient's own level c0 a little lower, and weekly round-trips took the decompensated
  // albumin 2.14 back to 1.88 (independent review, 7 Dec 2026).)
  if (Math.abs(p.albumin - (a.reported ?? a.at)) < REPORT_DELTA || Math.abs(p.albumin - a.at) < REPORT_DELTA) { p.albumin = a.at; return; }
  const vp = Math.max(1000, plasmaOf(e)), want = p.albumin * vp / 100, f = a.mp > 0 ? want / a.mp : 1;
  const before = a.mp + a.mi;
  a.mp = want; a.mi *= f; a.syn *= f; a.c0 = p.albumin;
  a.set += a.mp + a.mi - before;
  a.at = p.albumin;
  a.reported = p.albumin;
}

// The solver can use the exact disease-clock albumin while the host only
// receives cumulative changes of at least the existing live precision.
const REPORT_DELTA = 0.005;
function serum(e, a, tol = 0) {
  const vp = Math.max(1000, plasmaOf(e)), p = e.params, C = albOf(e);
  const c = Math.min(C.max, Math.max(C.min, a.mp / vp * 100));
  a.reported ??= p.albumin;
  if (Math.abs(c - p.albumin) > tol) {
    p.albumin = c; e.slow.albAt = c;   // (the patient's own level moves; whether it was set by hand is the caller's flag, not this readout's)
    if (Math.abs(c - a.reported) >= REPORT_DELTA) {
      a.reported = c;
      e.paramsSelfRev = (e.paramsSelfRev || 0) + 1;
    }
  }
  a.at = p.albumin;
}
