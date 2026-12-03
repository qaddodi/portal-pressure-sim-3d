// The Chart's window moves that are not a preset: two fingers, and following the live edge. Pure, so a test reads the rule: the clock is held only while the window's right edge is at the
// newest moment and the model runs; a window on the past stays where it is.
import { ENDS_AT_NOW, MIN_WIN, SEC, atHead, presetWindow, toHead, visitAt, type Preset, type PresetView, type Win } from './presets.ts';
import { slid } from './store.ts';

/** What a window is looked at through: the axis' position of a day and the day at a position (pace.ts Pace has both). Linear when the days are not paced. */
export interface Axis { at(day: number): number; day(pos: number): number }
export const LINEAR: Axis = { at: (d) => d, day: (p) => p };

/** the least a window may be where the record holds nothing finer: one day (the day points); inside a bedside visit it is 2 s */
export const DAY_FLOOR = 1;
/** how narrow a window may get about `at`: 2 s inside a bedside visit, a day anywhere else (the record holds nothing in between there) */
export function floorAt(visits: readonly { a: number; b: number }[], at: number): number {
  return visitAt(visits, at) ? MIN_WIN : DAY_FLOOR;
}

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

/**
 * The window a zoom, a pinch or a pan leaves, made on the axis the chart is drawn on (the paced one), never on the days: the paced width is `1 / factor` of what it was, and the day `anchor` ends
 * at `fxNow` (0 to 1) of the window's width, by default where it was, so the point under the pointer stays under it. The window stays inside the run (shifted, never narrowed, at its ends), is never
 * wider than the run, and zooming in never goes under `floor` days (or the width it already has); zooming out never narrows it.
 * (Root cause of "it zooms into empty area", 2 Dec: the anchor kept its place in DAYS while the pointer is on the PACED axis, where a visit is 36 px of days that hold seconds; each step moved the
 * window away from the visit, onto days that hold none.)
 */
export function zoomPaced(win: Win, full: Win, axis: Axis, factor: number, anchor: number, fxNow?: number, floor: number = MIN_WIN): [number, number] {
  const A0 = axis.at(win[0]), P = Math.max(1e-12, axis.at(win[1]) - A0), F0 = axis.at(full[0]), F1 = axis.at(full[1]), FP = Math.max(1e-12, F1 - F0);
  const ap = axis.at(anchor), fx = clamp(fxNow ?? (ap - A0) / P, 0, 1), P2 = Math.min(FP, P / factor);
  if (P2 >= FP - 1e-12) return [full[0], full[1]];
  let a = ap - fx * P2;
  a = clamp(a, F0, F1 - P2);
  let d0 = axis.day(a), d1 = axis.day(a + P2);
  // the least width: a zoom in does not go under `floor` (a window already narrower than it stays as wide as it is)
  const least = Math.min(floor, win[1] - win[0], full[1] - full[0]);
  if (d1 - d0 < least && factor > 1) { d0 = anchor - fx * least; d1 = d0 + least; }
  return slid([d0, d1], full);
}

/** The window a pan leaves: moved by `by` of its own width on the paced axis (so on screen), inside the run, its paced width kept. */
export function panPaced(win: Win, full: Win, axis: Axis, by: number): [number, number] {
  const A0 = axis.at(win[0]), P = axis.at(win[1]) - A0, F0 = axis.at(full[0]), F1 = axis.at(full[1]);
  const a = clamp(A0 + by * P, F0, Math.max(F0, F1 - P));
  return slid([axis.day(a), axis.day(a + P)], full);
}

/** a window moved so it ends at `head`, its paced width kept (Now) */
export function toHeadPaced(win: Win, head: number, axis: Axis, full: Win): [number, number] {
  const P = axis.at(win[1]) - axis.at(win[0]), B = axis.at(head);
  return slid([axis.day(B - P), head], full);
}

/** how near the live edge a window's right edge counts as "at it": two pixels of the window, never under 0.3 s (the trace's own head lags the newest sample a little) */
export const followTol = (width: number, plotW: number): number => Math.max((2 * width) / Math.max(1, plotW), 0.3 * SEC);

export interface FollowIn {
  win: Win | null;
  preset: Preset | null;
  head: number | null;
  /** the model's clock runs */
  running: boolean;
  /** a hand is on the window (a drag, a pinch, the wheel) */
  paused: boolean;
  plotW: number;
  view: PresetView;
}
export interface FollowOut {
  /** the Chart asks for frames (for the page only) */
  hold: boolean;
  /** the window to set now, or null to leave it */
  win: Win | null;
}

/**
 * What follow-live does: it holds frames only while the window (a zoomed one: the whole stay already grows with the run) ends at the live edge and the clock runs, and no hand is on it.
 * Each step the window is moved so it ends at the newest moment, as long as it was before (a preset is made again, so a short stay grows to its length).
 */
export function followNow(i: FollowIn): FollowOut {
  const { win, head } = i;
  if (!win || head == null || !i.running || i.paused) return { hold: false, win: null };
  const w = win[1] - win[0];
  // a 10 s or 2 min preset is the live edge by its word: it follows whatever the head moved since the press (3 Dec audit #6: at 2x and faster the head ran past the
  // 0.3 s tolerance before the first check, CHECK_MS later, and the preset landed on "Back to now"); any other window follows only while it is at the head
  const live = i.preset != null && ENDS_AT_NOW.has(i.preset);
  if (!live && !atHead(win, head, followTol(w, i.plotW))) return { hold: false, win: null };
  const next = (i.preset && i.preset !== 'all' ? presetWindow(i.preset, { ...i.view, head, pin: null }) : null) ?? toHead(win, head);
  // (a move under half a pixel is not drawn)
  const half = (w / Math.max(1, i.plotW)) / 2;
  return { hold: true, win: Math.abs(next[1] - win[1]) < half && Math.abs(next[0] - win[0]) < half ? null : next };
}
