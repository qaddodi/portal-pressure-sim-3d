// Where the endoscopic lens may stand on the stage, and what it keeps clear of (review 3 Dec P-08). Pure: node judges it.
import type { ScopeRingScreen } from '../../scene/disease/scope-ring.ts';
import type { Box } from '../../scene/labels/geometry.ts';
import { creditClaim } from '../../scene/labels/credit-claim.ts';
import { chromeClaims } from '../../scene/labels/chrome-claims.ts';
import type { Boxes } from '../ui-store.ts';
import type { Viewport } from '../layout/device.ts';

/** The stage's room for the lens (inside the safe areas: never under the status bar or the home indicator), and the rectangles it keeps clear of, in CSS px: the bleed, the cards,
 *  the pill with its lens key, the ©, and the app's own chrome (the painted key and chips, labels/chrome-claims.ts). Review 3 Dec P-08: it kept off the cards and the bare pill only.
 *  (The station names keep off the lens, scope-claims.ts, not the other way round.) Pure: node judges it. */
export function fieldOf(
  ring: Pick<ScopeRingScreen, 'bleed'>, ui: { vp: Viewport; boxes: Boxes },
  keep: { credit: readonly Box[]; chrome: readonly Box[] } = { credit: creditClaim.boxes, chrome: chromeClaims.boxes },
) {
  const { vp, boxes } = ui;
  const rects: { l: number; t: number; r: number; b: number }[] = [ring.bleed];
  const add = (q: { x: number; y: number; w: number; h: number } | null) => { if (q && q.w > 2 && q.h > 2) rects.push({ l: q.x, t: q.y, r: q.x + q.w, b: q.y + q.h }); };
  add(boxes.words); add(boxes.data); add(boxes.strip); for (const b of boxes.bars) add(b);
  for (const q of [...keep.credit, ...keep.chrome]) if (q.x1 - q.x0 > 2 && q.y1 - q.y0 > 2) rects.push({ l: q.x0, t: q.y0, r: q.x1, b: q.y1 });
  return { bounds: { l: vp.safe.left, t: vp.safe.top, r: vp.w - vp.safe.right, b: vp.h - vp.safe.bottom }, rects };
}
