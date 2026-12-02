// Settings > Figure detail and Sharp while moving, as pixel ratios for the canvas (parity plan section 6). Detail caps the figure's pixel ratio at 1x, 1.5x or 2x
// (never above what the screen has); with Sharp while moving off, a gesture or a camera move draws at 1x and the figure comes back to its detail when it settles.
import { FIGURE_DETAIL } from '../state/settings.ts';
import { LITE_DPR } from '../state/lite.ts';

/** The figure never draws above 2x, on any screen (a 3x phone gains nothing from it at this line width, and costs a third more pixels than 2x for no change in the art). */
export const MAX_FIGURE_DPR = 2;
/** From this pixel ratio up the canvas has no multisampling: the lines are anti-aliased in their shaders and 4x samples on every pass is what a phone cannot spare (plan 8.2). */
export const MSAA_OFF_FROM_DPR = 2;

/**
 * The most pixels the figure's drawing buffer may have, at any detail: a full-HD screen at 2x (1920 x 1080 x 4) passes whole. A bigger window (an ultrawide, a 4K display on Sharp) gets
 * the largest ratio that fits (a 3440 x 1440 window at 1.5x would be an 11 MP buffer, for no change in the art); the ratio never goes under 1.
 */
export const MAX_BUFFER_PIXELS = 8_300_000;

/** The pixel ratio the figure draws at. `cssPixels` is the canvas's area in CSS pixels (the window's, for the full-window stage); 0 or left out means no budget (a test, a tool). */
export function figureDpr(detail: number, sharpMoving: boolean, moving: boolean, deviceRatio: number, lite = false, cssPixels = 0): number {
  if (lite) return Math.max(1, Math.min(LITE_DPR, deviceRatio || 1));   // (the lite figure draws at 1x, whatever Figure detail says)
  const cap = FIGURE_DETAIL[Math.max(0, Math.min(FIGURE_DETAIL.length - 1, Math.round(detail)))].dpr;
  const want = moving && !sharpMoving ? 1 : cap;
  const fit = cssPixels > 0 ? Math.sqrt(MAX_BUFFER_PIXELS / cssPixels) : Infinity;
  return Math.max(1, Math.min(want, MAX_FIGURE_DPR, deviceRatio || 1, fit));
}

/** The stage fills the window: its area in CSS pixels (0 where there is no window). */
export const stagePixels = (): number => (typeof window === 'undefined' ? 0 : (window.innerWidth || 0) * (window.innerHeight || 0));

/** Whether the canvas is made with multisampling, for the pixel ratio the figure will rest at. A context's antialias is fixed when it is made, so Stage keys the canvas on this answer. */
export const msaaFor = (restDpr: number): boolean => restDpr < MSAA_OFF_FROM_DPR;
