// Where the widget cards stand (docs/approved/widget-cards.md). Pure numbers, so node judges every screen. None of these boxes is published to the figure's room
// (surface/room.ts publishPanel): pinning, removing and the gallery never pan or zoom the figure (owner, 1 Dec: "it stays there and doesn't change the view pan or zoom").
import type { DeviceClass, Rect, Viewport } from '../layout/device.ts';
import { M } from '../shell/metrics.ts';
import { layoutClass, sheetFoot, topBarH } from '../shell/room.ts';
import { panelBand } from '../surface/panel-place.ts';
import { slideCardW } from '../layout/slide-scale.ts';
import { layoutOf } from '../layout/rules2d.ts';

/** Pinning is a Mac's (and an iPad's on its side): a phone or an upright iPad browses one card at the foot (owner, 1 Dec: "no need to pin on iphone"). */
export const pinsHere = (device: DeviceClass): boolean => device === 'desktop';

/** The widest a widget card stands, px (card rec 2, 1 Dec, approved with his "compact all cards" of 2:54 PM): the picture inside is capped (a 260 px square, a 200 px plot), so past
 *  this the width is air, and the figure, which never moves for a card, keeps the rest (504 px of it at 1440 x 900 with one card pinned and the gallery open). Slide cards keep their width. */
export const WIDGET_MAX_W = 440;
/** A widget card's width on this screen: a slide card's (layout/slide-scale.ts: owner, 1 Dec, "the cards proportions isn't correct, should be wider"), at most WIDGET_MAX_W. */
export const widgetCardW = (vp: Pick<Viewport, 'w' | 'h'>): number => Math.min(WIDGET_MAX_W, slideCardW(vp));

/** The left column the pinned cards stand in, a widget card's width (widgetCardW), from under the top bar to the foot's band. */
export function columnRect(vp: Viewport, device: DeviceClass): Rect {
  const b = panelBand(vp, device);
  return { x: b.left, y: b.top, w: widgetCardW(vp), h: Math.max(0, b.bottom - b.top) };
}

/** The gallery's side padding: its cards stand 16 px in from its edges (widgets.css .wg-list). */
export const GALLERY_PAD = 16;

/** The gallery: the right column, as wide as a widget card and its padding, so each card in it is the card it pins as. */
export function galleryRect(vp: Viewport, device: DeviceClass): Rect {
  const b = panelBand(vp, device), w = widgetCardW(vp) + 2 * GALLERY_PAD;
  return { x: b.right - w, y: b.top, w, h: Math.max(0, b.bottom - b.top) };
}

/** A segmented control's height on a touch screen: a 44 px tab (tap-size.css) in the strip's 3 px inset each side (app-07-floating.css .instr-tabs). */
const SEG_H = 44 + 3 * 2;
/** What the phone's card sheet holds besides its card (widgets.css .wg-foot, Q2): its top (the grab bar's 18), the Cards / Readings switch's row (.wg-fh: 2 above, the switch, 8 under),
 *  the sheet's two 4 px gaps, the groups' row (.wg-groups: 6 and the strip's 2 above, the strip, its 10 under) and its foot (10). The switch's row was left out (it came with Readings,
 *  1 Dec), so the card's room was 60 px more than the sheet had and a tall card took the sheet up under the top bar; the strips were counted 44 px tall, without their inset. */
export const FOOT_UNDER = 18 + (2 + SEG_H + 8) + 4 + 4 + (6 + 2 + SEG_H + 10) + 10;
/** The phone's card sheet: over the dock (the sheets' foot), the screen's width less the sheets' side insets, centred. `bottom`: px from the screen's foot to its lower edge. */
export function footPlace(vp: Viewport, thumb: boolean): { x: number; w: number; bottom: number; maxH: number } {
  // (6 px in from the sides, as every phone sheet stands: shell.css .sh-sheet on a phone, M.phoneInset)
  const d = layoutClass(thumb), pad = M.phoneInset;
  // (a phone's sheet spans the screen less its insets; an upright iPad's is a slide card's width, so it stays a card and not a band)
  const full = vp.w - vp.safe.left - vp.safe.right - pad * 2;
  const w = layoutOf(vp.w, vp.h) === 'stack' ? full : Math.min(full, widgetCardW(vp));
  const bottom = vp.safe.bottom + sheetFoot(d);
  // (the card's most: the sheet less its grab bar and groups (FOOT_UNDER) to one gap under the top bar)
  const top = vp.safe.top + topBarH(vp, d) + M.sheetGap;
  return { x: Math.round((vp.w - w) / 2), w, bottom, maxH: Math.max(0, vp.h - top - bottom - FOOT_UNDER) };
}

/** The picture's boxes on every screen: a stacked data card's (`.pz.stack > .pz-data.has-tool > .pz-tool[data-kind]`), the boxes that size each picture to what it draws.
 *  Not the wide slide card's (`.pz.pz-card.pz-wide`, e0d6b5ec): those size a picture by the window and by the room the deck's planner leaves it, which a widget card never has
 *  (owner, 1 Dec 2:29 PM, Mac: the profile's box stood 384 px tall round a 251 px chart, `.pz:not(.stack) .pz-prof` 28 % of the window; the chart held to 540 px of a 608 px card,
 *  `.pz:not(.stack):not(.port) .pz-data.has-tool { width: clamp(320px, 27vw, 540px) }`). The card's width and frame are the slide card's (slide-scale.ts, on the card itself). */
export const PIC_CLASSES = 'pz stack';

/** The pinned column's gap between its rows, px, its foot under the last row and its padding above and below them (widgets.css `.wg-col`: gap 12, padding 8 and 8). The foot was 40 px,
 *  kept for the fade a scrolling column wore; the column never scrolls now (rec 43), and its last row is the Edit line, which has no shadow to keep room for (1 Dec 5:40 PM). */
export const COL_GAP = 12, COL_FOOT = 8, COL_PAD = 8 + COL_FOOT;
/** How many pinned cards stand in the column (Fable card review 2, rec 43, his pick 1, 1 Dec 2026): the first ones, in their order, that fit the column's height `max` with the column's
 *  other rows (`rows`: the pinned readings, the Edit line) and the gaps. The rest wait off the column, still pinned, and the Edit line says how many: nothing scrolls, nothing is cut.
 *  Pure, so node judges it. `cards`: each pinned card's height as it stands, in order. */
export function pinsThatFit(rows: readonly number[], cards: readonly number[], max: number, gap: number = COL_GAP, pad: number = COL_PAD): number {
  // (the rows and the cards that stand, with a gap between each two of them)
  const tall = (k: number): number => pad + rows.reduce((a, h) => a + h, 0) + cards.slice(0, k).reduce((a, h) => a + h, 0) + gap * Math.max(0, rows.length + k - 1);
  let n = 0;
  while (n < cards.length && tall(n + 1) <= max + 0.5) n++;
  return n;
}
/** The Edit line's words for the pinned cards waiting off the column. */
export const waitingWords = (n: number): string => (n <= 0 ? '' : `${n} more pinned card${n === 1 ? '' : 's'}, no room on this screen`);

/** Where the phone card's body starts inside the stage, px: its offset in the card, plus the card's own when the body is measured from the card (the card on screen stands at the stage's top). */
export const bodyTopIn = (cardTop: number, bodyTop: number, fromCard: boolean): number => (fromCard ? cardTop + bodyTop : bodyTop);
/** How much of a card's body the eye sees at the stage's first scroll position, px (widgets.css --wg-see): the stage's height less the head above the body. 0: not known yet, so the back
 *  keeps the body's whole room. A card taller than the stage scrolls; its back's rows and its empty words stand in the middle of this room, never under the fold (card review #2, #3, 1 Dec). */
export const seenBody = (stageH: number, bodyAt: number): number => (bodyAt > 0 && stageH > bodyAt ? Math.round(stageH - bodyAt) : 0);
