// One size table for every instrument picture (Plan 45, Mohammad 23 Nov: "standardize how tall the cards should roughly be on all platforms and unify everything").
// The height of an instrument's picture (the profile, the plane, the curve, the Doppler box, FibroScan, HVPG, the beats, the vitals…) comes from the SCREEN's height, never from the card's width
// (a stacked card's `60cqi` made an upright iPad's Doppler a third of the screen) and never from the words above it (the chart used to grow into whatever room the words left, so a longer line
// of words shrank it). It is decided once per viewport; a card's room can only hold it DOWN (heldToRoom, never under 11 em).
import { layoutOf, isSideways, cardWidth } from './card-rules.ts';

export const CHART_MIN = 150, CHART_MAX = 300;
/** Share of the screen's height: a stacked screen (phone, upright iPad) has two cards in one column, a floating one has the pair beside the figure. */
export const CHART_K = { stacked: 0.22, floating: 0.27 } as const;

/** The height of an instrument's picture on this screen, px. */
export function chartH(w: number, h: number): number {
  const lay = layoutOf(w, h), k = lay === 'stack' || lay === 'tab' ? CHART_K.stacked : CHART_K.floating;
  return Math.min(CHART_MAX, Math.max(CHART_MIN, Math.round(k * h)));
}
/** The same, for a phone on its side (its pictures keep the sideways rules of the original: model.ts layoutHeight): false there, so no caller uses the table for it. */
export const usesTable = (w: number, h: number): boolean => !isSideways(w, h);

// The scope's picture on a slide's card (owner, 28 Nov: one size all the time, and a card never grows once it has landed): a share of the screen's height, held inside its width.
// It is a function of the screen alone, so it is known at the first render and the same for every scope slide. A size read off the card after it landed grew the card under its height
// lock and cut the disc off (28 Nov).
export const SCOPE_SHARE = 0.3, SCOPE_SIDE_MARGIN = 48;
export const scopeSide = (screenW: number, screenH: number): number => Math.max(110, Math.min(Math.round(screenH * SCOPE_SHARE), Math.round(screenW - SCOPE_SIDE_MARGIN)));

// ── An instrument picture's size on a slide's card (unified cards plan step 2, owner 1 Dec 2026). The Tests card keeps its own (tests/pane-need.ts, sideVars). ──

/** The picture's height a slide's instrument card asks for, before its room holds it down (useRoomFit): the one table above, chartH, from the screen's height, the same as every data card's
 *  chart on the slide (Mohammad, 4 Dec 2026, his pick "One size rule from height", bug hunt S4: it was a third of the screen's WIDTH, 150 to 220 px, so every iPhone got 150 whatever its
 *  height, and a slide's instrument and chart stood at two sizes). The scope keeps its own approved size (scopeSide, 28 Nov and 3 Dec). */
export function slidePlot(vw: number, vh: number, scope = false): number {
  return scope ? scopeFit(vw, vh).side : chartH(vw, vh);
}

/** The scope card's words stand beside the disc, not over it (owner, 1 Dec 3:11 PM on the Endoscopy card: "lots of wasted space"; he took "Words beside the picture"): when a slide card's
 *  width on this screen, less its padding (18 px a side) and the disc, leaves a word column of 76 px and a 12 px gap on each side of it. A function of the screen alone, as the disc is
 *  (scopeSide), so the card is one size from its first render: true on a 1440 Mac (489 px card, 270 px disc), a 1920 screen and an upright iPad; false on a phone, which keeps the
 *  grade and the red wale marks on one line above the disc. The slide's card reads it (tests/endo/EndoPane.tsx ScopeView). */
export const SCOPE_WORD_W = 76, SCOPE_WORD_GAP = 12, SCOPE_CARD_PAD = 18;
export function scopeBeside(vw: number, vh: number): boolean { return scopeFit(vw, vh).beside; }

/** The scope's disc and whether its words stand beside it, on a slide's card on this screen.
 *  - The screen's disc (scopeSide) with room for both word columns beside it: words beside (a slide card on a 1440 Mac and up, an upright iPad).
 *  - Otherwise the head line keeps the words and the disc is the screen's, never wider than the card's inside (a phone, a 1280 Mac, an iPad on its side). */
export function scopeFit(vw: number, vh: number): { side: number; beside: boolean } {
  const w = Math.round(cardWidth(vw, vh, layoutOf(vw, vh)));
  const s = scopeSide(vw, vh), inner = w - 2 * SCOPE_CARD_PAD, words = 2 * (SCOPE_WORD_W + SCOPE_WORD_GAP);
  if (inner - s >= words) return { side: s, beside: true };
  return { side: Math.min(s, inner), beside: false };
}
