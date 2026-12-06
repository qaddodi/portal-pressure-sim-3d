// The grades a readout is judged by, and their cut-offs: a varix by its diameter, ascites by its volume. A leaf (it imports only the one rounding rule), so a
// page that names a cut-off or grades a number imports this and not the metrics module with everything it reads (metrics.js re-exports all of it).

import { tenths, tenth } from '../core/gap.js';

// The grades judge the number every readout prints (a diameter to 0.1 mm, a volume to 0.1 L), so "5.0 mm" is never Small
// and "5.0 L" never Grade 2.
// (tenths and tenth: the one rounding rule, core/gap.js.)
// A varix is graded by its size alone: None under 2.5 mm, Small under 5 mm, Large from 5 mm. There are no F-codes: they
// describe shape and red signs as well as size, and the model reads size only.
export const VARIX_NONE_MM = 2.5;
export const VARIX_LARGE_MM = 5;
// (The grades are three shared, frozen records: nothing writes to one, and each reader copies what it keeps.)
const VARIX_NONE = Object.freeze({ label: 'None' }), VARIX_SMALL = Object.freeze({ label: 'Small' }), VARIX_LARGE = Object.freeze({ label: 'Large' });
export function varixGrade(d0) {
  const d = Number.isFinite(d0) ? tenth(d0) : d0;
  if (d < VARIX_NONE_MM) return VARIX_NONE;
  if (d < VARIX_LARGE_MM) return VARIX_SMALL;
  return VARIX_LARGE;
}
const ASC_0 = Object.freeze({ grade: 0, label: 'None' }), ASC_1 = Object.freeze({ grade: 1, label: 'Grade 1 (ultrasound only)' });
const ASC_2 = Object.freeze({ grade: 2, label: 'Grade 2 (moderate)' }), ASC_3 = Object.freeze({ grade: 3, label: 'Grade 3 (tense)' });
// (The grades' volume cut-offs in mL, one list: Grade 1 from 150, Grade 2 from 1,500, Grade 3 from 5,000; the Work-backward search reads the same ones.)
export const ASCITES_CUTS = Object.freeze([150, 1500, 5000]);
export function ascitesGrade(V0) {
  const V = Number.isFinite(V0) ? tenths(V0 / 1000) * 100 : V0;
  if (V < ASCITES_CUTS[0]) return ASC_0;
  if (V < ASCITES_CUTS[1]) return ASC_1;
  if (V < ASCITES_CUTS[2]) return ASC_2;
  return ASC_3;
}
