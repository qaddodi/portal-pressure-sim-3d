// One rule for an instrument picture's size, by the card that holds it (unified cards plan step 2, owner 1 Dec 2026). Before, each host had its own line: a slide's instrument card
// (talk/ToolCardBody.tsx Instrument), the Mac's pinned column and gallery (widgets/WidgetsUi.tsx MacWidgets) and the phone's card sheet (FootWidgets, Q2), and the widget panes' plot
// (widgets/instruments.tsx). The numbers are those lines' own, unchanged (tests/picture-size.test.ts keeps every host at today's size to the pixel). The Tests card keeps its own
// (tests/pane-need.ts, sideVars) until the owner is happy with the cards (1 Dec, 2:38 PM).
import { scopeSide } from '../layout/card-size.ts';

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
