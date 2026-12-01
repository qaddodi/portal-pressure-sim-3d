// Where the widget cards stand (docs/approved/widget-cards.md). Pure numbers, so node judges every screen. None of these boxes is published to the figure's room
// (surface/room.ts publishPanel): pinning, removing and the gallery never pan or zoom the figure (owner, 1 Dec: "it stays there and doesn't change the view pan or zoom").
import type { DeviceClass, Rect, Viewport } from '../layout/device.ts';
import { M } from '../shell/metrics.ts';
import { layoutClass, sheetFoot, topBarH } from '../shell/room.ts';
import { panelBand, stdWidth } from '../surface/panel-place.ts';

/** Pinning is a Mac's (and an iPad's on its side): a phone or an upright iPad browses one card at the foot (owner, 1 Dec: "no need to pin on iphone"). */
export const pinsHere = (device: DeviceClass): boolean => device === 'desktop';

/** The left column the pinned cards stand in: the action card's column (340 px), from under the top bar to the foot's band. */
export function columnRect(vp: Viewport, device: DeviceClass): Rect {
  const b = panelBand(vp, device);
  return { x: b.left, y: b.top, w: M.sideCardW, h: Math.max(0, b.bottom - b.top) };
}

/** The gallery: the right column at the panels' standard width (420 px, narrower only where the screen is). */
export function galleryRect(vp: Viewport, device: DeviceClass): Rect {
  const b = panelBand(vp, device), w = stdWidth(vp.w);
  return { x: b.right - w, y: b.top, w, h: Math.max(0, b.bottom - b.top) };
}

/** What the phone's card sheet holds besides its card: its top (the grab bar's 18), the groups' raised control (44) with its gaps, and its foot (widgets.css .wg-foot, Q2). */
export const FOOT_UNDER = 18 + 4 + 6 + 44 + 10;
/** The most a phone's foot card is wide (an upright iPad keeps it a card, not a band). */
export const FOOT_MAX_W = 440;
/** The phone's card sheet: over the dock (the sheets' foot), the screen's width less the sheets' side insets, centred. `bottom`: px from the screen's foot to its lower edge. */
export function footPlace(vp: Viewport, thumb: boolean): { x: number; w: number; bottom: number; maxH: number } {
  // (6 px in from the sides, as every phone sheet stands: shell.css .sh-sheet on a phone, M.phoneInset)
  const d = layoutClass(thumb), pad = M.phoneInset;
  const w = Math.min(FOOT_MAX_W, vp.w - vp.safe.left - vp.safe.right - pad * 2);
  const bottom = vp.safe.bottom + sheetFoot(d);
  // (the card's most: the sheet less its grab bar and groups (FOOT_UNDER) to one gap under the top bar)
  const top = vp.safe.top + topBarH(vp, d) + M.sheetGap;
  return { x: Math.round((vp.w - w) / 2), w, bottom, maxH: Math.max(0, vp.h - top - bottom - FOOT_UNDER) };
}
