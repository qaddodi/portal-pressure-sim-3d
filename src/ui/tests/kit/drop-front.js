// @ts-check
export function dropFrontNums(/** @type {number[]} */ a, /** @type {number} */ n) {
  const len = a.length;
  if (n <= 0) return a;
  if (n >= len) { a.length = 0; return a; }
  for (let i = n; i < len; i++) a[i - n] = a[i];
  a.length = len - n;
  return a;
}
