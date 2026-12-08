// "Try a case" (review T1, 15 Nov 2026): readings a learner can load into From readings to see the search recover a known patient.
// Each case names its own textbook patient in the search's terms (a family `f` of inverse-families.js at severities `p` on the library's grid), and its
// readings are that patient run through the engine (inverse-try-readings.js, written by scripts/gen-inverse-library.mjs), keeping only the readings
// listed in `keys` and rounding them as a clinician would write them. So the readings move with the engine and always belong to the case's own
// lesion; they are never typed by hand (until 6 Dec they were, fitted to an old engine, and three cases came to lead with another lesion).
// `leads` is what the search must list first (test/inverse-try-cases.mjs ranks them), `note` the one thing the case teaches.
import { deepFreeze } from '../core/physiology.js';
import { ASCITES_CUTS, VARIX_NONE_MM, VARIX_LARGE_MM } from './metrics.js';
import { TRY_READINGS } from './inverse-try-readings.js';

export const CASES = Object.freeze([
  { id: 'normal', label: 'Normal liver', f: 'none', p: {}, leads: ['none'], note: 'Every reading is normal, so no lesion is needed.',
    keys: ['whvp', 'fhvp', 'ra', 'lsm', 'plt', 'spleen', 'asc', 'varix'] },
  { id: 'compensated', label: 'Compensated cirrhosis with portal hypertension', f: 'sinus', p: { sinus: 0.55 }, leads: ['sinus'], note: 'A raised WHVP with a normal FHVP places the resistance in the sinusoids.',
    keys: ['whvp', 'fhvp', 'ra', 'lsm', 'plt', 'spleen', 'varix'] },
  { id: 'decompensated', label: 'Decompensated cirrhosis', f: 'sinus', p: { sinus: 1 }, leads: ['sinus'], note: 'Ascites with a high SAAG, splenomegaly and a high WHVP: one lesion explains all of it.',
    keys: ['whvp', 'fhvp', 'ra', 'lsm', 'plt', 'spleen', 'asc', 'saag', 'varix'] },
  { id: 'psvd', label: 'Porto-sinusoidal vascular disorder', f: 'presin', p: { presin: 0.75 }, leads: ['pvt', 'presin'], note: 'A near-normal HVPG and LSM with a large spleen and a high SSM point to presinusoidal resistance. A portal vein clot gives the same readings and is the commoner cause, so it is named first.',
    keys: ['whvp', 'fhvp', 'ra', 'lsm', 'ssm', 'spleen', 'plt', 'varix'] },
  { id: 'pvt', label: 'Chronic portal vein thrombosis', f: 'pvt', p: { pvt: 1 }, leads: ['pvt'], note: 'Almost no flow in the portal vein, with normal hepatic venous pressures and a normal LSM.',
    keys: ['whvp', 'fhvp', 'lsm', 'spleen', 'plt', 'pvVel', 'varix'] },
  { id: 'ivcweb', label: 'IVC web', f: 'ivcweb', p: { ivcweb: 0.55 }, leads: ['ivcweb'], note: 'The hepatic venous pressures are high because the suprahepatic IVC is stenosed; the RA pressure is normal.',
    keys: ['whvp', 'fhvp', 'ivc', 'ra', 'asc', 'lsm'] },
  { id: 'rhf', label: 'Cardiac congestion (right heart failure)', f: 'rhf', p: { rhf: 0.65 }, leads: ['rhf'], note: 'The FHVP rises with the RA pressure. Right heart failure leads; the model cannot separate it from constriction, a rarer cause.',
    keys: ['whvp', 'fhvp', 'ra', 'lsm', 'asc', 'saag', 'plt', 'spleen'] },
  { id: 'cirrhosis-rhf', label: 'Cirrhosis with right heart failure', f: 'sinus+rhf', p: { sinus: 0.6, rhf: 0.4 }, leads: ['sinus+rhf'], note: 'A WHVP far above the FHVP, and both high: two lesions are needed.',
    keys: ['whvp', 'fhvp', 'ra', 'lsm', 'plt', 'spleen', 'asc'] },
]);

const gradeOf = (v, cuts) => cuts.filter((c) => v >= c).length;
// How each reading is written down: pressures in whole mmHg, a stiffness to a tenth under 10 kPa and whole above, the spleen in whole cm, platelets to
// the nearest 5, the SAAG and ascitic protein to a tenth, the velocity whole, ascites and varices as the grade a person would choose.
const WRITE = {
  lsm: (v) => (v < 10 ? Math.round(v * 10) / 10 : Math.round(v)), ssm: Math.round, spleen: Math.round, plt: (v) => Math.round(v / 5) * 5,
  saag: (v) => Math.round(v * 10) / 10, asctp: (v) => Math.round(v * 10) / 10, pvVel: Math.round,
  asc: (v) => gradeOf(v, ASCITES_CUTS), varix: (v) => gradeOf(v, [VARIX_NONE_MM, VARIX_LARGE_MM]),
};
/** Case `c`'s readings from the engine's readings `r` of its patient (inverse-run.js readingsOf): its keys only, written down. */
export const caseReadings = (c, r) => Object.fromEntries(c.keys.filter((k) => r[k] != null).map((k) => [k, (WRITE[k] || Math.round)(r[k])]));

/** What the screen loads: { id, label, f, p, leads, note, readings }. */
export const TRY_CASES = Object.freeze(CASES.map(({ keys, ...c }) => Object.freeze({ ...c, readings: Object.freeze({ ...(TRY_READINGS[c.id] || {}) }) })));

// Constant tables, frozen all the way down (core/physiology.js deepFreeze; test/frozen-constants.mjs).
for (const t of [CASES, TRY_CASES]) deepFreeze(t);
