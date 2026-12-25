// @ts-check

// In an array sorted ascending: the first index whose value is ≥ v, and the first whose value is > v (the length when
// there is none).
export const firstAtOrAbove = (/** @type {ArrayLike<number>} */ a, /** @type {number} */ v) =>
  { let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m] < v) lo = m + 1; else hi = m; } return lo; };
