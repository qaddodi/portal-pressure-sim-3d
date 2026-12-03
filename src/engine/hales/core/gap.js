// The one rounding rule of every printed reading (engine review M8, 3 Dec 2026): to d decimals as toFixed prints it, a tie going away from zero, decided on the exact
// value of the double. There were three: Math.round(v * 10) / 10 here (a tie up, and on the product, so r1(16.45) read 16.5 where the card printed 16.4), the
// metrics' private tenths (this one), and the dead band's Math.round (a tie up). 800 of 200,001 values disagreed, and a gradient of −0.04 read −0.

/** The integer n for which n / 10 is nearest v, as v.toFixed(1) decides it, without the string. Checked against toFixed over millions of values, ties included. */
export function tenths(v) {
  const a = v < 0 ? -v : v + 0;
  const n = a * 10, f = Math.floor(n), d = n - f;
  let k;
  if (d < 0.499999 || d > 0.500001) k = d < 0.5 ? f : f + 1;
  else {
    // (A tie to the double's precision: 20a against 2f + 1, exactly, by two-sum.)
    const x = 16 * a, y = 4 * a, p = x + y, bb = p - x, e = (x - (p - bb)) + (y - bb), q = p - (2 * f + 1);
    k = q > 0 || (q === 0 && e >= 0) ? f + 1 : f;
  }
  return v < 0 && k !== 0 ? -k : k;
}
/** The integer n for which n / 10^d is nearest v, as v.toFixed(d) decides it (d 0 and 1 without a string; others through toFixed). Never −0. */
export function nths(v, d = 1) {
  if (!Number.isFinite(v)) return v;
  if (d === 1) return tenths(v);
  if (d === 0) { const a = v < 0 ? -v : v, f = Math.floor(a), k = a - f >= 0.5 ? f + 1 : f; return v < 0 && k !== 0 ? -k : k; }
  const k = Math.round(+Math.abs(v).toFixed(d) * 10 ** d);
  return v < 0 && k !== 0 ? -k : k;
}
/** v as printed to one decimal, as a number (never −0). */
export const tenth = (v) => (Number.isFinite(v) ? tenths(v) / 10 : v);

// A pressure gradient as the screen shows it: the difference of the two readings as displayed (one decimal), so a card
// that reads WHVP 16.4 and FHVP 4.8 reads HVPG 11.6, never 11.7. The model keeps its own decimals; any other value (a
// reading that was not measured) passes through unchanged.
export const tenthGap = (hi, lo, raw) => (Number.isFinite(hi) && Number.isFinite(lo) ? (tenths(hi) - tenths(lo)) / 10 + 0 : raw);
