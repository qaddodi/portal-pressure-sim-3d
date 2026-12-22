// Constitutive laws (blueprint §7.3). Pure functions, no state.

// A constant table is frozen all the way down, so nothing that imports it (a test, a spike, a script, the app) can change it for every
// engine in the process: one that wants other constants for one engine says so to that engine. test/frozen-constants.mjs fails on an
// exported table that is not frozen. Typed arrays, Maps and Sets cannot be frozen and are left as they are; functions are not entered.
export function deepFreeze(o) {
  if (o === null || typeof o !== 'object' || Object.isFrozen(o) && !hasOpenChild(o)) return o;
  if (ArrayBuffer.isView(o) || o instanceof Map || o instanceof Set) return o;
  Object.freeze(o);
  for (const v of Object.values(o)) deepFreeze(v);
  return o;
}
const hasOpenChild = (o) => Object.values(o).some((v) => v !== null && typeof v === 'object' && !ArrayBuffer.isView(v) && !(v instanceof Map) && !(v instanceof Set) && !Object.isFrozen(v));

export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const sig = (x) => 1 / (1 + Math.exp(-x));

const AREA_MIN = 0.004;
/** Normalized lumen area vs transmural pressure (tube law). Collapses below ~0.5 mmHg. */
export function tubeArea(ptm, kd = 0.03) {
  const s = sig((ptm - 0.5) / 0.6);
  return Math.max(AREA_MIN, s * (1 + kd * Math.max(0, ptm)));
}

/** Resistance multiplier from both ends' transmural pressures, relative to reference. */
export function tubeResistanceFactor(ptmFrom, ptmTo, refFrom, refTo, kd) {
  const a1 = tubeArea(refFrom, kd) / tubeArea(ptmFrom, kd);
  const a2 = tubeArea(refTo, kd) / tubeArea(ptmTo, kd);
  return Math.min(TUBE_R_CAP, 0.5 * (a1 * a1 + a2 * a2));
}
/** tubeResistanceFactor with the two reference areas already worked out (tubeArea at refFrom and refTo): the same arithmetic. */
export function tubeResistanceOnAreas(ptmFrom, ptmTo, areaFrom, areaTo, kd) {
  const a1 = areaFrom / tubeArea(ptmFrom, kd);
  const a2 = areaTo / tubeArea(ptmTo, kd);
  return Math.min(TUBE_R_CAP, 0.5 * (a1 * a1 + a2 * a2));
}
/** The most a collapsed tube's resistance rises over its reference (tubeResistanceFactor's ceiling: a shut vein still leaks). */
export const TUBE_R_CAP = 2500;

// ── A collapsible vein's flow (engine.js computeG, 'vein' and 'diode') ──
// Two transmural pressures set it: u at the upstream end and d at the downstream end (u >= d; both over the pressure outside the vein). The two-end
// tube law, flow (u - d) / tubeResistanceFactor(u, d), lets the flow FALL as d falls past a point: the outlet narrows faster than the drop across it
// grows. No collapsible tube does that. Its flow is limited there instead (the choke, the flow limitation of a Starling resistor), and rises no more as
// the outlet pressure falls. So the vein's flow is the most the two-end law gives for any outlet pressure between d and u (vein law): it rises as d
// falls, and holds once d passes the choke. That makes the flow monotone in both pressures by construction, whatever the vein's references: a lower
// outlet only widens the range the maximum is taken over, and the two-end law rises with u at any fixed outlet pressure. Then, once the outlet has
// collapsed (d < 0) under an open inlet (u > 0), the flow hands over within WF_BAND mmHg to the Starling resistor's, u over the inlet's own
// resistance, wherever that is the larger (the hand-over computeG had; it adds to the flow, so it keeps both monotonies). Where u <= 0 the inlet is
// shut as well and there is no Starling flow: the vein only leaks.
// (Before 5 Dec 2026 the law used the two-end flow as it stood: it fell to about a third over the last mmHg before collapse and rose again after, and
// the free hepatic pressure, the HVPG and the PPG stepped 0.3 to 0.5 mmHg where the hepatic veins and the abdominal IVC began to collapse in ascites.)

/** How far (mmHg) below the outside pressure a vein's outlet goes before its flow is wholly the collapsed (Starling) vein's. A vein flattens over a
 *  few mmHg of negative transmural pressure, not at one point. (Main's computeG handed over within 1 mmHg. Under the monotone law that hand-over is
 *  the law's only steep part, and at 1 mmHg the four hepatic veins, collapsing together near 6 L of ascites in the healthy liver, stalled the free
 *  hepatic pressure for 0.15 L, down 0.014 mmHg, before it climbed again; at 2 mmHg it climbs throughout, test/collapse-monotone.mjs.) */
export const WF_BAND = 2;

/** The two-end tube law's flow, in units of the vein's own conductance at its references: (u - d) / tubeResistanceFactor(u, d). */
export function tubeFlow(u, d, refUp, refDn, kd) {
  return (u - d) / tubeResistanceFactor(u, d, refUp, refDn, kd);
}

/** The choke: the outlet transmural pressure at which the two-end flow peaks as the outlet pressure falls from u. Past it the flow is limited
 *  (veinFlow). Below the floor (the outlet at its smallest area, or the resistance at TUBE_R_CAP) the two-end resistance is constant, and the flow
 *  only grows with the drop, so the peak is sought between the floor and u (golden-section search). The tube law bends at a transmural pressure of 0
 *  (its wall stiffens only above it), and an inlet just open gives the flow a peak on each side of the bend: side 'up' is the one between the bend and
 *  u (or the only one, for u <= 0), side 'down' the one between the floor and the bend (-Infinity for u <= 0). On each side the flow rises to its peak
 *  and falls. -Infinity where the whole range is on the floor: an inlet so far collapsed that the vein only leaks. (One peak sought over the whole range
 *  found the higher one, and the flow fell by up to 7.5e-5 of itself over the dip between them: independent review, 6 Dec 2026.) */
export function chokePtm(u, refUp, refDn, kd, side = 'up') {
  const br = chokeBracket(u, refUp, refDn, kd);
  if (!br) return -Infinity;
  if (side === 'down') return u > 0 ? peakIn(u, br.A, br.b, kd, br.floor, 0, 40) : -Infinity;
  return peakIn(u, br.A, br.b, kd, u > 0 ? Math.max(0, br.floor) : br.floor, u, 40);
}
/** (chokePtm's range: the two-end resistance's inlet term A and outlet reference area squared b, and the floor; null where u is on the floor.) */
function chokeBracket(u, refUp, refDn, kd) {
  const au = tubeArea(refUp, kd) / tubeArea(u, kd), A = au * au, b = tubeArea(refDn, kd) ** 2;
  if (A >= 2 * TUBE_R_CAP) return null;
  // (the floor: where the outlet's area brings the resistance to its cap, or its own least area if that comes first; always below 0, where the area
  // is the bare sigmoid)
  const af = Math.max(AREA_MIN, Math.sqrt(b / (2 * TUBE_R_CAP - A)));
  const floor = 0.5 + 0.6 * Math.log(af / (1 - af));
  return floor < u ? { A, b, floor } : null;
}
/** (Golden-section search for the two-end flow's peak in [lo, hi], n steps.) */
function peakIn(u, A, b, kd, lo, hi, n) {
  const q = (d) => { const a = tubeArea(d, kd); return (u - d) / Math.min(TUBE_R_CAP, 0.5 * (A + b / (a * a))); };
  const g = 0.6180339887;
  let c1 = hi - g * (hi - lo), c2 = lo + g * (hi - lo), q1 = q(c1), q2 = q(c2);
  for (let i = 0; i < n; i++) {
    if (q1 > q2) { hi = c2; c2 = c1; q2 = q1; c1 = hi - g * (hi - lo); q1 = q(c1); }
    else { lo = c1; c1 = c2; q1 = q2; c2 = lo + g * (hi - lo); q2 = q(c2); }
  }
  return 0.5 * (lo + hi);
}

/** A collapsible vein's flow (the law above), in units of its own conductance at its references, for an upstream transmural pressure u and a
 *  downstream one d (u >= d), given its chokes on each side of the bend, c and c2 (chokePtm, or a vein's ChokeTable). */
export function veinFlow(u, d, refUp, refDn, kd, c = chokePtm(u, refUp, refDn, kd), c2 = chokePtm(u, refUp, refDn, kd, 'down')) {
  // (tubeFlow's arithmetic, each area once: computeG asks it of every vein near or past its choke at every step)
  const ai = tubeArea(refUp, kd) / tubeArea(u, kd), A = ai * ai, ao = tubeArea(refDn, kd);
  const T = (a) => Math.min(TUBE_R_CAP, 0.5 * (A + (ao / a) ** 2));
  // (The most the two-end flow gives between d and u: its own where it still rises as d falls, a peak's once d is past it. On the floor it is the leak,
  // the drop over the resistance at the outlet's least area, which grows with the drop.)
  let q = (u - d) / T(tubeArea(d, kd));
  if (d < c) q = Math.max(q, (u - c) / T(tubeArea(c, kd)));
  if (d < c2) q = Math.max(q, (u - c2) / T(tubeArea(c2, kd)));
  if (d < 0 && u > 0) {
    const w = Math.min(1, -d / WF_BAND), qs = u / Math.min(TUBE_R_CAP, A);   // (the Starling resistor's: u over the vein's resistance with both ends at u)
    if (qs > q) q += w * (qs - q);
  }
  return q;
}

/** One vein's choke as a function of its upstream transmural pressure (computeG reads it for every vein at every step, and chokePtm costs a search).
 *  choke(u): from a table of chokePtm on a CHOKE_GRID mmHg grid, filled as it is needed, linear between its points; within CHOKE_NEAR of the true
 *  choke (the choke's flow is a maximum, so the error in that flow is second order). Good enough to tell a vein well short of its choke, whose flow is
 *  the two-end law's alone. near(u, c): the choke itself, from that estimate, by a search within CHOKE_NEAR of it, for a vein whose outlet is near or
 *  past it, whose flow the choke sets. (Read from the table alone, the flow fell by up to 1e-4 of itself as the outlet passed the choke where the
 *  tube law bends, at 0 mmHg, and the table's line cuts the corner.) Off the table, or beside a point with no choke, chokePtm itself. */
export class ChokeTable {
  constructor(refUp, refDn, kd) {
    this.refUp = refUp; this.refDn = refDn; this.kd = kd;
    const n = Math.round((CHOKE_U1 - CHOKE_U0) / CHOKE_GRID) + 1;
    this.tab = { up: new Float64Array(n).fill(NaN), down: new Float64Array(n).fill(NaN) };
  }
  at(side, i) {
    const t = this.tab[side];
    let c = t[i];
    if (c !== c) c = t[i] = chokePtm(CHOKE_U0 + i * CHOKE_GRID, this.refUp, this.refDn, this.kd, side);
    return c;
  }
  choke(u, side = 'up') {
    if (side === 'down' && !(u > 0)) return -Infinity;
    const s = (u - CHOKE_U0) / CHOKE_GRID, i = Math.floor(s);
    if (!(i >= 0 && i < this.tab.up.length - 1)) return chokePtm(u, this.refUp, this.refDn, this.kd, side);
    const c0 = this.at(side, i), c1 = this.at(side, i + 1);
    if (c0 === -Infinity || c1 === -Infinity) return chokePtm(u, this.refUp, this.refDn, this.kd, side);
    return c0 + (s - i) * (c1 - c0);
  }
  /** The chokes computeG uses for a vein with transmural pressures u and d, on the side of the bend asked: the table's, refined (near) where d is
   *  within CHOKE_NEAR of it or past it. */
  chokeAt(u, d, side = 'up') {
    const c = this.choke(u, side);
    return d < c + CHOKE_NEAR ? this.near(u, c, side) : c;
  }
  near(u, c, side = 'up') {
    if (c === -Infinity) return c;
    const br = chokeBracket(u, this.refUp, this.refDn, this.kd);
    if (!br) return -Infinity;
    const lo = Math.max(br.floor, c - CHOKE_NEAR, side === 'up' && u > 0 ? 0 : -Infinity), hi = Math.min(side === 'down' ? 0 : u, c + CHOKE_NEAR);
    const kd = this.kd, { A, b } = br;
    if (!(hi > lo)) return Math.max(lo, Math.min(hi, c));
    // Newton's method on the slope of the log of the two-end flow, from the table's choke (three steps take it from the table's error, under 0.02 mmHg,
    // to rounding); a search of the bracket where it cannot (a step out of the bracket, a slope that does not turn, the floor's cap, the bend at 0).
    let d = Math.min(hi, Math.max(lo, c));
    for (let i = 0; i < 4; i++) {
      const z = Math.exp(-(d - 0.5) / 0.6), sg = 1 / (1 + z), s1 = sg * (1 - sg) / 0.6, s2 = s1 * (1 - 2 * sg) / 0.6;
      const g = d > 0 ? 1 + kd * d : 1, k = d > 0 ? kd : 0;
      const a = sg * g, a1 = s1 * g + sg * k, a2 = s2 * g + 2 * s1 * k;
      const T = 0.5 * (A + b / (a * a));
      if (a <= AREA_MIN || T >= TUBE_R_CAP) break;
      const T1 = -b * a1 / (a * a * a), T2 = 3 * b * a1 * a1 / (a * a * a * a) - b * a2 / (a * a * a), r = 1 / (u - d);
      const f1 = -r - T1 / T, f2 = -r * r - (T2 / T - (T1 / T) ** 2);
      if (!(f2 < 0)) break;
      const dn = d - f1 / f2;
      if (!(dn > lo && dn < hi) || (dn > 0) !== (d > 0)) break;
      if (Math.abs(dn - d) < 1e-11) return dn;
      d = dn;
    }
    return peakIn(u, A, b, kd, lo, hi, 30);
  }
}
/** How far (mmHg) the table's choke may be from the true one. */
export const CHOKE_NEAR = 0.05;
const CHOKE_U0 = -4, CHOKE_U1 = 80, CHOKE_GRID = 0.05;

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
/** The share of the stroke volume ejected by phase ph (0 to 1): systoleShape's integral from the beat's start (its half sine, closed form). */
export const systoleDone = (ph) => (ph <= 0.04 ? 0 : ph >= 0.36 ? 1 : 0.32 / Math.PI * (1 - Math.cos(Math.PI * (ph - 0.04) / 0.32)) / H_MEAN);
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

// Constant tables, frozen all the way down (core/physiology.js deepFreeze; test/frozen-constants.mjs).
for (const t of [HEART, ARTERY]) deepFreeze(t);
