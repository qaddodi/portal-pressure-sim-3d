// A phone held sideways: the dock and the view pill are one row when both fit the usable width (the screen less its safe insets and one edge each side), else the pill stands above the dock.
// Pure numbers, so a test judges every size; the page reads the two widths (use-dock-fit.ts) and room.ts publishes the bounds.
import type { Rect, Viewport } from '../layout/device.ts';
import { PHONE_EDGE } from '../layout/column.ts';
import { M } from './metrics.ts';

/** The gap between the dock and the pill beside it, and over it when it stands above. */
export const PAIR_GAP = M.viewGapAbove;
/** The pill's padding on a phone held sideways (app-11-deck-visuals.css: 4 px, with 30 px buttons). */
export const SIDE_PILL_PAD = 4;
/** The dock's height on a phone held sideways (`.stage-bar.bottom { height: 52px }`) and the gap under it (`bottom: safe + 6px`). */
export const SIDE_DOCK_H = M.phoneTimelineH;
export const SIDE_PILL_H = SIDE_PILL_PAD * 2 + M.viewBtnH;

/** `pair`: one row, centred. `stack`: the dock across the usable width, the pill centred above it. `compact`: stacked, the readings leave the dock (it alone is wider than the room). */
export type DockMode = 'pair' | 'stack' | 'compact';
export interface DockWidths { dock: number; pill: number }
export interface DockPlan {
  mode: DockMode;
  /** What the sides leave: the screen less the safe insets and one edge each side. */
  usable: Rect;
  /** Where each stands, px from the screen's left, and how wide. */
  dock: { x: number; w: number };
  pill: { x: number; w: number };
  /** Both together, the screen's top-left origin, over the dock's height (and the pill's, when it stands above). */
  bounds: Rect;
}

/** The room the dock and pill may use across the screen. */
export function usableRow(vp: Viewport): Rect {
  const x = vp.safe.left + PHONE_EDGE;
  return { x, y: 0, w: Math.max(0, vp.w - vp.safe.left - vp.safe.right - 2 * PHONE_EDGE), h: vp.h };
}

/** The arrangement for a dock `w.dock` wide and a pill `w.pill` wide when each has all the room it wants. */
export function planDock(vp: Viewport, w: DockWidths): DockPlan {
  const usable = usableRow(vp);
  const dock = Math.ceil(w.dock), pill = Math.ceil(w.pill), need = dock + PAIR_GAP + pill;
  const top = vp.h - vp.safe.bottom - M.phoneInset - SIDE_DOCK_H;
  if (need <= usable.w) {
    const x = usable.x + Math.floor((usable.w - need) / 2);
    return { mode: 'pair', usable, dock: { x, w: dock }, pill: { x: x + dock + PAIR_GAP, w: pill }, bounds: { x, y: top, w: need, h: SIDE_DOCK_H } };
  }
  return {
    mode: dock <= usable.w ? 'stack' : 'compact', usable,
    dock: { x: usable.x, w: usable.w }, pill: { x: usable.x + Math.floor((usable.w - pill) / 2), w: Math.min(pill, usable.w) },
    bounds: { x: usable.x, y: top - PAIR_GAP - SIDE_PILL_H, w: usable.w, h: SIDE_DOCK_H + PAIR_GAP + SIDE_PILL_H },
  };
}
