// One continuous smoothing model for a pulsatile line in the Chart (WS3a, owner 2 Dec: "when I'm zooming in the chart", "the smoothing is not the best").
// Everything is a function of ONE number, the seconds of time a pixel holds (spp). No bucket, no tier, no threshold: nothing steps as you zoom.
//   mean   the centred moving mean through the record, a triangle as wide as twenty pixels of time and never narrower than two beats (so no beat is in it)
//   beats  the record's own beats, faded in over the same mean as a pixel falls from 4 px to 10 px per beat (smoothstep): a half-seen beat is half drawn
//   band   the trough-to-peak envelope, faded out as the beats fade in (the beats are the line, the band is what the beats leave behind)
// The data is first set on a grid of half-pixel columns at absolute times, whatever tier it came from, so a tier switch changes nothing but the noise under a pixel.
import { DAY_S } from './lod.ts';

/** A heartbeat, seconds. */
export const BEAT_S = 0.8;
/** px per beat at which the beats are drawn in full / not at all (smoothstep between) */
export const BEAT_FULL_PX = 10;
export const BEAT_NONE_PX = 4;
/** A breath, seconds (the model's own, the readout's window: display-mean's BREATH_S). */
export const BREATH_S = 4;
/**
 * the width of the mean, in px of time, and its floor in seconds: two breaths (a triangle of two boxes, each one breath wide) null the beat and the breath both,
 * so the line is the number the readout gives at every zoom (owner's pick D, then "average out the breath": RA, IVC and FHVP no longer zig-zag with breathing)
 */
export const SMOOTH_PX = 20;
export const SMOOTH_MIN_S = 2 * BREATH_S;
/** the width of the envelope's rounding, px */
export const ENV_PX = 4;
/** a column of the grid, px */
export const COLUMN_PX = 0.5;

export interface BandIn { readonly x: ArrayLike<number>; readonly lo: ArrayLike<number>; readonly hi: ArrayLike<number>; readonly mean: ArrayLike<number>; readonly n: number; readonly bin: number }
export interface Smoothed {
  /** column centres, stay days */
  x: number[];
  /** the centred mean */
  mean: number[];
  /** what is drawn as the line: the mean with the beats faded in */
  line: number[];
  /** the envelope, rounded */
  lo: number[];
  hi: number[];
  /** 0..1: how much of the beats the line carries */
  detail: number;
}

const s01 = (t: number): number => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };
/** how much of the beats a pixel of `secPerPixel` seconds shows: 1 from 10 px a beat, 0 under 4 px a beat, smooth between */
export const detailOf = (secPerPixel: number): number => s01((BEAT_S / Math.max(1e-9, secPerPixel) - BEAT_NONE_PX) / (BEAT_FULL_PX - BEAT_NONE_PX));
/** the seconds of time a window of `span` stay days holds in each of `px` pixels */
export const secPerPx = (span: number, px: number): number => (span * DAY_S) / Math.max(1, px);
/** the Mean choice's weight: 1 up to its two minutes, easing out to 0 by four (so the choice leaving at two minutes changes nothing at a stroke) */
export const meanWeight = (on: boolean, spanS: number, choiceS = 120): number => (on ? 1 - s01((spanS - choiceS) / choiceS) : 0);
/** the seconds the mean averages over at `secPerPixel`; `m` is the Mean choice's weight (it asks for a least of six seconds) */
export const meanWidthS = (secPerPixel: number, m = 0, meanS = 6): number => Math.max(SMOOTH_MIN_S, SMOOTH_PX * secPerPixel, m * meanS);

/**
 * the mean of y over a window `wc` columns wide, centred on each column. Past an end the record is mirrored (the end is where the data ends, not where the line falls to its own noise),
 * so the mean at an end is as smooth as in the middle.
 */
export function boxMean(y: ArrayLike<number>, wc: number): number[] {
  const n = y.length, out: number[] = new Array(n);
  if (n === 0) return out;
  const pad = Math.min(n, Math.ceil(wc / 2) + 1), m = n + 2 * pad, c = new Float64Array(m + 1), v = new Float64Array(m);
  for (let i = 0; i < m; i++) { let j = i - pad; if (j < 0) j = Math.min(n - 1, -j - 1); else if (j >= n) j = Math.max(0, 2 * n - 1 - j); v[i] = y[j]!; c[i + 1] = c[i]! + v[i]!; }
  const F = (t: number): number => { const i = Math.min(m - 1, Math.max(0, Math.floor(t))); return c[i]! + (t - i) * v[i]!; };
  const h = Math.max(1e-6, wc / 2);
  for (let i = 0; i < n; i++) out[i] = (F(pad + i + 0.5 + h) - F(pad + i + 0.5 - h)) / (2 * h);
  return out;
}
/** the lowest (`dir` -1) or highest (+1) of y within `e` columns each side */
function extreme(y: ArrayLike<number>, e: number, dir: 1 | -1): number[] {
  const n = y.length, out: number[] = new Array(n);
  for (let i = 0; i < n; i++) { let v = y[i]!; for (let j = Math.max(0, i - e); j <= Math.min(n - 1, i + e); j++) if (dir * y[j]! > dir * v) v = y[j]!; out[i] = v; }
  return out;
}

/**
 * A band (the record's tiers, any of them) smoothed for a window that holds `secPerPixel` seconds a pixel. `m` is the Mean choice's weight (`meanWeight`).
 * The result is as many points as half-pixel columns (never more than two a pixel) and varies continuously with `secPerPixel`.
 */
export function smoothBand(b: BandIn, secPerPixel: number, m = 0): Smoothed {
  const out: Smoothed = { x: [], mean: [], line: [], lo: [], hi: [], detail: 0 };
  if (b.n <= 0) return out;
  const c = Math.max((secPerPixel * COLUMN_PX) / DAY_S, b.bin), x0 = b.x[0]!, x1 = b.x[b.n - 1]! + b.bin;
  const k0 = Math.floor(x0 / c), nc = Math.max(1, Math.floor((x1 - 1e-12) / c) - k0 + 1);
  // a bin is shared between the columns it overlaps by the length of the overlap (never dropped in the nearest one: a column grid that slides under the bins as the window grows
  // would double one bin and miss the next, and the mean would shiver at every step of the zoom); the trough and peak of a bin reach every column it touches
  const sum = new Float64Array(nc), cnt = new Float64Array(nc), lo = new Float64Array(nc).fill(Infinity), hi = new Float64Array(nc).fill(-Infinity);
  for (let i = 0; i < b.n; i++) {
    const xa = b.x[i]!, xb = xa + b.bin, ka = Math.max(0, Math.floor(xa / c) - k0), kb = Math.min(nc - 1, Math.floor((xb - 1e-12) / c) - k0);
    for (let k = ka; k <= kb; k++) {
      const ov = Math.min(xb, (k0 + k + 1) * c) - Math.max(xa, (k0 + k) * c);
      if (ov <= 0) continue;
      sum[k] = sum[k]! + b.mean[i]! * ov; cnt[k] = cnt[k]! + ov;
      if (b.lo[i]! < lo[k]!) lo[k] = b.lo[i]!;
      if (b.hi[i]! > hi[k]!) hi[k] = b.hi[i]!;
    }
  }
  // a column no bin fell in (a coarse tier under a fine grid) takes the line between its neighbours
  const raw = new Array<number>(nc), lo0 = new Array<number>(nc), hi0 = new Array<number>(nc);
  let last = -1;
  for (let k = 0; k < nc; k++) {
    if (!cnt[k]) continue;
    raw[k] = sum[k]! / cnt[k]!; lo0[k] = lo[k]!; hi0[k] = hi[k]!;
    for (let j = last + 1; j < k; j++) {
      const t = last < 0 ? 1 : (j - last) / (k - last), f = last < 0 ? k : last;
      raw[j] = raw[f]! + (raw[k]! - raw[f]!) * t;
      lo0[j] = lo0[f]! + (lo0[k]! - lo0[f]!) * t;
      hi0[j] = hi0[f]! + (hi0[k]! - hi0[f]!) * t;
    }
    last = k;
  }
  for (let j = last + 1; j < nc; j++) { raw[j] = raw[last]!; lo0[j] = lo0[last]!; hi0[j] = hi0[last]!; }
  // the mean: two boxes make a triangle whose whole width is `meanWidthS`
  const w = meanWidthS(secPerPixel, m) / DAY_S / c / 2, mean = boxMean(boxMean(raw, w), w);
  const d = detailOf(secPerPixel) * (1 - m);
  // the envelope: the extremes within ENV_PX, rounded by a mean as wide: a peak keeps its height, its sides are smooth
  const e = Math.max(1, Math.round(ENV_PX / COLUMN_PX / 2)), loE = boxMean(extreme(lo0, e, -1), 2 * e), hiE = boxMean(extreme(hi0, e, 1), 2 * e);
  for (let k = 0; k < nc; k++) {
    out.x.push(Math.min(x1, Math.max(x0, (k0 + k + 0.5) * c)));
    out.mean.push(mean[k]!); out.line.push(mean[k]! + d * (raw[k]! - mean[k]!));
    out.lo.push(Math.min(loE[k]!, mean[k]!, raw[k]!)); out.hi.push(Math.max(hiE[k]!, mean[k]!, raw[k]!));
  }
  // the line runs the whole stretch: the first and last points sit on the stretch's own ends
  if (nc > 1) { out.x[0] = x0; out.x[nc - 1] = x1; }
  out.detail = d;
  return out;
}
