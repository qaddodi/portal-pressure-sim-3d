// The Chart's window moves that are not a preset: two fingers, and following the live edge. Pure, so a test reads the rule: the clock is held only while the window's right edge is at the
// newest moment and the model runs; a window on the past stays where it is.
import { SEC, atHead, presetWindow, toHead, type Preset, type PresetView, type Win } from './presets.ts';
import { slid, zoomed } from './store.ts';

/**
 * The window a two-finger move leaves: zoomed by `factor` about the day under the fingers' old midpoint, then slid by the midpoint's own move
 * (`shiftDays` at the old scale, so `/ factor` at the new). Kept in [2 s, the run].
 */
export function twoFinger(win: Win, full: Win, factor: number, anchor: number, shiftDays: number): [number, number] {
  const z = zoomed(win, full, factor, anchor), run = full[1] - full[0];
  // (a shift is never more than the run: past that the window is at its end anyway, and the sums keep their digits)
  const s = Math.max(-run, Math.min(run, shiftDays / factor));
  return slid([z[0] + s, z[1] + s], full);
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
  if (!atHead(win, head, followTol(w, i.plotW))) return { hold: false, win: null };
  const next = (i.preset && i.preset !== 'all' ? presetWindow(i.preset, { ...i.view, head, pin: null }) : null) ?? toHead(win, head);
  // (a move under half a pixel is not drawn)
  const half = (w / Math.max(1, i.plotW)) / 2;
  return { hold: true, win: Math.abs(next[1] - win[1]) < half && Math.abs(next[0] - win[0]) < half ? null : next };
}
