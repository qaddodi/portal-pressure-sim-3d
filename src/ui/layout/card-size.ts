// One size table for every instrument picture (Plan 45, Mohammad 23 Nov: "standardize how tall the cards should roughly be on all platforms and unify everything").
// The height of an instrument's picture (the profile, the plane, the curve, the Doppler box, FibroScan, HVPG, the beats, the vitals…) comes from the SCREEN's height, never from the card's width
// (a stacked card's `60cqi` made an upright iPad's Doppler a third of the screen) and never from the words above it (the chart used to grow into whatever room the words left, so a longer line
// of words shrank it). It is decided once per viewport; a card's room can only hold it DOWN (heldToRoom, never under 11 em).
import { layoutOf, isSideways, cardWidth } from './rules2d.ts';

export const CHART_MIN = 150, CHART_MAX = 300;
/** Share of the screen's height: a stacked screen (phone, upright iPad) has two cards in one column, a floating one has the pair beside the figure. */
export const CHART_K = { stacked: 0.22, floating: 0.27 } as const;

/** The height of an instrument's picture on this screen, px. */
export function chartH(w: number, h: number): number {
  const lay = layoutOf(w, h), k = lay === 'stack' || lay === 'tab' ? CHART_K.stacked : CHART_K.floating;
  return Math.min(CHART_MAX, Math.max(CHART_MIN, Math.round(k * h)));
}
/** The same, for a phone on its side (its pictures keep the sideways rules of 2D: model.ts layoutHeight): false there, so no caller uses the table for it. */
export const usesTable = (w: number, h: number): boolean => !isSideways(w, h);

// The scope's picture on a slide's card (owner, 28 Nov: one size all the time, and a card never grows once it has landed): a share of the screen's height, held inside its width.
// It is a function of the screen alone, so it is known at the first render and the same for every scope slide. A size read off the card after it landed grew the card under its height
// lock and cut the disc off (28 Nov).
export const SCOPE_SHARE = 0.3, SCOPE_SIDE_MARGIN = 48;
export const scopeSide = (screenW: number, screenH: number): number => Math.max(110, Math.min(Math.round(screenH * SCOPE_SHARE), Math.round(screenW - SCOPE_SIDE_MARGIN)));

// ── One rule for an instrument picture's size, by the card that holds it (unified cards plan step 2, owner 1 Dec 2026). Before, each host had its own line: a slide's instrument card
// (talk/ToolCardBody.tsx Instrument), the Mac's pinned column and gallery (widgets/WidgetsUi.tsx MacWidgets), the phone's card sheet (FootWidgets, Q2) and the widget panes' plot
// (widgets/instruments.tsx). The numbers are those lines' own, unchanged (tests/picture-size.test.ts keeps every host at today's size to the pixel). The Tests card keeps its own
// (tests/pane-need.ts, sideVars) until the owner is happy with the cards (1 Dec, 2:38 PM). ──

export type PictureHost = 'slide' | 'pinned' | 'gallery' | 'sheet';

/** The picture's height a slide's instrument card asks for, before its room holds it down (useRoomFit): a third of the screen's width, 150 to 220 px. The scope is one size on a screen. */
export function slidePlot(vw: number, vh: number, scope = false): number {
  return scope ? scopeSide(vw, vh) : Math.round(Math.min(220, Math.max(150, vw * 0.32)));
}

/** A widget card's square (the abdomen's side, and what its instrument plot is taken from): the card's width less 32 px, at most 260. `cardW`: the pinned column's width on a Mac
 *  (the gallery's cards share it), the sheet's on a phone. */
export const widgetSquare = (cardW: number): number => Math.min(260, cardW - 32);

/** A widget card's instrument plot (a Tests pane drawn in a widget card): its square held to 150 to 200 px. */
export const widgetPlot = (square: number): number => Math.round(Math.min(200, Math.max(150, square)));

/** The one entry: the picture's square and plot in a card on this host. */
export function pictureSize(host: PictureHost, vp: { w: number; h: number }, cardW: number, scope = false): { square: number; plot: number } {
  if (host === 'slide') { const p = slidePlot(vp.w, vp.h, scope); return { square: p, plot: p }; }
  const square = widgetSquare(cardW);
  return { square, plot: widgetPlot(square) };
}

/** The least height of any card, px: a reading tile's (owner, 1 Dec 3:21 PM: "height should be at least as much as the readout tile height (that should be our standard minimum
 *  height"). The tile is the readings grid's (mocks/2026-12-01-cards-unify 6-readings-grid: 155 x 140 on a 1440 Mac, a third of a card). Every widget card (pinned, gallery, phone sheet)
 *  and every slide data card stands at least this tall: widgets.css `.wg-card` and the slide's `.pz-data` read it as --card-min-h (WidgetsUi.tsx, CardFrame). */
export const CARD_MIN_H = 140;

/** The scope card's words stand beside the disc, not over it (owner, 1 Dec 3:11 PM on the Endoscopy card: "lots of wasted space"; he took "Words beside the picture"): when a slide card's
 *  width on this screen, less its padding (18 px a side) and the disc, leaves a word column of 76 px and a 12 px gap on each side of it. A function of the screen alone, as the disc is
 *  (scopeSide), so the card is one size from its first render: true on a 1440 Mac (489 px card, 270 px disc), a 1920 screen and an upright iPad; false on a phone, which keeps the
 *  grade and the red signs on one line above the disc. The slide's card and the Endoscopy widget read the same answer (tests/endo/EndoPane.tsx ScopeView). */
export const SCOPE_WORD_W = 76, SCOPE_WORD_GAP = 12, SCOPE_CARD_PAD = 18;
export function scopeBeside(vw: number, vh: number): boolean {
  const inner = Math.round(cardWidth(vw, vh, layoutOf(vw, vh))) - 2 * SCOPE_CARD_PAD;
  return inner - scopeSide(vw, vh) >= 2 * (SCOPE_WORD_W + SCOPE_WORD_GAP);
}
