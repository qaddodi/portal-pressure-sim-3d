// Copied from the 2D app at b3058ef3 (instruments.js, 8 lines). Kept here since 28 Nov 2026: edit this file directly.
export const SEV = ['ok', 'caution', 'danger', 'danger'];
export const GRADE = ['None', 'Small', 'Moderate', 'Large'];
export const GRADE_TIP = ['No free fluid', 'A small volume of free fluid', 'A moderate volume of free fluid', 'A large volume of free fluid'];
export const IAP_MAX = 30, IAP_BANDS = [[0, 12, 'ok'], [12, 20, 'caution'], [20, 30, 'danger']];
export const iapSev = (v) => (v >= 20 ? 'danger' : v >= 12 ? 'caution' : 'ok');
export const IAP_WORD = { ok: 'Normal', caution: 'High', danger: 'Very high' };
export const IAP_SAY = ['· normal', '· IAH', '· compartment syndrome'];
export const r1 = (x) => Math.round(x * 10) / 10;
