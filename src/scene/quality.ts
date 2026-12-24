// Settings > Figure detail and Sharp while moving, as pixel ratios for the canvas (parity plan section 6). Each step aims at a rung of the screen's own ladder of ratios (below):
// Soft the floor, Standard the one nearest 1.5x, Sharp the top; with Sharp while moving off, a gesture or a camera move draws at 1x and the figure comes back to its detail when it settles.
import { FIGURE_DETAIL } from '../state/settings.ts';
import { LITE_DPR } from '../state/lite.ts';

/** The figure never draws above 2x, on any screen (a 3x phone gains nothing from it at this line width, and costs a third more pixels than 2x for no change in the art). */
export const MAX_FIGURE_DPR = 2;

/**
 * The most pixels the figure's drawing buffer may have, at any detail: a full-HD screen at 2x (1920 x 1080 x 4) passes whole. A bigger window (an ultrawide, a 4K display on Sharp) gets
 * the largest ratio that fits (a 3440 x 1440 window at 1.5x would be an 11 MP buffer, for no change in the art); the ratio never goes under 1.
 */
export const MAX_BUFFER_PIXELS = 8_300_000;

// ---- the ratios that divide the screen (GFX-02) ----------------------------------------------------------------------------------------------------------------------
// The browser stretches the drawing buffer onto the screen with a bilinear filter. At a whole-number stretch every canvas pixel covers a whole block of screen pixels and a
// 1.6 CSS px ink line keeps its
// edge; at any other stretch (1.5x on a 2x Mac: 1.33; 2x on a 3x iPhone: 1.5) every edge is resampled and blurs. So the figure draws only at a ratio the screen divides by a whole number: the screen's
// own ratio over a whole number k (2x screen: 2x, 1x; 3x screen: 3x, 1.5x, 1x). The rungs the figure may use are those, from 1x up to MAX_FIGURE_DPR.
const EPS = 1e-9;

/** The device's divisor ratios from 1x up, ascending, within MAX_FIGURE_DPR; 1x is always on it (the Soft rung: where the screen divides by no whole number the figure still has its floor). */
export function ratioLadder(deviceRatio: number): readonly number[] {
  if (deviceRatio === lastRatio) return lastLadder;   // (asked on every camera frame of a move: the one screen's ladder is kept, review 19 Dec B-13)
  const r = deviceRatio > 1 ? deviceRatio : 1, out = new Set<number>([1]);
  for (let k = 1; k <= Math.floor(r + EPS); k++) { const x = r / k; if (x >= 1 - EPS && x <= MAX_FIGURE_DPR + EPS) out.add(x); }
  lastRatio = deviceRatio; lastLadder = Object.freeze([...out].sort((a, b) => a - b));
  return lastLadder;
}
let lastRatio = NaN, lastLadder: readonly number[] = [1];

/** The largest rung at or under `limit`; the ladder's floor (1x) when the limit is under every rung. A limit between two rungs (the pixel budget) takes the rung under it. */
const snapDown = (ladder: readonly number[], limit: number): number => { let at = ladder[0]!; for (const x of ladder) if (x <= limit + EPS) at = x; return at; };

/**
 * The rung each Figure detail step aims at on this ladder (settings.ts FIGURE_DETAIL): Soft the floor (1x), Standard the rung nearest 1.5x with a tie going up
 * (2x on a 2x screen, 1.5x on a 3x one), Sharp the top rung.
 */
export function stepRung(aim: 'floor' | 'default' | 'top', ladder: readonly number[]): number {
  if (aim === 'floor') return ladder[0]!;
  if (aim === 'top') return ladder[ladder.length - 1]!;
  let best = ladder[0]!;
  for (const x of ladder) if (Math.abs(x - 1.5) <= Math.abs(best - 1.5) + EPS) best = x;   // (a later rung wins a tie: the one up)
  return best;
}

/**
 * The pixel ratio the figure draws at. `cssPixels` is the canvas's area in CSS pixels (the window's, for the full-window stage); 0 or left out means no budget (a test, a tool).
 * The result is always a rung of the ladder (so never a stretch the browser has to resample); the pixel budget takes the rung under what fits, and the floor is 1x.
 */
export function figureDpr(detail: number, sharpMoving: boolean, moving: boolean, deviceRatio: number, lite = false, cssPixels = 0): number {
  const ladder = ratioLadder(deviceRatio);
  const fit = cssPixels > 0 ? Math.sqrt(MAX_BUFFER_PIXELS / cssPixels) : Infinity;
  const settle = (rung: number): number => Math.min(rung, snapDown(ladder, fit));   // (the budget takes the rung under it, never under the floor)
  if (lite) return settle(snapDown(ladder, LITE_DPR));   // (the lite figure draws at 1x, whatever Figure detail says)
  const step = FIGURE_DETAIL[Math.max(0, Math.min(FIGURE_DETAIL.length - 1, Math.round(detail)))]!;
  const chosen = moving && !sharpMoving ? ladder[0]! : stepRung(step.aim, ladder);
  return settle(chosen);
}

/** The stage fills the window: its area in CSS pixels (0 where there is no window). */
export const stagePixels = (): number => (typeof window === 'undefined' ? 0 : (window.innerWidth || 0) * (window.innerHeight || 0));

// A phone held 60 a second for about ten seconds of turning, then slowed itself to 13 (?perf 24 Dec): half the frames, the same pictures.
export const TURN_FRAME_MS = 33;
/** The clock's frame floor for a moving figure: a phone's alone (the lite figure has its own, state/lite.ts). */
export const turnFloor = (layout: string | undefined, moving: boolean): number => (moving && layout?.startsWith('phone') ? TURN_FRAME_MS : 0);
