// Work backward: one virtual patient run to the readings the search compares (the shipped library is made with this, and the worker's live
// refinement runs it). The patient is loaded exactly as the app loads a patient (Engine.loadPreset with a patient made from the family's
// settings), so the readings the search predicted are the ones the figure shows when the scenario is opened.

import { Engine } from './engine.js';
import { computeMetrics } from './metrics.js';
import { presetFromPatch } from './scenario.js';
import { patientOf, stepsOf } from './inverse-families.js';
import { AFTER_OF, afterKey } from './inverse.js';
import { replaySteps } from './yours.js';
import { ASCITES_CUTS } from './grades.js';

import { tenth as r1 } from '../core/gap.js';   // (as the tiles print it: the one rounding rule)

/** The readings of a metrics record: pressures to a tenth (as every screen prints them), the stiffnesses, the spleen, the fluid and the Doppler. `extra`: what the engine gives beyond the metrics (the splenic vein, the artery). */
/** The least ascites (mL) a tap can sample, the first ascites grade's lower edge: below it the patient gives no SAAG and no ascitic protein (inverse.js tapResid reads the same edge). */
export const TAP_ML = ASCITES_CUTS[0];
export function readingsOf(m, extra = {}) {
  const peaks = m.tips && m.tips.peaks ? m.tips.peaks : null;   // (the stent's three Doppler points as the scanner reads them: portal end, middle, hepatic end; null when no stent is open)
  const v = (x) => (Number.isFinite(x) ? Math.round(x) : null);
  // Only what a catheter, probe or tap could take from this patient (outside review, 11 Dec 2026): with no hepatic vein to enter (every one shut) the engine marks the
  // HVPG unmeasurable (metrics hvpgValid), so the wedged and free pressures and their gradient are not readings (they were scored all the same: WHVP 29.3, FHVP 28.5,
  // HVPG 0.8 with all three veins shut); with too little fluid to tap there is no SAAG and no ascitic protein (the SAAG was scored at no ascites: 2.6 in the healthy patient).
  const hv = m.hvpgValid !== false, tap = m.ascites.volume >= TAP_ML;
  return {
    whvp: hv ? r1(m.whvp) : null, fhvp: hv ? r1(m.fhvp) : null, hvpg: hv ? r1(m.hvpg) : null, pv: r1(m.pv), ppg: r1(m.ppg), ra: r1(m.ra), ivc: r1(m.ivc),
    lsm: r1(m.lsm), ssm: m.ssm == null ? null : Math.round(m.ssm), spleen: r1(m.spleen.length), plt: Math.round(m.spleen.platelets),
    asc: Math.round(m.ascites.volume), saag: tap && Number.isFinite(m.ascites.saag) ? r1(m.ascites.saag) : null, asctp: m.ascites.totalProtein == null || !tap ? null : r1(m.ascites.totalProtein), pvVel: Math.round(m.pvVelMean), varix: r1(m.varix.d), co: r1(m.co),
    svVel: v(extra.svVel), tipsMid: peaks ? v(peaks[1]) : null, tipsProx: peaks ? v(peaks[0]) : null, tipsDist: peaks ? v(peaks[2]) : null, haPsv: v(extra.haPsv), haEdv: v(extra.haEdv),
  };
}

/** The hepatic artery's peak systolic and end-diastolic velocity (cm/s): the quiet settle has no beat, so the beat is switched on, run two seconds to settle and read over four (0.13 s of work; the 40 s bedside run gives the same within 2 cm/s). Last, because it moves the engine on. */
export function arteryWave(e) {
  e.beat = true;
  const dt = 0.008;
  for (let t = 0; t < 2; t += dt) e.step(dt);
  let hi = -Infinity, lo = Infinity;
  for (let t = 0; t < 4; t += dt) { e.step(dt); const x = e.dopplerVelocity('A_HEP'); if (x > hi) hi = x; if (x < lo) lo = x; }
  return { haPsv: hi, haEdv: lo };
}

/** The readings of family `f` at settings `p`: 0.2 s with no ascites to 25 s while a large one fills, on a laptop (11 Dec 2026). `artery` false skips the beat the hepatic
 *  artery's velocities need (0.11 to 0.13 s of every run; the outside review measured 815 to 736 ms median): the live fit asks for it only when an artery velocity was entered,
 *  and the two are null without it. Every other reading is the same either way (the beat runs last). */
export function runPatient(f, p, { artery = true, quick = true } = {}) {
  const e = loadPoint(f, p, quick);
  const m = computeMetrics(e), svVel = e.dopplerVelocity('SV_MID');
  if (!('stentd' in p)) return readingsOf(m, { svVel, ...(artery ? arteryWave(e) : {}) });
  // A paired TIPS study (inverse.js normalise: pair): the readings before, then the patient's steps (the stent put in, the volume taken on: inverse-families.js stepsOf)
  // replayed exactly as an opened patient replays them (yours.js replaySteps), and the after column read from that. The artery's beat, when asked for, is read before.
  const before = readingsOf(m, { svVel, ...(artery ? arteryWave(e) : {}) });
  e.beat = false;
  replaySteps(e, stepsOf(p));
  return { ...before, ...afterOf(readingsOf(computeMetrics(e))) };
}
/** The after column of a paired study from the readings of the patient after its steps: the pressures as their after twins, and the stent's velocities. */
export const afterOf = (r) => ({ ...Object.fromEntries(AFTER_OF.map((k) => [afterKey(k), r[k]])), tipsMid: r.tipsMid, tipsProx: r.tipsProx, tipsDist: r.tipsDist });
/** A fresh engine with family `f`'s patient at settings `p` loaded, on the fit's clock when `quick`. */
export function loadPoint(f, p, quick = true) {
  const { patch, days, volume } = patientOf(f, p);
  const e = new Engine();
  if (quick) e.clockTol = FIT_CLOCK_TOL;
  e.loadPreset(null, { preset: presetFromPatch({ id: 'inverse-run', patch, days, volume }) });
  e.clockTol = undefined;
  return e;
}
/** The readings of point `pt` ({ f, p }) under the facts of a request (inverse.js normalise): the worker's one call. The artery's beat runs only when an artery velocity was entered. */
export const runPoint = (pt, facts = {}) => runPatient(pt.f, pt.p, { artery: !!facts.ha });

/** How still the disease clock's relaxations must be in the patients the fit runs (Engine clockTol), in mmHg a step: 1e-3, not SETTLE_QUICK_TOL's 1e-5 (the slow
 *  organs read the pressures through day-long lags, and the load ends in a full settle). Measured 11 Dec 2026 over all 894 library patients against the full clock:
 *  library regenerated in half the time, every reading within half an allowed error (test/inverse-quick-clock.mjs keeps a sample). Cutting each relaxation to one step was
 *  4 to 7 times faster but ran away in a severe IVC web with tense ascites (pressures past -1,000 mmHg), and growing a patient on from its neighbour's state missed by one
 *  to three allowed errors on all but a small step up, so neither is used. `quick` false runs the clock as every preset does. */
export const FIT_CLOCK_TOL = 1e-3;
