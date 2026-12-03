// The Chart's presets and the moves that change its window (docs/approved/chart-timescale.md, picked 2 Dec 2026): 10 s, 2 min, 1 h, 7 days, All, each a window of stay days
// (a float: stay seconds / 86400, the contract's one unit) and nothing else. Pure: the card, the keys, openChart and the tests all read these, so a word means one window everywhere.


import { SECOND, type StayDays } from '../record/index.ts';
import { spanWord } from './words.ts';

export type { StayDays };
/** one second in stay days */
export const SEC: StayDays = SECOND;
export type Preset = '10s' | '2m' | '1h' | 'days' | 'all';
export type Win = readonly [StayDays, StayDays];

/** The narrowest window the Chart shows: two seconds, a couple of beats */
export const MIN_WIN: StayDays = 2 * SEC;

export interface PresetRow { id: Preset; word: string; /** the window's length in stay days; null: the whole stay */ span: StayDays | null }
export const PRESETS: readonly PresetRow[] = [
  { id: '10s', word: '10 s', span: 10 * SEC },
  { id: '2m', word: '2 min', span: 120 * SEC },
  { id: '1h', word: '1 h', span: 3600 * SEC },
  { id: 'days', word: '7 days', span: 7 },
  { id: 'all', word: 'All', span: null },
];

/** What a preset reads: the live edge, the run the Chart shows (`span`: the day points and the bedside record together, use-data.ts fullOf), and the moment pinned on the chart, if any */
export interface PresetView { head: StayDays | null; span: Win | null; pin?: StayDays | null }

/**
 * The one way the card, the header and follow-live make a PresetView: from the run the Chart shows, never the bedside record alone.
 * (Root cause of "a 120-day course offers only 10 s and All", 3 Dec audit #5: the presets read `chartRecord.span()`, the minutes of bedside time, so 1 h and 7 days were longer than the "stay".)
 * The live edge is the bedside record's newest moment, or the run's end when nothing was recorded at the bedside.
 */
export const presetView = (run: Win, head: StayDays | null, pin: StayDays | null = null): PresetView =>
  // (the run is re-read four times a second, the head every frame: the run reaches the head, so a preset that follows it never lags the newest moment)
  ({ head: head ?? run[1], span: [run[0], Math.max(run[1], head ?? run[1])], pin });

/** the presets whose right edge is the live edge ("Now"): while the model runs they follow it whatever it moved since the press (moves.ts followNow) */
export const ENDS_AT_NOW: ReadonlySet<Preset> = new Set<Preset>(['10s', '2m']);


/**
 * The window a preset means, or null for the whole stay (which follows the stay as it grows). It ends at the live edge (10 s, 2 min) or at the pinned moment if one is on the chart
 * (1 h, Days), and is as long as its word says; a stay that holds less is shown from its first moment, never padded with time that was not kept.
 */
export function presetWindow(preset: Preset, v: PresetView): Win | null {
  const row = PRESETS.find((p) => p.id === preset)!;
  if (row.span == null || !v.span) return null;
  const [s0, s1] = v.span, head = Math.min(s1, v.head ?? s1);
  const pinned = !ENDS_AT_NOW.has(preset) && v.pin != null && v.pin >= s0 && v.pin <= s1;
  const end = pinned ? v.pin! : head;
  return [Math.max(s0, end - row.span), end];
}

/** whether a window's right edge is at the live edge (within `tol` days: about a pixel) */
export const atHead = (win: Win, head: StayDays | null, tol: number): boolean => head != null && win[1] >= head - Math.max(tol, 1e-12);

/** a window moved so it ends at `head`, its width kept */
export const toHead = (win: Win, head: StayDays): Win => [head - (win[1] - win[0]), head];

/** The window that holds one visit, with a little air either side: 1.5% of it, inside the view rule's tolerance (view.ts VIEW_TOL), so a visit opened by a tap reads in its own minutes
 *  (4% of air either side made it a days window, tinted and in days, 2 Dec) */
export function visitWindow(v: { a: StayDays; b: StayDays }): Win {
  const mid = (v.a + v.b) / 2, half = Math.max(MIN_WIN, (v.b - v.a) * 1.03) / 2;
  return [mid - half, mid + half];
}

/** Which preset a window is (within a hair), or null when a hand made it; null window is All */
export function presetOf(win: Win | null, v: PresetView): Preset | null {
  if (win == null) return 'all';
  for (const p of PRESETS) {
    if (p.id === 'all') continue;
    const w = presetWindow(p.id, v);
    if (w && Math.abs(w[0] - win[0]) <= 0.5 * SEC && Math.abs(w[1] - win[1]) <= 0.5 * SEC) return p.id;
  }
  return null;
}

export type KeyMove =
  | { kind: 'pan'; by: number }
  | { kind: 'zoom'; factor: number }
  | { kind: 'now' }
  | { kind: 'start' }
  | { kind: 'fit' };

/** What a key does to the window: arrows pan a tenth of it (Shift: a whole window), + and - zoom by 2x, End goes to now, Home to the first moment, 0 fits everything recorded. Anything else: null. */
export function keyMove(key: string, shift = false): KeyMove | null {
  switch (key) {
    case 'ArrowLeft': return { kind: 'pan', by: shift ? -1 : -0.1 };
    case 'ArrowRight': return { kind: 'pan', by: shift ? 1 : 0.1 };
    case '+': case '=': return { kind: 'zoom', factor: 2 };
    case '-': case '_': return { kind: 'zoom', factor: 0.5 };
    case 'End': return { kind: 'now' };
    case 'Home': return { kind: 'start' };
    case '0': return { kind: 'fit' };
    default: return null;
  }
}

/** The visit that holds a moment (visits are in order and do not overlap), or null */
export function visitAt<V extends { a: StayDays; b: StayDays }>(visits: readonly V[], day: StayDays): V | null {
  let lo = 0, hi = visits.length - 1;
  while (lo <= hi) { const m = (lo + hi) >> 1, v = visits[m]!; if (day < v.a) hi = m - 1; else if (day > v.b) lo = m + 1; else return v; }
  return null;
}

/** one word of the preset row: a window length said as number and unit, or "All" */
export interface RowWord { key: string; word: string; on: boolean; /** the preset it jumps to; null for the window's own length (a hand made it) */ preset: Preset | null }

/**
 * The preset row (owner's pick A, 2 Dec 2026: words told by weight). Only the scales the record holds appear (a preset longer than the stay would be the whole stay under another name), All
 * always; the chosen word is the one that is on, and a window a hand made shows its own length in its place, so exactly one word is on at every window.
 */
export function presetRow(stayLen: StayDays | null, win: Win | null, preset: Preset | null): RowWord[] {
  const len = stayLen ?? 0, width = win ? win[1] - win[0] : len;
  const whole = win == null || width >= len - 0.5 * SEC;
  const chosen: Preset | null = preset ?? (whole ? 'all' : null);
  const rows: RowWord[] = PRESETS.filter((p) => p.id === 'all' || p.id === chosen || (p.span != null && p.span <= len + 0.5 * SEC))
    .map((p) => ({ key: p.id, word: p.word, on: p.id === chosen, preset: p.id }));
  if (chosen == null) {
    // (a hand-made window sits among the presets by its length, before the first one longer than it)
    const at = rows.findIndex((r) => r.preset !== 'all' && (PRESETS.find((p) => p.id === r.preset)!.span ?? Infinity) > width);
    const own: RowWord = { key: 'own', word: spanWord(width), on: true, preset: null };
    rows.splice(at < 0 ? rows.length - 1 : at, 0, own);
  }
  return rows;
}
