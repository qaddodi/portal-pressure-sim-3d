// Level of detail for the Chart (WS3a, docs/approved/chart-timescale.md): how much of the record a window of any width draws, and the words along its axis. Pure.
// One rule for every scale: draw from the coarsest tier whose bin is under half a pixel, so a line is never more than about two points a pixel, from the whole stay down to the beats.
import { measure } from '../charts/measure.ts';
import type { Visit } from './reader-types.ts';

export const DAY_S = 86400;
/** a bin is drawn when it is under this many px */
export const BIN_PX = 0.5;
/** Beats or Mean is a choice only for windows up to this (seconds): Over time's two minutes */
export const MEAN_CHOICE_S = 120;

/** the widest bin (stay days) a window of `span` days draws from when it is `px` wide: the record picks the coarsest tier at or under it */
export const maxBinFor = (span: number, px: number): number => (span / Math.max(1, px)) * BIN_PX;
/** the Beats / Mean choice is offered */
export const meanChoice = (span: number): boolean => span * DAY_S <= MEAN_CHOICE_S + 1e-6;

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

/** Where the axis counts from when it reads as one day's minutes: the visit's start, or the day's midnight. Null for days, or past the first hour. */
export function minuteOrigin(a: number, b: number, visit: Visit | null): number | null {
  if (!visit && Math.floor(a + 1e-9) !== Math.floor(b - 1e-9)) return null;
  const o = visit ? visit.a : Math.floor(a + 1e-9);
  return (b - o) * DAY_S < 3600 ? o : null;
}
/** from this span the minute clock's ticks say whole minutes alone, in words (pick 4:2, docs/approved/chart-timescale.md) */
export const WORDS_FROM_S = 119;
/** a whole minute of the minute clock in words; "" for a tick between them */
const minuteWord = (sec: number): string => (sec === 0 ? '0:00' : sec % 60 ? '' : lengthWord(sec / DAY_S));

export interface TickWord { at: number; word: string }
/**
 * The ticks of a window `a`..`b` (stay days) that is `px` wide, `per` px apart at the least. One day's minutes count from the visit's start or midnight (minuteOrigin);
 * longer windows are hours into the day, then day numbers. A tick between two whole minutes has no word.
 */
export function ticksOf(a: number, b: number, px: number, per: number, origin: Visit | null, dayStep: (span: number, px: number, per: number) => number): TickWord[] {
  const span = b - a, out: TickWord[] = [];
  if (!(span > 0) || px <= 0) return out;
  const need = (span * per) / px;   // the days each tick needs
  if (origin || need < 1) {
    const found = TICK_STEPS_S.find((s) => s / DAY_S >= need);
    if (found == null && !origin) return dayTicks(a, b, px, per, dayStep);
    const stepS = found ?? TICK_STEPS_S[TICK_STEPS_S.length - 1]!;
    const short = minuteOrigin(a, b, origin), oneDay = Math.floor(a + 1e-9) === Math.floor(b - 1e-9);
    const step = stepS / DAY_S, o = origin ? origin.a : Math.floor(a);
    for (let t = Math.ceil((a - o) / step - 1e-9) * step; o + t <= b + 1e-12; t += step) {
      // (rounded once, then cut into its parts: a minute floored from 119.99999 beside a second rounded from it read "0:01:60")
      const at = o + t, sec = Math.round(t * DAY_S);
      const hour = Math.floor((sec % DAY_S) / 3600), minute = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
      // (a step under a minute says its seconds: "0:00 0:00 0:01" was three ticks a minute apart in words, 2 Dec)
      const second = String(sec % 60).padStart(2, '0');
      // (a window inside one day never names the day: the header does)
      const dayHour = sec % DAY_S === 0 && !oneDay ? `Day ${Math.round(at)}` : stepS < 60 ? `${hour}:${minute}:${second}` : `${hour}:${minute}`;
      const word = short != null ? (span * DAY_S >= WORDS_FROM_S ? minuteWord(sec) : clockWord(sec, 0)) : origin ? clockWord(sec, 0) : dayHour;
      out.push({ at, word });
    }
    return out;
  }
  return dayTicks(a, b, px, per, dayStep);
}
function dayTicks(a: number, b: number, px: number, per: number, dayStep: (span: number, px: number, per: number) => number): TickWord[] {
  const step = dayStep(b - a, px, per), out: TickWord[] = [];
  // (the first says what the numbers are: "Day 0, 20, 40", never a bare row of numbers under a chart of pressures, 2 Dec)
  for (let d = Math.ceil(a / step - 1e-9) * step; d <= b + 1e-6; d += step) out.push({ at: d, word: out.length ? String(Math.round(d)) : `Day ${Math.round(d)}` });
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
