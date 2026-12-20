// The Chart's header reading: the HVPG (or, once a stent is in, the PSG with its target), its band in words, and how it changed over the window on the chart (moved here from Over time, 2 Dec 2026).
// Pure. The words of the reading are typed once, here: the hidden-until-measured rules, the stent's hand-over and the severity bands come before any number, at every scale.
import { fmt } from '../charts/fmt.ts';
import { NOT_MEASURABLE, HV_STENTED, PSG, psgSev, psgWord } from '../../engine/hv-flag.ts';
import { hvpgWordOf, sevTok } from '../charts/trace-shared.ts';
import type { RecordReader, TraceKey } from '../record/index.ts';
import { tenthGap } from '../text/line.ts';
import { SEC, type Win } from './presets.ts';
import { spanWord } from './words.ts';

/** the dash where the number would be: no unit after it (I-09) */
export const NOT_SHOWN = '—';

/** how much a reading moved over a stretch: `d` (null: not known) and the words for the stretch ("over the last 2 min") */
export interface HeroChange { d: number | null; over: string }
export interface Hero { k: string; num: string; word: string; sev: string; delta: string; dir: '' | 'up' | 'down' }

/** The header's readings as words (updateHero): the HVPG, its band and its change; or the PSG once a stent is in; or what the case leaves unmeasured. `change` is over the window on the chart. */
export function heroOf(hvpg: number, hidden: ReadonlySet<string> | null, measured: number | null, ppg: number | null, change: HeroChange | null, bleeding = false): Hero {
  // a stent is in: no HVPG (a measurement from before the stent is not shown either), the gradient across the stent and its target instead (hv-flag.ts PSG, F-17)
  if (hidden?.has(HV_STENTED)) {
    const g = ppg != null && Number.isFinite(ppg) ? +fmt(Math.max(0, ppg), 1) : null;
    return { k: PSG.short, num: g == null ? NOT_SHOWN : fmt(g, 1), word: g == null ? '' : psgWord(g), sev: g == null ? 'none' : psgSev(g), delta: '', dir: '' };
  }
  // a blocked hepatic vein takes no catheter, so there is no measurement either: the word where the number would be (hidden.ts HV_BLOCKED)
  if (hidden?.has('hvBlocked')) return { k: 'HVPG', num: NOT_SHOWN, word: NOT_MEASURABLE, sev: 'none', delta: '', dir: '' };
  // an HVPG the case leaves unmeasured: the number of the measurement if there is one, else the dash (the original updateHero)
  if (hidden?.has('trueHVPG')) {
    const m = measured != null;
    return { k: 'HVPG', num: m ? fmt(measured, 1) : NOT_SHOWN, word: m ? 'Measured' : 'Not measured', sev: m ? sevTok(measured) : 'none', delta: '', dir: '' };
  }
  const v = Math.max(0, hvpg), ok = Number.isFinite(hvpg);
  const d = change?.d ?? null, flat = d == null || Math.abs(d) < 0.4;
  const delta = d == null ? '' : flat ? `Steady ${change!.over}` : `${d > 0 ? '▲' : '▼'} ${fmt(Math.abs(d), 1)} ${change!.over}`;
  return { k: 'HVPG', num: ok ? fmt(v, 1) : NOT_SHOWN, word: ok ? hvpgWordOf(v, bleeding) : '', sev: ok ? sevTok(v) : 'none', delta, dir: flat ? '' : d! > 0 ? 'up' : 'down' };
}

/** the words for a stretch a reading changed over: the last 2 min when the window ends at now, else the window's own length; whole days read "since day N" */
export function overWords(win: Win, atNow: boolean): string {
  const w = win[1] - win[0];
  if (w >= 1.5) return `since day ${Math.floor(win[0] + 1e-9)}`;
  return atNow ? `over the last ${spanWord(w)}` : `over ${spanWord(w)}`;
}

const mean = (r: RecordReader, a: number, b: number, key: TraceKey = 'hvpg'): number | null => {
  const band = r.band(key, a, b, Math.max(SEC / 2, (b - a) / 60));
  let s = 0, n = 0;
  for (let i = 0; i < band.n; i++) { const m = band.mean[i]!; if (m === m) { s += m; n++; } }
  return n ? s / n : null;
};

/** The HVPG at the window's right edge and how it moved across the window (the first and the last 3% of it, so a beat does not read as a change); nulls where the record holds nothing there. */
export function hvpgOver(r: Pick<RecordReader, 'band'>, win: Win, atNow: boolean): { at: number | null; change: HeroChange } {
  const [a, b] = win, w = b - a, edge = Math.max(SEC, w * 0.03);
  const rec = r as RecordReader, first = mean(rec, a, a + edge), last = mean(rec, b - edge, b);
  return { at: last, change: { d: first != null && last != null ? last - first : null, over: overWords(win, atNow) } };
}

/** The gradient across the liver at the window's right edge, from the record (the portal vein and the IVC over the last 3% of the window, their difference at a tenth each: text/line.ts tenthGap),
 *  for a window in the past: the PSG of THAT moment, not of now (bug hunt 4 Dec, S-7). Null where the record holds nothing there. */
export function psgAt(r: Pick<RecordReader, 'band'>, win: Win): number | null {
  const [a, b] = win, edge = Math.max(SEC, (b - a) * 0.03), rec = r as RecordReader;
  const pv = mean(rec, b - edge, b, 'CONF'), ivc = mean(rec, b - edge, b, 'IVCS');
  return pv == null || ivc == null ? null : tenthGap(pv, ivc);
}

/** The parameters the patient had at a moment of the stay: those the last History entry at or before it left them with (an entry without `at` is at its day), or null before any. */
/** The engine's record of the moment at `t` (the metrics of the last entry with a pinned frame at or before it), or null: whether the HVPG could be measured then is its hvpgValid. */
export function readAt(entries: readonly { day: number; at?: number; frame?: { metrics?: object } }[], t: number): object | null {
  let best: { a: number; m: object } | null = null;
  for (const e of entries) { const a = e.at ?? e.day; if (e.frame?.metrics != null && a <= t + 1e-9 && (best == null || a >= best.a)) best = { a, m: e.frame.metrics }; }
  return best?.m ?? null;
}
export function paramsAt(entries: readonly { day: number; at?: number; params?: unknown }[], t: number): unknown {
  let best: { a: number; p: unknown } | null = null;
  for (const e of entries) { const a = e.at ?? e.day; if (e.params != null && a <= t + 1e-9 && (best == null || a >= best.a)) best = { a, p: e.params }; }
  return best?.p ?? null;
}
