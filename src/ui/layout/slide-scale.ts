// The slide cards' scale on this screen, in one place: the card layer's root classes and type variables (DeckUi.tsx, the 2D app's `pz` root) and every card's one width (plan.ts widthOf).
// A widget card is a slide's data card standing alone, so it takes the same three (owner, 1 Dec: "the cards proportions isn't correct, should be wider": the widget's picture was a phone's
// stacked card, 340 px and phone type, on every screen).
import { createContext, type CSSProperties } from 'react';
import { chartH } from './card-size.ts';
import { typeFor, type Viewport } from './device.ts';
import { layoutOf, cardPad, radius, cardWidth, sideOfCardW } from './rules2d.ts';

/** The card layer's root classes: `pz` its card layer, `stack` a phone or an upright iPad, `tab` the iPad, `short` a wide screen under 860 px, `pz-card pz-wide` every screen with floating cards. */
export function slideClasses(w: number, h: number): string {
  const layout = layoutOf(w, h), stacked = layout === 'stack' || layout === 'tab';
  return ['pz', stacked && 'stack', layout === 'tab' && 'tab', layout === 'short' && 'short', !stacked && 'pz-card pz-wide'].filter(Boolean).join(' ');
}

/** The type and box variables the slide cards read (the 2D app's --fs-*, --pz-chart-px, card padding --pad-x/y and radius --r). */
export const slideVars = (w: number, h: number): CSSProperties => cardVars(w, h);

/** The same variables for a card `cardW` px wide on this screen (Fable card review 2, rec 42: one answer to "how wide is this card"). A widget card held under its slide's width (440 px,
 *  widgets/place.ts widgetCardW) takes the type of a slide card that narrow (device.ts typeFor), so a 440 px card carries the same type on a 1440 Mac and a 2560 monitor; a slide card (no
 *  `cardW`, or its own width) is unchanged. Padding, corner and the chart's height stay the screen's. */
export function cardVars(w: number, h: number, cardW?: number): CSSProperties {
  const t = typeFor(w, h, cardW), pad = cardPad(w, h), layout = layoutOf(w, h);
  return {
    '--fs-deck': `${t.deckTitle}px`, '--lh-deck': t.deckTitleLead, '--fs-title': `${t.slideTitle}px`, '--fs-title-trim': `${t.slideTitleTrim}px`, '--lh-title': t.slideTitleLead,
    '--fs-body': `${t.body}px`, '--lh-body': t.bodyLead, '--fs-data': `${t.data}px`, '--fs-kicker': `${t.kicker}px`, '--fs-big': `${t.bigNumber}px`,
    '--pz-tk-trim': t.slideTitle ? t.slideTitleTrim / t.slideTitle : 1, '--pz-chart-px': `${chartH(w, h)}px`,
    '--pad-x': `${pad.x}px`, '--pad-y': `${pad.y}px`, '--r': `${Math.round(radius(w, h, layout))}px`,
  } as CSSProperties;
}

/** Every slide card's one width on this screen (px). */
export const slideCardW = (vp: Pick<Viewport, 'w' | 'h'>): number => Math.round(cardWidth(vp.w, vp.h, layoutOf(vp.w, vp.h)));

/** The width of the card a picture stands in, when it is not a slide card's (a widget card: WidgetsUi.tsx WidgetCard provides it). A picture that sizes itself by its card (the scope's disc and
 *  whether its words stand beside it: layout/card-size.ts scopeFit) reads it; null on a slide, whose card is slideCardW. */
export const CardWidth = createContext<number | null>(null);

/** The stacked role tokens (tokens.css --t-lab to --t-title: each grows with the screen's short side from 390 to 900 px) at a stacked card `cardW` wide, as px. The picture boxes inside a
 *  widget card are a stacked data card's (`.pz.stack`, whose --s-* roles read --t-*), so the screen's short side made a Readings tile's number 44 px on every Mac and 41 px at 1280 x 800, in a
 *  139 px tile (the approved mock, 6-readings-grid.png, drew it about 32 px in a 155 px tile). Read at the short side whose stacked card is this wide (rules2d.ts sideOfCardW: cardW + 16),
 *  never above the screen's own: 30 px in a 440 px card on every Mac, unchanged on a phone (Fable card review 2, rec 42, the Readings tiles). */
export function cardTokens(w: number, h: number, cardW: number): CSSProperties {
  const m = Math.min(w, h, sideOfCardW(cardW, 'stack')), d = m - 390;
  const t = (lo: number, base: number, k: number, hi: number) => `${Math.round(Math.min(hi, Math.max(lo, base + d * k)) * 100) / 100}px`;
  return {
    '--t-lab': t(12, 12, 0.00392, 14), '--t-body': t(14, 14, 0.00392, 16), '--t-val': t(16, 16, 0.01176, 22), '--t-read': t(20, 16, 0.01176, 22),
    '--t-big': t(20, 20, 0.02353, 32), '--t-title': t(28, 28, 0.03137, 44),
  } as CSSProperties;
}
