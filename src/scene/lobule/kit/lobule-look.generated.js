// @ts-check
// The lobule's look (G21): pure helpers the lobule view draws with, kept here so they can be tested without a canvas.

/** @import { PaintCtx, Rgb } from './kit-types.js' */

const LENS_GREY = { sat: 0.12, dim: 0.72 };   // (organ-dim.js LENS_GREY, copied)

/** The sinusoids' lumen against the hepatocyte cords: a quarter narrower than it was, so the cords read as cords. */
export const SIN_NARROW = 0.75;

const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/**
 * A hepatocyte's colour by its zone: rgb 0–1, q its place across the lobule (0 at the central vein, 1 at the portal edge).
 * Zone 3, around the central vein, is deeper and warmer (blue drops most, red least); zone 1 keeps the cell's own tone.
 */
export function cordTone(/** @type {Rgb} */ rgb, /** @type {number} */ q, dark = false) {
  return cordToneInto([0, 0, 0], rgb, q, dark);
}
/** cordTone written into `out` (the lobule's painter keeps one, so a cell's tone makes no array); returns out. */
export function cordToneInto(/** @type {number[]} */ out, /** @type {Rgb} */ rgb, /** @type {number} */ q, dark = false) {
  const k = (dark ? 0.12 : 0.16) * (1 - smooth(0.3, 0.75, q));
  out[0] = rgb[0] * (1 - 0.35 * k); out[1] = rgb[1] * (1 - 0.8 * k); out[2] = rgb[2] * (1 - k);
  return out;
}

/**
 * A sinusoid's colour as it capillarizes (fibSin 0–1): drained toward a grey of its own lightness, tinted with the lobule's
 * shade (--lz-shade), so choked sinusoids look duller, never brighter. Healthy (fibSin 0) it is unchanged.
 */
export function dullSinusoidInto(/** @type {number[]} */ out, /** @type {number[]} */ rgb, /** @type {Rgb} */ shade, /** @type {number} */ fibSin) {
  const f = 0.4 * Math.min(1, Math.max(0, fibSin || 0));
  if (!(f > 0)) return rgb;
  const l = 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2];
  // (The colour is written into `out`, an array the caller keeps, and that is returned; `out` may be `rgb` itself. Healthy, `rgb` is returned as it is.)
  for (let i = 0; i < 3; i++) out[i] = rgb[i] + (l + (shade[i] - l) * 0.35 - rgb[i]) * f;
  return out;
}

/** The neighbouring lobules' contrast, cut by this much (an overlay of the page's own colour) in the lobule view (G22). */
export const NEIGHBOUR_FLAT = 0.3;

/** The grade the surround takes in a lens other than Pressure, at grey amount k (0: its own tones … 1: the anatomy's grey liver):
 *  [saturation, opacity against the page]. At 1 these are the two numbers the organs are greyed with (organ-dim.js LENS_GREY), so the
 *  neighbouring lobules match the liver they are zoomed into or out of; in between, the same straight line the organs ease along. */
export function surroundGrade(/** @type {number} */ k) {
  const x = Math.min(1, Math.max(0, k || 0));
  GRADE[0] = 1 + (LENS_GREY.sat - 1) * x; GRADE[1] = 1 + (LENS_GREY.dim - 1) * x;
  return GRADE;
}
// (The grade is one kept pair, written anew by each call: the GPU draws read it at once, none keeps it. Copy it to keep it.)
const GRADE = [1, 1];

/** The surround's fade into the page round the lobule in focus: clear inside r0, FADE_MID of the page's colour halfway out,
 *  all of it at the outer edge, which sits FADE_SPAN × r0 out (the lobule view's 1.1 R to 3.2 R). */
export const FADE_SPAN = 3.2 / 1.1, FADE_MID = 0.72;
/** The most of the page's colour the fade may lay anywhere on screen, so the neighbouring lobules always reach every edge
 *  (Mohammad, 19 Oct: zooming in, they were cut off at the top and bottom). */
export const EDGE_FADE = 0.5;
/** How much of the page's colour the fade lays at distance d from the lobule (q = 1). */
export function fadeAt(/** @type {number} */ d, /** @type {number} */ r0, /** @type {number} */ r1) {
  const s = Math.min(1, Math.max(0, (d - r0) / Math.max(1e-6, r1 - r0)));
  return s < 0.5 ? FADE_MID * s * 2 : FADE_MID + (1 - FADE_MID) * (s - 0.5) * 2;
}
/** The fade's outer edge for a clear circle r0, pushed out (never in) so the farthest screen corner, reach away, is at most
 *  EDGE_FADE faded: the neighbours cover the whole screen at every moment of the zoom and at rest, on every screen. */
export function fadeOuter(/** @type {number} */ r0, /** @type {number} */ reach) {
  const s = EDGE_FADE / (2 * FADE_MID);   // (where the first half of the ramp reaches EDGE_FADE)
  return Math.max(r0 * FADE_SPAN, r0 + Math.max(0, reach - r0) / s);
}

/** Their blur, in px of a field tile whose lobules are R px across: none on the smallest tiles, about 4 px on a 192 px one. */
export const neighbourBlur = (/** @type {number} */ R) => (R < 24 ? 0 : R * 0.02);

/** The dive field's tile sizes (their lobules' radius, px), a factor of 2 apart: the small ones simple (outlines, a dot for each
 *  vein), the large ones with their sinusoids and fibres. */
export const FIELD_RS = [6, 12, 24, 48, 96, 192, 384];
// (The blend is one kept object, written anew by each call: every caller reads { a, b, mix } at once.)
const BLEND = { a: 0, b: 0, mix: 0 };

/** The GPU field's softness, as mip-level biases: [the whole field's (the focus pull as it comes in), where the depth of field
 *  starts (device px from the landing lobule's centre), where it is full, its bias there]. d: the dive's frame (blur, dof: 0 … 1),
 *  rd: the lobules' radius on screen, diag: the canvas's diagonal (device px). The landing lobule and its ring of neighbours stay
 *  sharp; past them the lobules soften with distance, at most about three times the blur a tile's own size gives (1.6 levels). */
export function fieldDof(/** @type {{ blur?: number, dof?: number }} */ d, /** @type {number} */ rd, /** @type {number} */ diag) {
  const pull = 2.6 * Math.min(1, Math.max(0, d.blur || 0)), k = Math.min(1, Math.max(0, d.dof || 0));
  const r0 = rd * 2.4, r1 = Math.max(r0 + 1, Math.min(rd * 10, diag * 0.6));
  return [pull, r0, r1, 1.6 * k];
}

// Box widths whose three passes approximate a Gaussian of this sigma (each pass a box of radius r).
function boxRadii(/** @type {number} */ sigma, n = 3) {
  const wIdeal = Math.sqrt((12 * sigma * sigma) / n + 1);
  let wl = Math.floor(wIdeal); if (wl % 2 === 0) wl--;
  const wu = wl + 2, m = Math.round((12 * sigma * sigma - n * wl * wl - 4 * n * wl - 3 * n) / (-4 * wl - 4));
  return Array.from({ length: n }, (_, i) => ((i < m ? wl : wu) - 1) / 2);
}
// One box pass of radius r along rows (step 1 pixel) or columns (step one row), wrapping round the tile's edges (it
// repeats), on RGBA floats: a running sum per channel, so each pixel costs the same whatever the radius.
function boxPass(/** @type {Float32Array} */ src, /** @type {Float32Array} */ dst, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ r, /** @type {boolean} */ rows) {
  const n = rows ? w : h, lines = rows ? h : w, step = rows ? 4 : w * 4, k = 1 / (2 * r + 1);
  const idx = new Int32Array(n + 2 * r + 1);   // idx[j]: the offset of pixel j - r along the line, wrapped
  for (let j = 0; j < idx.length; j++) idx[j] = ((((j - r) % n) + n) % n) * step;
  for (let line = 0; line < lines; line++) {
    const base = rows ? line * w * 4 : line * 4;
    let s0 = 0, s1 = 0, s2 = 0, s3 = 0;
    for (let j = 0; j <= 2 * r; j++) { const o = base + idx[j]; s0 += src[o]; s1 += src[o + 1]; s2 += src[o + 2]; s3 += src[o + 3]; }
    for (let i = 0; i < n; i++) {
      const o = base + i * step;
      dst[o] = s0 * k; dst[o + 1] = s1 * k; dst[o + 2] = s2 * k; dst[o + 3] = s3 * k;
      const add = base + idx[i + 2 * r + 1 < idx.length ? i + 2 * r + 1 : 0], sub = base + idx[i];
      s0 += src[add] - src[sub]; s1 += src[add + 1] - src[sub + 1]; s2 += src[add + 2] - src[sub + 2]; s3 += src[add + 3] - src[sub + 3];
    }
  }
}
/**
 * A repeating tile's pixels (RGBA, w × h) blurred by a Gaussian of `sigma` px, wrapping round its edges so the
 * pattern shows no seam (G22). Smooth on every browser: the tile is first averaged down (every source pixel counted, so
 * nothing aliases) to a size where the blur is 2 px, blurred there by three box passes each way, then brought back to full
 * size with a wrapped bilinear step, which the blur hides. (The old fallback scaled down and up with the canvas, unfiltered,
 * and showed as steps on the Mac.) Returns a new Uint8ClampedArray.
 */
export function blurWrapped(/** @type {ArrayLike<number>} */ px, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ sigma) {
  if (!(sigma > 0.5)) return Uint8ClampedArray.from(px);
  const k = Math.min(1, 2 / sigma), W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k));
  let a = W === w && H === h ? Float32Array.from(px) : areaDown(px, w, h, W, H);
  let b = new Float32Array(a.length);
  for (const r of boxRadii(sigma * W / w)) { boxPass(a, b, W, H, r, true); boxPass(b, a, W, H, r, false); }
  if (W === w && H === h) return Uint8ClampedArray.from(a);
  const out = new Uint8ClampedArray(w * h * 4), sx = W / w, sy = H / h;
  // Source columns and weights per output column (the same for every row).
  const xa = new Int32Array(w), xb = new Int32Array(w), tx = new Float32Array(w);
  for (let x = 0; x < w; x++) { const fx = (x + 0.5) * sx - 0.5, x0 = Math.floor(fx); tx[x] = fx - x0; xa[x] = (((x0 % W) + W) % W) * 4; xb[x] = ((((x0 + 1) % W) + W) % W) * 4; }
  for (let y = 0; y < h; y++) {
    const fy = (y + 0.5) * sy - 0.5, y0 = Math.floor(fy), ty = fy - y0, ra = (((y0 % H) + H) % H) * W * 4, rb = ((((y0 + 1) % H) + H) % H) * W * 4;
    for (let x = 0, o = y * w * 4; x < w; x++, o += 4) {
      const u = tx[x], a00 = ra + xa[x], a01 = ra + xb[x], a10 = rb + xa[x], a11 = rb + xb[x];
      const w00 = (1 - u) * (1 - ty), w01 = u * (1 - ty), w10 = (1 - u) * ty, w11 = u * ty;
      out[o] = a[a00] * w00 + a[a01] * w01 + a[a10] * w10 + a[a11] * w11;
      out[o + 1] = a[a00 + 1] * w00 + a[a01 + 1] * w01 + a[a10 + 1] * w10 + a[a11 + 1] * w11;
      out[o + 2] = a[a00 + 2] * w00 + a[a01 + 2] * w01 + a[a10 + 2] * w10 + a[a11 + 2] * w11;
      out[o + 3] = a[a00 + 3] * w00 + a[a01 + 3] * w01 + a[a10 + 3] * w10 + a[a11 + 3] * w11;
    }
  }
  return out;
}
// The tile averaged down to W × H: each small pixel the mean of the source pixels it covers (rows, then columns).
function areaDown(/** @type {ArrayLike<number>} */ px, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ W, /** @type {number} */ H) {
  const mid = new Float32Array(W * h * 4), out = new Float32Array(W * H * 4);
  const X0 = new Int32Array(W + 1);
  for (let X = 0; X <= W; X++) X0[X] = Math.floor((X * w) / W);
  for (let y = 0; y < h; y++) {
    for (let X = 0; X < W; X++) {
      const x0 = X0[X], x1 = Math.max(x0 + 1, X0[X + 1]), n = x1 - x0;
      let s0 = 0, s1 = 0, s2 = 0, s3 = 0;
      for (let x = x0, o = (y * w + x0) * 4; x < x1; x++, o += 4) { s0 += px[o]; s1 += px[o + 1]; s2 += px[o + 2]; s3 += px[o + 3]; }
      const o = (y * W + X) * 4; mid[o] = s0 / n; mid[o + 1] = s1 / n; mid[o + 2] = s2 / n; mid[o + 3] = s3 / n;
    }
  }
  for (let Y = 0; Y < H; Y++) {
    const y0 = Math.floor((Y * h) / H), y1 = Math.max(y0 + 1, Math.floor(((Y + 1) * h) / H)), n = y1 - y0;
    for (let X = 0; X < W; X++) {
      let s0 = 0, s1 = 0, s2 = 0, s3 = 0;
      for (let y = y0; y < y1; y++) { const o = (y * W + X) * 4; s0 += mid[o]; s1 += mid[o + 1]; s2 += mid[o + 2]; s3 += mid[o + 3]; }
      const o = (Y * W + X) * 4; out[o] = s0 / n; out[o + 1] = s1 / n; out[o + 2] = s2 / n; out[o + 3] = s3 / n;
    }
  }
  return out;
}

/**
 * A fibrous band's outline on context c: P its centre line, N the unit normals, Wd its width at each point, k the pass's
 * width factor. Both ends are rounded (a half circle as wide as the band there), so where bands meet at a portal tract
 * they merge into one soft collar instead of ending in flat, clipped-looking cuts. kEnd (≤ k): the width factor the pass
 * narrows to over the last quarter at each end, so a wide faint pass tucks into the next one there instead of
 * spreading a halo round the tract.
 */
export function bandOutline(/** @type {PaintCtx} */ c, /** @type {number[][]} */ P, /** @type {number[][]} */ N, /** @type {number[]} */ Wd, /** @type {number} */ k, kEnd = k) {
  const n = P.length - 1;
  c.beginPath();
  for (let i = 0; i <= n; i++) { const h = bandHalf(Wd, i, n, k, kEnd); c[i ? 'lineTo' : 'moveTo'](P[i][0] + N[i][0] * h, P[i][1] + N[i][1] * h); }
  // (From +N round to −N through the tangent's direction: the cap bulges past the end, never back over the band.)
  c.arc(P[n][0], P[n][1], bandHalf(Wd, n, n, k, kEnd), bandAng(N, n), bandAng(N, n) - Math.PI, true);
  for (let i = n; i >= 0; i--) { const h = bandHalf(Wd, i, n, k, kEnd); c.lineTo(P[i][0] - N[i][0] * h, P[i][1] - N[i][1] * h); }
  c.arc(P[0][0], P[0][1], bandHalf(Wd, 0, n, k, kEnd), bandAng(N, 0) + Math.PI, bandAng(N, 0), true);
  c.closePath();
}
/** Half the band's width at point i of n: the pass's factor k in the middle, narrowing to kEnd over the last quarter at each end. */
/** @param {ArrayLike<number>} Wd @param {number} i @param {number} n @param {number} k @param {number} kEnd */
function bandHalf(Wd, i, n, k, kEnd) { const t = Math.min(1, Math.min(i, n - i) / n * 4), e = t * t * (3 - 2 * t); return Wd[i] * (kEnd + (k - kEnd) * e) / 2; }
function bandAng(/** @type {number[][]} */ N, /** @type {number} */ i) { return Math.atan2(N[i][1], N[i][0]); }
/** bandOutline for a band made by bandGeomInto: P and N are flat (x, y pairs), Wd its widths (one a point). */
/** @param {PaintCtx} c @param {ArrayLike<number>} P @param {ArrayLike<number>} N @param {ArrayLike<number>} Wd @param {number} k */
export function bandOutlineFlat(c, P, N, Wd, k, kEnd = k) {
  const n = Wd.length - 1;
  c.beginPath();
  for (let i = 0; i <= n; i++) { const h = bandHalf(Wd, i, n, k, kEnd); c[i ? 'lineTo' : 'moveTo'](P[2 * i] + N[2 * i] * h, P[2 * i + 1] + N[2 * i + 1] * h); }
  // (From +N round to -N through the tangent's direction: the cap bulges past the end, never back over the band.)
  c.arc(P[2 * n], P[2 * n + 1], bandHalf(Wd, n, n, k, kEnd), bandAngFlat(N, n), bandAngFlat(N, n) - Math.PI, true);
  for (let i = n; i >= 0; i--) { const h = bandHalf(Wd, i, n, k, kEnd); c.lineTo(P[2 * i] - N[2 * i] * h, P[2 * i + 1] - N[2 * i + 1] * h); }
  c.arc(P[0], P[1], bandHalf(Wd, 0, n, k, kEnd), bandAngFlat(N, 0) + Math.PI, bandAngFlat(N, 0), true);
  c.closePath();
}
function bandAngFlat(/** @type {ArrayLike<number>} */ N, /** @type {number} */ i) { return Math.atan2(N[2 * i + 1], N[2 * i]); }

// A dive aimed at a station draws the lobule's layers over its whole box (lobule-zoom.js, padBox): the box around the lobule's
// centre (x, y) out to r, past the screen W × H wherever it reaches beyond it, or null when the lobule is on screen already.
// The wide copy's pixel ratio (lobule-zoom.js, buildWide): always the screen's own, unless the whole box would pass the budget for
// it: WIDE_PX_TOUCH on an iPhone or iPad, where WebKit refuses canvases past about 384 MB in all (30 M px is 120 MB; with the
// layers, the lobule's bitmap, the field and its tiles the dive stays under 300 MB); WIDE_PX on a computer. Every phone and iPad
// keeps full detail: the widest iPad dive measured (13", landscape, no slide text) needs 25.3 M px.
export const WIDE_PX_TOUCH = 30e6, WIDE_PX = 64e6, WIDE_TILE = 8.35e6;
// The copy's tiles, at most WIDE_TILE device pixels each (half the 16.7 M px one canvas may hold), cut on whole device pixels:
// { x, y, w, h } in CSS px within the box.

/**
 * A point on an inlet venule (u 0 … 1 from its portal triad at A to the middle of the edge A–B): half-way along the edge, bowed in toward the lobule's centre
 * (n: the unit inward normal, bow: its height). The two venules of neighbouring triads meet at u = 1 (lobule-zoom.js: "meet halfway along the edge"), so the bow must
 * leave the edge with the slope it always had (INLET_LEAN, a little inside the lobule at the triad) and arrive FLAT: both halves then reach the middle along the edge,
 * and the two make one smooth course. It was sin(0.8 π u), whose slope at u = 1 is not 0: each half came in 7° off the edge and the two met in a sharp V, a kink in the
 * main vessel, its chevrons coming in from both sides to the point (Mohammad, 13 Nov 2026, the lobule). A cubic Hermite bow: height 0 and slope INLET_LEAN at u = 0,
 * height sin(0.8 π) (what it was at the middle) and slope 0 at u = 1.
 */
export const INLET_LEAN = 0.8 * Math.PI, INLET_MID = Math.sin(0.8 * Math.PI);
export function inletBow(/** @type {number} */ u) {
  const u2 = u * u, u3 = u2 * u;
  return INLET_LEAN * (u3 - 2 * u2 + u) + INLET_MID * (3 * u2 - 2 * u3);
}
export function inletPoint(/** @type {number[]} */ A, /** @type {number[]} */ B, /** @type {number[]} */ n, /** @type {number} */ bow, /** @type {number} */ u) {
  const g = bow * inletBow(u);
  return [A[0] + (B[0] - A[0]) * 0.5 * u + n[0] * g, A[1] + (B[1] - A[1]) * 0.5 * u + n[1] * g];
}
