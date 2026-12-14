// The one mean arterial pressure the printed pages say. A blood pressure is written "117/69 (85)": the bracket is worked from the two numbers as printed (engine bedside-mean.js: diastolic
// plus a third of the pulse pressure), so a physician's sum on them gives the third. The words (text/tokens.ts), the summary table (talk/table-model.ts) and the vitals monitor
// (charts/vitals/model.ts printed) all ask this one function, so a patient's MAP is never two numbers on one page (Kidney 3 and 5: 85 in the words and 84 on the monitor; Albumin 7: 120 and 121,
// review items F4, 14 Dec 2026). Where the other two are unknown the model's own MAP stands, rounded.
import { bedsideMean } from '../../engine/hales/portal/bedside-mean.js';

/** The mean as the blood pressure prints it in its brackets, whole mmHg: from the printed systolic and diastolic, else the model's MAP. */
export const meanOf = (sbp: number | null | undefined, dbp: number | null | undefined, map: number): number =>
  (Number.isFinite(sbp) && Number.isFinite(dbp) ? Math.round(bedsideMean(Math.round(sbp!), Math.round(dbp!))) : Math.round(map));
