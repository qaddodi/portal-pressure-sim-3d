// The zone marks of the Lobule: the numbers 1 2 3 stood in a row across the lobule with an arrow from each to the next, portal tract to central vein (Mohammad, 8 Dec 2026: option 4 of the
// Lobule 2 mocks, "4 but has to be better visible like label style outline of arrows and 1 2 3 similar to how we did the numbers on other slides").
// The numbers are the step numbers' look (docs/approved/step-markers.md: bold Inter in the text colour with the names' halo), the arrows are the labels' own line (the ink over the halo).
// This file is the pure part: where the marks stand on the plate and whether they may show. LobuleCaptions.tsx draws them.
import type { Box } from '../labels/geometry.ts';
import { ZONE_Q } from './captions.ts';

/** Where each number stands on the plate, in lobule radii: along the line from the tract corner (-1, 0) to the central vein (0, 0), at the shares of the radius the zone names use (ZONE_Q: 0.83,
 *  0.51, 0.2 from the centre), and one row above that line (plate y runs down). */
export const ZONE_MARK_X = ZONE_Q.map((q) => -q) as readonly number[];
export const ZONE_MARK_Y = -0.2;
/** The air between a number's box and the arrow that leaves or reaches it, and the arrow's head and shaft, CSS px. */
export const ZONE_ARROW = { gap: 10, head: 12, halfHead: 6.5, shaft: 3.4, shortest: 22 } as const;

export interface ZoneArrow { x0: number; y0: number; x1: number; y1: number; len: number; angle: number }
export interface ZoneMarkPlan { nums: { x: number; y: number }[]; arrows: ZoneArrow[]; half: number }

/** The marks on the screen for a projection of the plate: the three numbers' centres and the arrows between them (each shortened by the number's half size and the gap). */
export function zoneMarkPlan(proj: (x: number, y: number) => readonly [number, number], half: number): ZoneMarkPlan {
  const nums = ZONE_MARK_X.map((x) => { const [px, py] = proj(x, ZONE_MARK_Y); return { x: px, y: py }; });
  const arrows: ZoneArrow[] = [];
  for (let i = 0; i < nums.length - 1; i++) {
    const a = nums[i]!, b = nums[i + 1]!, dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, cut = half + ZONE_ARROW.gap;
    const len = d - 2 * cut;
    arrows.push({ x0: a.x + ux * cut, y0: a.y + uy * cut, x1: b.x - ux * cut, y1: b.y - uy * cut, len, angle: Math.atan2(dy, dx) });
  }
  return { nums, arrows, half };
}

/** The marks show only whole: every number inside the view with `air` px round it, none under a card or other blocker, and room for both arrows. A view that frames only the tract (the triad) holds
 *  one number or none and shows no marks, never a lone 1. */
export function zoneMarksShown(plan: ZoneMarkPlan, view: Box, blockers: readonly Box[], air = 12): boolean {
  const h = plan.half + air;
  for (const n of plan.nums) {
    if (!(n.x - h > view.x0 && n.x + h < view.x1 && n.y - h > view.y0 && n.y + h < view.y1)) return false;
    if (blockers.some((b) => n.x + h > b.x0 && n.x - h < b.x1 && n.y + h > b.y0 && n.y - h < b.y1)) return false;
  }
  return plan.arrows.every((a) => a.len >= ZONE_ARROW.shortest);
}
