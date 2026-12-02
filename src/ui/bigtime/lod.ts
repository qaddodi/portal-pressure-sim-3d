// Level of detail for the Chart (WS3a, docs/approved/chart-timescale.md): how much of the record a window of any width draws, and the words along its axis. Pure.
// One rule for every scale: draw from the coarsest tier whose bin is under half a pixel, so a line is never more than about two points a pixel, from the whole stay down to the beats.
import { measure } from '../charts/measure.ts';
import type { Visit } from './reader-types.ts';

export const DAY_S = 86400;
/** a bin is drawn when it is under this many px */
export const BIN_PX = 0.5;
/** a pulsatile line over a window wider than this (seconds) is drawn as a band (trough to peak) with its mean through it; narrower, as the line itself */
export const BAND_ABOVE_S = 180;
/** Beats or Mean is a choice only for windows up to this (seconds): Over time's two minutes */
export const MEAN_CHOICE_S = 120;
/** the trailing mean of Mean, seconds (Over time's Smooth) */
export const SMOOTH_S = 6;
/** the EKG lane shows for windows up to this many seconds */
export const EKG_MAX_S = 30;

/** the widest bin (stay days) a window of `span` days draws from when it is `px` wide: the record picks the coarsest tier at or under it */
export const maxBinFor = (span: number, px: number): number => (span / Math.max(1, px)) * BIN_PX;
/** a window of `span` days draws a pulsatile line as a band */
export const asBand = (span: number): boolean => span * DAY_S > BAND_ABOVE_S;
/** the Beats / Mean choice is offered, and the EKG lane shown */
export const meanChoice = (span: number): boolean => span * DAY_S <= MEAN_CHOICE_S + 1e-6;
export const showsEkg = (span: number): boolean => span * DAY_S <= EKG_MAX_S + 1e-6;

/** a line made of at most two points a pixel: each pixel column keeps its lowest and its highest point, in the order they came (a peak is never lost). `pts` is [x, y, x, y, …] in px. */
export function capPoints(pts: readonly number[], px: number): number[] {
  const n = pts.length / 2;
  if (n <= 2 * Math.max(1, px)) return pts as number[];
  const out: number[] = [];
  let col = NaN, lo = -1, hi = -1;
  const flush = () => {
    if (lo < 0) return;
    const a = Math.min(lo, hi), b = Math.max(lo, hi);
    out.push(pts[a * 2]!, pts[a * 2 + 1]!);
    if (b !== a) out.push(pts[b * 2]!, pts[b * 2 + 1]!);
  };
  for (let i = 0; i < n; i++) {
    const c = Math.floor(pts[i * 2]!);
    if (c !== col) { flush(); col = c; lo = hi = i; continue; }
    if (pts[i * 2 + 1]! < pts[lo * 2 + 1]!) lo = i;
    if (pts[i * 2 + 1]! > pts[hi * 2 + 1]!) hi = i;
  }
  flush();
  return out;
}

/** the trailing mean of y over the last `w` (same unit as x) at each x (Mean, "Smooth"): the mean of the samples in (x - w, x] */
export function trailingMean(x: ArrayLike<number>, y: ArrayLike<number>, w: number, n = x.length): number[] {
  const out: number[] = new Array(n);
  let j = 0, sum = 0;
  for (let i = 0; i < n; i++) {
    sum += y[i]!;
    while (x[j]! <= x[i]! - w) { sum -= y[j]!; j++; }
    out[i] = sum / (i - j + 1);
  }
  return out;
}

/** the steps of the time ticks, seconds: 1, 2, 5, 10, 15, 30 s; 1, 2, 5, 10, 15, 30 min; 1, 2, 3, 6, 12 h; then day numbers */
export const TICK_STEPS_S: readonly number[] = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600, 7200, 10800, 21600, 43200];

/** "m:ss" under an hour, "h:mm:ss" from one; `dec` decimals on the seconds ("5:14.62") */
export function clockWord(sec: number, dec = 0): string {
  const f = 10 ** dec, t = Math.round(Math.max(0, sec) * f) / f, h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t - h * 3600 - m * 60;
  const ss = dec ? s.toFixed(dec).padStart(3 + dec, '0') : String(Math.floor(s)).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}
/** a length of time in the words of a visit's label: "45 s", "8 min", "1 h 20 min" */
export function lengthWord(days: number): string {
  const s = Math.round(days * DAY_S);
  if (s < 60) return `${Math.max(1, s)} s`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60), r = m % 60;
  return r ? `${h} h ${r} min` : `${h} h`;
}
/** the decimals a moment's seconds carry for a window of `span` days ("5:14.62" in ten seconds, "5:14" in a visit) */
export const decimalsFor = (span: number): number => (span * DAY_S <= 60 ? 2 : span * DAY_S <= 600 ? 1 : 0);

export interface TickWord { at: number; word: string }
/**
 * The ticks of a window `a`..`b` (stay days) that is `px` wide. Inside a bedside visit they count seconds from its start ("0:00" … "8:00", origin = the visit's start);
 * on the days between they are hours into the disease day when the window holds less than a day's worth of room, else day numbers. `per` px at the least between ticks.
 */
export function ticksOf(a: number, b: number, px: number, per: number, origin: Visit | null, dayStep: (span: number, px: number, per: number) => number): TickWord[] {
  const span = b - a, out: TickWord[] = [];
  if (!(span > 0) || px <= 0) return out;
  const need = (span * per) / px;   // the days each tick needs
  if (origin || need < 1) {
    const found = TICK_STEPS_S.find((s) => s / DAY_S >= need);
    if (found == null && !origin) return dayTicks(a, b, px, per, dayStep);
    const stepS = found ?? TICK_STEPS_S[TICK_STEPS_S.length - 1]!;
    const step = stepS / DAY_S, o = origin ? origin.a : Math.floor(a);
    for (let t = Math.ceil((a - o) / step - 1e-9) * step; o + t <= b + 1e-12; t += step) {
      const at = o + t, sec = t * DAY_S;
      const hour = Math.floor((sec % DAY_S) / 3600 + 1e-9), minute = String(Math.floor((sec % 3600) / 60 + 1e-9)).padStart(2, '0');
      const word = origin ? clockWord(sec, 0) : sec % DAY_S < 1e-6 ? `Day ${Math.round(at)}` : `${hour}:${minute}`;
      out.push({ at, word });
    }
    return out;
  }
  return dayTicks(a, b, px, per, dayStep);
}
function dayTicks(a: number, b: number, px: number, per: number, dayStep: (span: number, px: number, per: number) => number): TickWord[] {
  const step = dayStep(b - a, px, per), out: TickWord[] = [];
  for (let d = Math.ceil(a / step - 1e-9) * step; d <= b + 1e-6; d += step) out.push({ at: d, word: String(Math.round(d)) });
  return out;
}

/** a word's width in px as the axis sets it */
export const wordW = (s: string, fs: number, weight = 400): number => measure(s, fs, weight);

export interface AxisWord { x: number; s: string; w: number; prio: number; weight: number; kind: 'visit' | 'tick' | 'cursor' | 'scale' }
/** The words along the axis, placed by priority (the cursor's, a visit's length, then the ticks): a word goes in only if it clears every word placed by `gap` px. No two ever touch. */
export function placeWords(ws: readonly AxisWord[], gap = 8): AxisWord[] {
  const out: AxisWord[] = [];
  for (const w of [...ws].sort((p, q) => p.prio - q.prio || p.x - q.x)) {
    const a = w.x - w.w / 2, b = w.x + w.w / 2;
    if (out.every((o) => b + gap <= o.x - o.w / 2 || a >= o.x + o.w / 2 + gap)) out.push(w);
  }
  return out;
}

/** A heartbeat, seconds. A pixel that holds more than about half of one cannot show the beat, so the line is smoothed there (owner, 2 Dec: smooth when very zoomed out). */
export const BEAT_S = 0.8;
/** seconds of time a pixel holds above which a pulsatile line is drawn as its mean (a faint trough-to-peak band behind it), not as the beats */
export const SMOOTH_ABOVE_S_PER_PX = BEAT_S / 2;
export const smoothFor = (secPerPx: number): boolean => secPerPx > SMOOTH_ABOVE_S_PER_PX;
/** the seconds of time a window of `span` stay days holds in each of `px` pixels */
export const secPerPx = (span: number, px: number): number => (span * DAY_S) / Math.max(1, px);

/** The least time a smoothed point averages, seconds: about three breaths (and fifteen beats), so neither the beat nor the breath's swing shows in the mean */
export const SMOOTH_FLOOR_S = 12;
/** The least width of a smoothed point, px: the wiggle a line can show has a period of two points, so nothing shorter than a dozen pixels of time wobbles it */
export const SMOOTH_PX = 6;
/** the seconds one smoothed point averages: the larger of `SMOOTH_PX` pixels of time and `SMOOTH_FLOOR_S`, but never more than a third of the stretch (a short visit still gets three points) */
export const smoothWidthS = (secPerPixel: number, stretchS: number): number => Math.max(1e-3, Math.min(Math.max(secPerPixel * SMOOTH_PX, SMOOTH_FLOOR_S), stretchS / 3));

/**
 * A band regrouped into buckets of `smoothWidthS` (six pixels of time, and no less than about three breaths): every wiggle shorter than a bucket is averaged out of the line,
 * so the line's wiggle falls as the time a pixel spans grows. Each bucket's mean is the mean of its bins' means, its trough the lowest trough and its peak the highest peak,
 * so no peak is lost. x is each bucket's centre (the first and last sit on the stretch's ends).
 */
export function bucketBand(
  x: ArrayLike<number>, lo: ArrayLike<number>, hi: ArrayLike<number>, mean: ArrayLike<number>, n: number, secPerPixel: number,
): { x: number[]; lo: number[]; hi: number[]; mean: number[] } {
  const out = { x: [] as number[], lo: [] as number[], hi: [] as number[], mean: [] as number[] };
  if (n <= 0) return out;
  // the stretch is cut into whole buckets of about that width, the last sample falling in the last bucket (never a bucket of one sample)
  const x0 = x[0]!, spanD = x[n - 1]! - x0, want = smoothWidthS(secPerPixel, spanD * DAY_S + 1e-3) / DAY_S;
  const nb = Math.max(1, Math.round(spanD / want)), w = spanD > 0 ? spanD / nb : want;
  let k = -1, sum = 0, cnt = 0, l = 0, h = 0;
  const flush = () => { if (k >= 0 && cnt) { out.x.push(x0 + (k + 0.5) * w); out.mean.push(sum / cnt); out.lo.push(l); out.hi.push(h); } };
  for (let i = 0; i < n; i++) {
    const kk = Math.min(nb - 1, Math.floor((x[i]! - x0) / w));
    if (kk !== k) { flush(); k = kk; sum = 0; cnt = 0; l = Infinity; h = -Infinity; }
    sum += mean[i]!; cnt++; if (lo[i]! < l) l = lo[i]!; if (hi[i]! > h) h = hi[i]!;
  }
  flush();
  // the line runs the whole stretch: its first and last points sit on the stretch's own ends
  if (out.x.length > 1) { out.x[0] = x0; out.x[out.x.length - 1] = x[n - 1]!; }
  return out;
}
