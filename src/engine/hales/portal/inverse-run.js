// Work backward: one virtual patient run to the readings the search compares (the shipped library is made with this, and the worker's live
// refinement runs it). The patient is loaded exactly as the app loads a patient (Engine.loadPreset with a patient made from the family's
// settings), so the readings the search predicted are the ones the figure shows when the scenario is opened.

import { Engine } from './engine.js';
import { computeMetrics } from './metrics.js';
import { presetFromPatch } from './scenario.js';
import { patientOf } from './inverse-families.js';

import { tenth as r1 } from '../core/gap.js';   // (as the tiles print it: the one rounding rule)

/** The readings of a metrics record: pressures to a tenth (as every screen prints them), the stiffnesses, the spleen, the fluid and the Doppler. `extra`: what the engine gives beyond the metrics (the splenic vein, the artery). */
export function readingsOf(m, extra = {}) {
  const peaks = m.tips && m.tips.peaks ? m.tips.peaks : null;   // (the stent's three Doppler points as the scanner reads them: portal end, middle, hepatic end; null when no stent is open)
  const v = (x) => (Number.isFinite(x) ? Math.round(x) : null);
  return {
    whvp: r1(m.whvp), fhvp: r1(m.fhvp), hvpg: r1(m.hvpg), pv: r1(m.pv), ppg: r1(m.ppg), ra: r1(m.ra), ivc: r1(m.ivc),
    lsm: r1(m.lsm), ssm: m.ssm == null ? null : Math.round(m.ssm), spleen: r1(m.spleen.length), plt: Math.round(m.spleen.platelets),
    asc: Math.round(m.ascites.volume), saag: r1(m.ascites.saag), asctp: m.ascites.totalProtein == null || !(m.ascites.volume >= 150) ? null : r1(m.ascites.totalProtein), pvVel: Math.round(m.pvVelMean), varix: r1(m.varix.d), co: r1(m.co),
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

/** The readings of family `f` at settings `p`. About a quarter of a second on a laptop. */
export function runPatient(f, p) {
  const { patch, days, volume } = patientOf(f, p);
  const e = new Engine();
  e.loadPreset(null, { preset: presetFromPatch({ id: 'inverse-run', patch, days, volume }) });
  const m = computeMetrics(e), svVel = e.dopplerVelocity('SV_MID');
  return readingsOf(m, { svVel, ...arteryWave(e) });
}
