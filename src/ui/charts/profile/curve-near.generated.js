// @ts-check
const DX = /** @type {number[]} */ ([]), SL = /** @type {number[]} */ ([]), TN = /** @type {number[]} */ ([]);   // (a curve's spans: run in x, slope, tangent)

/**
 * Control points of the curve through pts (monotone cubic, Fritsch–Carlson), written into `out`, eight numbers to a span
 * [x0, y0, c1x, c1y, c2x, c2y, x1, y1]; returns the number of spans, or 0 where fewer than three points are joined by straight lines.
 */
export function monotoneInto(/** @type {ReadonlyArray<ReadonlyArray<number>>} */ pts, /** @type {number[]} */ out) {
  const n = pts.length;
  if (n < 3) return 0;
  for (let i = 0; i < n - 1; i++) { DX[i] = pts[i + 1][0] - pts[i][0] || 1e-6; SL[i] = (pts[i + 1][1] - pts[i][1]) / DX[i]; }
  TN[0] = SL[0];
  for (let i = 1; i < n - 1; i++) TN[i] = SL[i - 1] * SL[i] <= 0 ? 0 : (SL[i - 1] + SL[i]) / 2;
  TN[n - 1] = SL[n - 2];
  for (let i = 0; i < n - 1; i++) {
    if (SL[i] === 0) { TN[i] = TN[i + 1] = 0; continue; }
    const a = TN[i] / SL[i], b = TN[i + 1] / SL[i], h2 = a * a + b * b;
    if (h2 > 9) { const k = 3 / Math.sqrt(h2); TN[i] = k * a * SL[i]; TN[i + 1] = k * b * SL[i]; }
  }
  for (let i = 0; i < n - 1; i++) {
    const d = DX[i] / 3, o = 8 * i;
    out[o] = pts[i][0]; out[o + 1] = pts[i][1]; out[o + 2] = pts[i][0] + d; out[o + 3] = pts[i][1] + TN[i] * d;
    out[o + 4] = pts[i + 1][0] - d; out[o + 5] = pts[i + 1][1] - TN[i + 1] * d; out[o + 6] = pts[i + 1][0]; out[o + 7] = pts[i + 1][1];
  }
  return n - 1;
}

const SEGS = /** @type {number[]} */ ([]);   // (monotoneInto's spans for the functions below, which finish with them before they return)

// Control points of the curve through pts (monotone cubic, Fritsch–Carlson): one [x0, y0, c1x, c1y, c2x, c2y, x1, y1]
// per span, or null where fewer than three points are joined by straight lines. (monotoneInto's numbers, as fresh lists.)
export function monotoneSegs(/** @type {ReadonlyArray<ReadonlyArray<number>>} */ pts) {
  const spans = monotoneInto(pts, SEGS);
  if (!spans) return null;
  const out = [];
  for (let i = 0; i < spans; i++) out.push(SEGS.slice(8 * i, 8 * i + 8));
  return out;
}

