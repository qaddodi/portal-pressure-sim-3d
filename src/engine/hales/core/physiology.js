// Constitutive laws (blueprint §7.3). Pure functions, no state.

export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const sig = (x) => 1 / (1 + Math.exp(-x));

/** Normalized lumen area vs transmural pressure (tube law). Collapses below ~0.5 mmHg. */
export function tubeArea(ptm, kd = 0.03) {
  const s = sig((ptm - 0.5) / 0.6);
  return Math.max(0.004, s * (1 + kd * Math.max(0, ptm)));
}

/** Resistance multiplier from both ends' transmural pressures, relative to reference. */
export function tubeResistanceFactor(ptmFrom, ptmTo, refFrom, refTo, kd) {
  const a1 = tubeArea(refFrom, kd) / tubeArea(ptmFrom, kd);
  const a2 = tubeArea(refTo, kd) / tubeArea(ptmTo, kd);
  return Math.min(2500, 0.5 * (a1 * a1 + a2 * a2));
}

/** Resistance multiplier of a tethered vessel (the liver's sinusoids and central veins, held open by the tissue round them) from both ends'
 *  transmural pressures, relative to reference: it widens with the pressure across its wall as tubeArea does, but never collapses, so a
 *  pressure across the wall near 0 (just upstream of the hepatic veins' waterfall in tense ascites) narrows it only by its compliance. */
export function tetheredResistanceFactor(ptmFrom, ptmTo, refFrom, refTo, kd) {
  const a = (p) => 1 + kd * Math.max(0, p);
  const a1 = a(refFrom) / a(ptmFrom), a2 = a(refTo) / a(ptmTo);
  return 0.5 * (a1 * a1 + a2 * a2);
}

/** Stressed volume vs transmural pressure: linear to the knee, then stiffening (log). */
export function volumeOf(ptm, C, Pk, Ps) {
  if (ptm <= Pk) return C * ptm;
  const e = Math.exp(4), lim = Pk + Ps * (e - 1);
  if (ptm <= lim) return C * Pk + C * Ps * Math.log(1 + (ptm - Pk) / Ps);
  return C * Pk + C * Ps * 4 + C * (ptm - lim) / e;
}
const XMAX = 4; // beyond Pk + Ps·(e^4 − 1) the wall is at its stiffest; continue linearly
export function ptmOf(V, C, Pk, Ps) {
  if (V <= C * Pk) return V / C;
  const x = (V - C * Pk) / (C * Ps);
  if (x <= XMAX) return Pk + Ps * (Math.exp(x) - 1);
  const e = Math.exp(XMAX);
  return Pk + Ps * (e - 1) + (x - XMAX) * Ps * e;
}
export function complianceAt(ptm, C, Pk, Ps) {
  if (ptm <= Pk) return C;
  return C / Math.min(Math.exp(XMAX), 1 + (ptm - Pk) / Ps);
}

/** Poiseuille multiplier for a stenosis fraction s (0..1), with a turbulence term > 70 %. */
export function stenosisFactor(s) {
  if (s <= 0) return 1;
  if (s >= 0.995) return Infinity;
  const base = 1 / Math.pow(1 - s, 4);
  const turb = s > 0.7 ? 1 + 3 * (s - 0.7) / 0.3 : 1;
  return base * turb;
}

// A wall clot's viscous resistance, as a multiple of the open vein's (5 Dec 2026, Mohammad's "Fix" on the PVT senior review). A clot is not a ring narrowing: it lies on one
// wall and rises to a height t of the diameter (the lumen picture draws it so, and at t 0.5 it fills half the lumen, Baveno VIII's line), leaving a circular segment open.
// It was read as a ring narrowing of the diameter by t, 1/(1-t)^4: 39 times at t 0.6 where the segment left open (37 % of the lumen) resists about 10.5 times, so a partial
// clot raised the portal pressure about 4 times too much for its size. These are Poiseuille flow through that segment (lap w = -1 on it, w = 0 on its edge), solved on
// 300 and 600 cell grids and extrapolated (test/clot-resistance.mjs solves it again: the half circle gives 5.28, its exact value); from 0.9 the gap is thin and the
// lubrication integral (Q = ∫ g^3/12 dx) agrees within 4 % and carries the last points. Read between the points on log R, which is smooth in t.
const CLOT_T = [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95, 0.97, 0.98, 0.99];
const CLOT_R = [1, 1.044, 1.134, 1.265, 1.445, 1.687, 2.013, 2.459, 3.080, 3.967, 5.279, 7.295, 10.554, 16.168, 26.671, 48.631, 102.42, 270.58, 1079.4, 11692, 69646, 287400, 3246100];
const CLOT_LN = CLOT_R.map(Math.log);
/** The open share of the lumen a wall clot of height t (share of the diameter) leaves: the circular segment above it. */
export function clotOpenArea(t) {
  if (t <= 0) return 1;
  if (t >= 1) return 0;
  const th = 2 * Math.acos(1 - 2 * (1 - t));
  return (th - Math.sin(th)) / (2 * Math.PI);
}
/** A wall clot's viscous multiplier at height t (0..1), CLOT_R read on log R. */
export function clotViscous(t) {
  if (t <= 0) return 1;
  if (t >= 0.995) return Infinity;
  const last = CLOT_T.length - 1;
  if (t >= CLOT_T[last]) return Math.exp(CLOT_LN[last] + (CLOT_LN[last] - CLOT_LN[last - 1]) * (t - CLOT_T[last]) / (CLOT_T[last] - CLOT_T[last - 1]));
  let i = 1;
  while (CLOT_T[i] < t) i++;
  const u = (t - CLOT_T[i - 1]) / (CLOT_T[i] - CLOT_T[i - 1]);
  return Math.exp(CLOT_LN[i - 1] + (CLOT_LN[i] - CLOT_LN[i - 1]) * u);
}
/** A vessel's resistance multiplier for a ring narrowing s (share of the diameter) with a wall clot t in what it leaves open (share of that lumen's diameter): the viscous
 *  parts multiply (the clot's segment is the same shape in a narrower vein), and the jet loss is stenosisFactor's own, read on the open area that both leave (a ring narrowing
 *  of s leaves (1-s)^2 of it), so a narrowing alone is exactly stenosisFactor and a clot of the same open area loses as much at its ends. */
export function lumenFactor(s = 0, t = 0) {
  if (s >= 0.995 || t >= 0.995) return Infinity;
  if (t <= 0) return stenosisFactor(s);
  const open = Math.pow(1 - Math.max(0, s), 2) * clotOpenArea(t), sEq = 1 - Math.sqrt(open);
  const turb = sEq > 0.7 ? 1 + 3 * (sEq - 0.7) / 0.3 : 1;
  return (s > 0 ? 1 / Math.pow(1 - s, 4) : 1) * clotViscous(t) * turb;
}

/** Frank–Starling venous-return pump: flow (mL/s) and its derivative vs RA transmural pressure. */
export const HEART = { Qmax: 200, s: 2.5, P50: 0, Pc: 1.2, sc: 0.3 };
{
  // Solve P50 so that 83.33 mL/s flows at RA transmural 3.0 mmHg with Qmax 200.
  const f = 83.333 / HEART.Qmax;
  HEART.P50 = 3.0 + HEART.s * Math.log(1 / f - 1);
}
/** Right-heart output for an RA transmural pressure; pInlet is RA pressure relative to the chest (no pericardium). */
export function heartFlow(ptmRA, capacity, pInlet = ptmRA) {
  const f = sig((ptmRA - HEART.P50) / HEART.s);
  // Venous collapse at the thoracic inlet: below an RA pressure of about zero (relative to the chest) the heart can no longer
  // draw blood in (Guyton's venous-return plateau), so a starved heart pumps less instead of pulling RA negative.
  const g = sig((pInlet - HEART.Pc) / HEART.sc);
  const Q = capacity * HEART.Qmax * f * g;
  const dQ = capacity * HEART.Qmax * (f * (1 - f) / HEART.s * g + f * g * (1 - g) / HEART.sc);
  return [Q, dQ];
}

/** Right-heart filling pattern over the cardiac cycle (phase 0..1), mean 1. */
const RAW_G = (ph) => (ph < 0.35 ? 0 : 1.0 * Math.exp(-(((ph - 0.47) / 0.08) ** 2)) + 0.25 + 0.7 * Math.exp(-(((ph - 0.9) / 0.04) ** 2)));
const RAW_H = (ph) => (ph >= 0.04 && ph <= 0.36 ? Math.sin(Math.PI * (ph - 0.04) / 0.32) : 0);
function meanOf(fn) { let s = 0; const n = 2000; for (let i = 0; i < n; i++) s += fn((i + 0.5) / n); return s / n; }
const G_MEAN = meanOf(RAW_G), H_MEAN = meanOf(RAW_H);
export const fillShape = (ph) => RAW_G(ph) / G_MEAN;
export const systoleShape = (ph) => RAW_H(ph) / H_MEAN;
/** The arterial side of the beat (systolic-diastolic-pressure recs 1 to 5). The heart's one pump takes blood from the right atrium as
 *  the ventricles fill (fillShape); it reaches the aorta only in systole. Between the two it passes the lungs, a store that empties
 *  with time constant `lungTau` (pulmonary blood volume over its venous outflow: a breath's swing in right-heart output reaches the left
 *  ventricle damped and two to three beats late), then the ventricle, which ejects in the next systole what it filled over the last beat
 *  (Frank-Starling: this beat's stroke volume is the last beat's filling), shaped by systoleShape. The aorta and its branches are a
 *  compliance (topology AO, 1.8 mL/mmHg; total arterial compliance in an adult is about 1 to 2 mL/mmHg) drained by the arteriolar
 *  resistance (a Windkessel). The pressure an arm cuff reads adds the root's characteristic impedance `Zc` (mmHg·s/mL) times the flow
 *  being ejected (a three-element Windkessel), which lifts systolic without lowering diastolic. The MAP stays the true mean of the aortic
 *  pressure over the beat; systolic and diastolic are its peak (at the root) and its trough. Healthy about 119/78 (92), decompensated
 *  cirrhosis about 114/68 (82): the hyperdynamic circulation's low resistance lets the diastolic fall further between beats.
 *  (The aorta's compliance is the one it always had: a smaller one moved its share of the blood volume to the veins and every calibrated
 *  patient's pressures with it. Arterial compliance is reported raised in cirrhosis, Henriksen and colleagues, Am J Physiol 2001; it is not
 *  modelled, as it would move the same volume.) */
export const ARTERY = { Zc: 0.05, lungTau: 2.2 };

/** Systolic and diastolic (mmHg) for a mean aortic pressure `map` when no beat is running: the periodic solution of the same
 *  three-element Windkessel the beat runs, a stroke volume `sv` (mL) ejected by systoleShape every 60/hr s into compliance `C` (mL/mmHg)
 *  drained by conductance `G` (mL/s/mmHg), its mean set to `map`. Exact for a steady beat (no breath, linear compliance). */
const PULSE_N = 96;
const PULSE_OUT = { sbp: NaN, dbp: NaN };
export function pulseOf(map, sv, hr, C, G, Zc = ARTERY.Zc, out = PULSE_OUT) {
  if (!(sv > 0) || !(hr > 0) || !(C > 0) || !(G > 0)) { out.sbp = map; out.dbp = map; return out; }
  const T = 60 / hr, h = T / PULSE_N, k = Math.exp(-h * G / C), q = sv / T;
  // x: the aortic pressure above the arterioles' far end; one beat from x = 0 gives the periodic start x0 = x(T) / (1 - e^(-T/tau)).
  let x = 0;
  for (let i = 0; i < PULSE_N; i++) { const u = q * systoleShape((i + 0.5) / PULSE_N); x = x * k + (u / G) * (1 - k); }
  x = x / (1 - Math.pow(k, PULSE_N));
  let hi = -Infinity, lo = Infinity, sum = 0;
  for (let i = 0; i < PULSE_N; i++) {
    const u = q * systoleShape((i + 0.5) / PULSE_N);
    x = x * k + (u / G) * (1 - k);
    sum += x; if (x + Zc * u > hi) hi = x + Zc * u; if (x < lo) lo = x;
  }
  const mean = sum / PULSE_N;
  out.sbp = map + hi - mean; out.dbp = map + lo - mean;
  return out;
}
/** RA external-pressure modulation (x descent, a wave). */
export const raWave = (ph) => -2.5 * Math.exp(-(((ph - 0.2) / 0.07) ** 2)) + 2.5 * Math.exp(-(((ph - 0.88) / 0.04) ** 2));

/** Intra-abdominal pressure from ascites volume (mL). The term past 5 L was 0.8 (21 mmHg at 8.7 L, 34 at 12 L); 0.35 puts a tense belly
 *  of about 8.7 L (Luca 1994's mean drained) at 18 mmHg, as measured before paracentesis (median 18.5, IQR 18 to 22, n = 18, PMC12147347;
 *  grade C: small, partly ACLF in ICU), and 12 L at 26. Engine review F-11, 5 Dec 2026. */
export function iapFromAscites(V) {
  const L = Math.max(0, V) / 1000;
  return 5 + 1.2 * L + 0.35 * Math.pow(Math.max(0, L - 5), 1.5);
}

/** Seeded RNG (mulberry32). */
export function makeRng(seed) {
  let a = seed >>> 0;
  const rng = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  rng.state = () => a;
  rng.setState = (s) => { a = s >>> 0; };
  return rng;
}
