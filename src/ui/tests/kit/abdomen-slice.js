export const SEV = ['ok', 'caution', 'danger', 'danger'];
export const GRADE = ['None', 'Small', 'Moderate', 'Large'];
export const GRADE_TIP = ['No free fluid', 'A small volume of free fluid', 'A moderate volume of free fluid', 'A large volume of free fluid'];
export const IAP_HIGH = 12, IAP_VERY_HIGH = 20, IAP_MAX = 30;
export const IAP_BANDS = /** @type {const} */ ([[0, IAP_HIGH, 'ok'], [IAP_HIGH, IAP_VERY_HIGH, 'caution'], [IAP_VERY_HIGH, IAP_MAX, 'danger']]);
export const iapSev = (v) => (v >= IAP_VERY_HIGH ? 'danger' : v >= IAP_HIGH ? 'caution' : 'ok');
// Kirkpatrick et al. 2013, Table 1 (PMID 23673399). A pressure band alone cannot establish a clinical syndrome.
export const IAP_WORD = { ok: 'Normal', caution: 'High', danger: 'Very high' };
/** Keep whole mmHg unless that would cross a band. If even a tenth crosses it, show the upper bound. */
export function iapReading(v) {
  const sev = iapSev(v), whole = Math.round(v);
  const shown = iapSev(whole) === sev ? whole : Math.round(v * 10) / 10;
  const bound = iapSev(shown) !== sev;
  return { n: bound ? `<${whole}` : String(shown), sev, word: IAP_WORD[sev], position: bound ? v : shown };
}
export const r1 = (x) => Math.round(x * 10) / 10;
