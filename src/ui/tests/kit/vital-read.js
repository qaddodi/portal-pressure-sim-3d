// @ts-check

// A vital sign as the bottom bar and Tests > Readouts show it: the model's own mean over a breath (metrics.vitals,
// engine.js controllers), so the number holds through each breath. Its red flag needs that mean past the cut-off, holds
// 1.5 s before it changes, and clears only a little inside the cut-off (hysteresis), so a patient sitting on a cut-off
// does not flicker red; a paused model takes its flag at once.
/** @import { VitalDef, VitalMetrics, VitalRead, VitalState } from './kit-types.d.ts' */
import { MAP_BETA_CUT, SBP_BETA_CUT } from '../../../engine/hales/portal/kidney-cuts.js';
import { TRANSFUSE } from '../../../engine/hales/portal/transfusion-cuts.js';
import { bedsideMean } from '../../../engine/hales/portal/bedside-mean.js';

export const VITAL_HOLD = 1500;

// x: the vital's own state ({ v: its VITALS entry }); now: ms; returns { v: the number to show, bad }.
export function vitalReading(/** @type {VitalState} */ x, /** @type {object} */ m,
  /** @type {boolean} */ running, /** @type {number} */ now) {
  const { v: def } = x, v = def.v(/** @type {VitalMetrics} */ (m));
  const r = x.read || (x.read = /** @type {VitalRead} */ ({ v: 0, bad: false }));   // alloc-rare: one reading record per vital, made the first time it is read, then written in place
  if (!Number.isFinite(v)) { x.bad = null; x.badNext = null; r.v = v; r.bad = false; return r; }
  let want = def.low ? (x.bad ? v < def.cut + def.hys : v < def.cut) : (x.bad ? v > def.cut - def.hys : v > def.cut);
  // (The blood pressure's second limit, the systolic: Baveno VIII 4.6 holds carvedilol at a systolic <90 or a MAP <65 mmHg.)
  const a = def.alt, av = a ? a.v(/** @type {VitalMetrics} */ (m)) : NaN;
  if (!want && Number.isFinite(av)) want = x.bad ? av < /** @type {{ cut: number, hys: number }} */ (a).cut + /** @type {{ hys: number }} */ (a).hys
    : av < /** @type {{ cut: number }} */ (a).cut;
  if (x.bad == null || !running) { x.bad = want; x.badNext = null; }
  else if (want !== x.bad) {
    if (x.badNext !== want) { x.badNext = want; x.badSince = now; }
    if (now - /** @type {number} */ (x.badSince) >= VITAL_HOLD) { x.bad = want; x.badNext = null; }
  } else x.badNext = null;
  r.v = v; r.bad = x.bad; r.s = def.s ? def.s(/** @type {VitalMetrics} */ (m)) : NaN;
  r.d = def.dia ? def.dia(/** @type {VitalMetrics} */ (m)) : NaN;
  return r;
}

// The vital signs the bottom bar, Tests > Readouts and a slide's vitals monitor show: id, short name, what it is, the value off the metrics, decimals,
// unit, the cut-off (low: a low value is the bad one) and the hysteresis that clears it.
export const VITALS = /** @type {VitalDef[]} */ ([
  // (The blood pressure as it is written at the bedside, systolic/diastolic (mean): 120/80 (93). The number the bar, the rail and the cut-off read
  // is the mean; s and dia give the other two (engine.js bpNow), and alt is the systolic's own limit.)
  { id: 'map', k: 'BP', title: 'Blood pressure', why: 'map', v: (m) => m.vitals?.map ?? m.map, s: (m) => m.vitals?.sbp ?? m.sbp, dia: (m) => m.vitals?.dbp ?? m.dbp,
    d: 0, u: 'mmHg', cut: MAP_BETA_CUT, low: true, hys: 2, alt: { v: (m) => m.vitals?.sbp ?? m.sbp, cut: SBP_BETA_CUT, hys: 3 } },
  { id: 'hr', k: 'HR', title: 'Heart rate', why: 'hr', v: (m) => m.vitals?.hr ?? m.hr, d: 0, u: '/min', cut: 110, hys: 3 },
  { id: 'co', k: 'CO', title: 'Cardiac output', why: 'co', v: (m) => m.vitals?.co ?? m.co, d: 1, u: 'L/min', cut: 8, hys: 0.2 },   // (the data card tile's top of normal: table-marks RATE.co)
  { id: 'ra', k: 'RA', title: 'Right atrial pressure', why: 'ra', hideKey: 'ra', v: (m) => m.vitals?.ra ?? m.ra, d: 1, u: 'mmHg', cut: 10, hys: 0.5 },
  // (to: where the reading is heading, the hemoglobin once the plasma has refilled after a bleed or a unit's extra plasma has gone,
  // engine.js RED: the bar prints it beside the number while the two differ, so a bleed shows on the hemoglobin at once.)
  { id: 'hb', k: 'Hb', title: 'Hemoglobin', why: 'hb', v: (m) => m.blood.hb, to: (m) => m.blood.hbSettled, d: 1, u: 'g/dL', cut: TRANSFUSE.lo, low: true, hys: 0.2 },
]);

/** The blood pressure as it is written at the bedside: systolic/diastolic (mean), "120/80 (93)". Where the other two are unknown the mean is the
 *  only number, and it is named as what it is, "MAP 93": a bare number under the name "blood pressure" would read as a systolic. */
export function bpText(/** @type {number | null | undefined} */ sbp, /** @type {number | null | undefined} */ dbp, /** @type {number | null | undefined} */ map) {
  if (!Number.isFinite(map)) return '—';
  const r = (/** @type {number | null | undefined} */ v) => String(Math.round(/** @type {number} */ (v)));
  // (The mean is worked from the two numbers as printed, so a physician's sum on them gives the third: 117/69 (85), never (84).)
  return Number.isFinite(sbp) && Number.isFinite(dbp) ? `${r(sbp)}/${r(dbp)} (${r(bedsideMean(Math.round(/** @type {number} */ (sbp)), Math.round(/** @type {number} */ (dbp))))})` : `MAP ${r(map)}`;
}
