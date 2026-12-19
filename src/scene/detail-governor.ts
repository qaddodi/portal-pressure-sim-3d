// N1: the figure's own safety against a stall. Settings > Figure detail is the CEILING the person chose; when the frames that are being drawn run slow for a while (a phone that is
// warm, a big view on a small GPU) the governor takes one notch of detail off (detail-cuts.ts), and again if it must, and gives the notch back only after a long calm and never in a way that
// bounces (a drop soon after a raise doubles the wait). It only ever lowers below the ceiling, it never raises above it, and the figure changes size only at rest, so nothing pops.
// Pure: Stage feeds it the clock's frame times and reads `drop`; tests/detail-governor.test.ts drives it with made-up frames.
//
// It judges what a frame COST, never the cadence the clock chose (PERF-01, F-44). The clock paces ambient-only frames (marks going round) at 30 a second, 15 on a phone, and the lite figure
// at 20, so a still, playing figure has gaps of 33 to 50 ms by design. Each frame therefore carries `pace`, the gap the clock chose before it (frame.ts FrameInfo.pace); a gap is allowed
// that much more before it counts as slow, and the work time of the frame before it (`prevMs`, the cost the clock timed) is judged on its own. A gap the display chose (pace 0: a gesture,
// a camera move, an ease) is judged against the DISPLAY'S OWN cadence, measured (RESP-13): the median gap of the full-rate frames, the fastest seen in the last CADENCE_KEEP_MS of page
// time. A display that is capped at 30 a second (an iPhone in Low Power Mode) has a steady 33 ms gap that is its rate, not slowness; load shows as gaps worse than the cadence the display
// has shown, or as work time. A cadence slower than CADENCE_CAP_MS (under about 29 a second) is never taken as a display's: that is slowness whoever causes it.

/** A frame slower than this (under about 40 per second) counts as slow. Frames are judged only while they run back to back: a gap longer than GAP_MS is a pause, not a slow frame. */
export const SLOW_MS = 25;
/** Under this a frame is calm (a steady 60 per second with room to spare). */
export const CALM_MS = 18;
/** (150: two slots of the phone's 15 a second ambient pace, 133 ms, are still judged: a struggling idle phone is not read as a pause) */
export const GAP_MS = 150;
/** Frames in a judging window, and how many of them decide: half slow takes a notch down; all of them calm (after the hold) gives one back. */
export const WINDOW = 24;
/** The most notches on any screen (detail-cuts.ts: the three before the pixel ratio, and two rungs of it); a screen with fewer worth taking sets `max` (Stage). */
export const MAX_DROP = 5;
export const HOLD_MS = 30_000;
export const MAX_HOLD_MS = 480_000;
/** The cadence assumed until a window has measured one (a 60 Hz display). */
export const DEFAULT_CADENCE_MS = 1000 / 60;
/** The slowest gap taken as a display's own cadence (a 30 a second cap, with a little over). */
export const CADENCE_CAP_MS = 34;
/** How long a measured cadence is remembered (page time): a display that gets capped later (Low Power Mode switched on) is believed after this. */
export const CADENCE_KEEP_MS = 120_000;
/** Full-rate frames a window needs before its median counts as a measure of the display. */
export const CADENCE_MIN_FRAMES = 12;

interface Sample { dt: number; ms: number; pace: number }
export interface Governor {
  drop: number; slow: number; calm: number; n: number; changedAt: number; hold: number; raisedAt: number;
  /** the frames of the window being judged, and the median full-rate gap of each recent window (page time `at`) */
  win: Sample[]; meds: { at: number; med: number }[];
  /** the display's cadence as measured, ms */
  cadence: number;
  /** the most notches this screen has worth taking (detail-cuts.ts maxDrop) */
  max: number;
}
export const newGovernor = (now = 0): Governor => ({
  drop: 0, slow: 0, calm: 0, n: 0, changedAt: now, hold: HOLD_MS, raisedAt: -Infinity, win: [], meds: [], cadence: DEFAULT_CADENCE_MS, max: MAX_DROP,
});

/**
 * A full-rate frame is slow when its gap is well over the display's cadence (and over SLOW_MS, so a 120 Hz display is not held to 10 ms), calm when it is within a tenth of it.
 * A paced frame is slow only when it came two whole paced intervals late, or two display ticks past its slot (it missed whole slots, which a vsync rounding never does), and never
 * calm (below). Work over SLOW_MS is slow in either.
 */
export const isSlow = (dt: number, ms: number, pace: number, cadence = DEFAULT_CADENCE_MS): boolean =>
  ms > SLOW_MS || (pace > 0 ? dt > Math.max(2 * pace, pace + 2 * cadence) : dt > Math.max(SLOW_MS, 1.15 * cadence));
// (only a full-rate frame proves calm: an idle phone's paced frames come on time while a move runs at 15 a second, and gave back every notch between gestures, 19 Dec ?perf)
export const isCalm = (dt: number, ms: number, pace: number, cadence = DEFAULT_CADENCE_MS): boolean =>
  pace === 0 && ms <= CALM_MS && dt <= Math.max(CALM_MS, 1.1 * cadence);

/** The median of the full-rate gaps in a window, or 0 when there were too few of them to say. */
function medianGap(win: Sample[]): number {
  const gaps = win.filter((f) => f.pace === 0).map((f) => f.dt).sort((a, b) => a - b);
  return gaps.length < CADENCE_MIN_FRAMES ? 0 : gaps[gaps.length >> 1]!;
}

/**
 * One drawn frame at page time `now`, `dt` ms after the frame before. `ms` is the work the frame before took and `pace` the gap the clock chose before this one (0: none), both from FrameInfo.
 * Returns the notches of detail to take off the ceiling (0 to `g.max`).
 */
export function govern(g: Governor, now: number, dt: number, ms = 0, pace = 0): number {
  if (g.drop > g.max) { g.drop = g.max; g.changedAt = now; }
  if (!(dt > 0) || dt > GAP_MS) { g.slow = g.calm = g.n = 0; g.win.length = 0; return g.drop; }   // (a pause or the first frame: judge a fresh window)
  g.win.push({ dt, ms, pace });
  if (g.win.length < WINDOW) return g.drop;
  // (the window is judged whole, once its own median has been added to what the display has shown: a first window on a capped display is judged against its own cadence, not an assumed 60 Hz)
  const win = g.win.splice(0), med = medianGap(win);
  if (med > 0) g.meds.push({ at: now, med: Math.min(med, CADENCE_CAP_MS) });
  while (g.meds.length > 0 && now - g.meds[0]!.at > CADENCE_KEEP_MS) g.meds.shift();
  g.cadence = g.meds.length > 0 ? Math.min(...g.meds.map((m) => m.med)) : DEFAULT_CADENCE_MS;
  let slow = 0, calm = 0;
  for (const f of win) { if (isSlow(f.dt, f.ms, f.pace, g.cadence)) slow++; else if (isCalm(f.dt, f.ms, f.pace, g.cadence)) calm++; }
  g.slow = g.calm = g.n = 0;
  if (slow >= WINDOW / 2 && g.drop < g.max) {
    if (now - g.raisedAt < HOLD_MS / 2) g.hold = Math.min(MAX_HOLD_MS, g.hold * 2);   // (it came straight back: wait longer before trying again)
    g.drop++; g.changedAt = now;
  } else if (calm === WINDOW && g.drop > 0 && now - g.changedAt >= g.hold) {
    g.drop--; g.changedAt = now; g.raisedAt = now;
  }
  return g.drop;
}
