// The slide cards' scale on this screen, in one place: the card layer's root classes and type variables (DeckUi.tsx, the 2D app's `pz` root) and every card's one width (plan.ts widthOf).
// A widget card is a slide's data card standing alone, so it takes the same three (owner, 1 Dec: "the cards proportions isn't correct, should be wider": the widget's picture was a phone's
// stacked card, 340 px and phone type, on every screen).
import type { CSSProperties } from 'react';
import { chartH } from './card-size.ts';
import { typeFor, type Viewport } from './device.ts';
import { layoutOf, cardPad, radius, cardWidth } from './rules2d.ts';

/** The card layer's root classes: `pz` its card layer, `stack` a phone or an upright iPad, `tab` the iPad, `short` a wide screen under 860 px, `pz-card pz-wide` every screen with floating cards. */
export function slideClasses(w: number, h: number): string {
  const layout = layoutOf(w, h), stacked = layout === 'stack' || layout === 'tab';
  return ['pz', stacked && 'stack', layout === 'tab' && 'tab', layout === 'short' && 'short', !stacked && 'pz-card pz-wide'].filter(Boolean).join(' ');
}

/** The type and box variables the slide cards read (the 2D app's --fs-*, --pz-chart-px, card padding --pad-x/y and radius --r). */
export function slideVars(w: number, h: number): CSSProperties {
  const t = typeFor(w, h), pad = cardPad(w, h), layout = layoutOf(w, h);
  return {
    '--fs-deck': `${t.deckTitle}px`, '--lh-deck': t.deckTitleLead, '--fs-title': `${t.slideTitle}px`, '--fs-title-trim': `${t.slideTitleTrim}px`, '--lh-title': t.slideTitleLead,
    '--fs-body': `${t.body}px`, '--lh-body': t.bodyLead, '--fs-data': `${t.data}px`, '--fs-kicker': `${t.kicker}px`, '--fs-big': `${t.bigNumber}px`,
    '--pz-tk-trim': t.slideTitle ? t.slideTitleTrim / t.slideTitle : 1, '--pz-chart-px': `${chartH(w, h)}px`,
    '--pad-x': `${pad.x}px`, '--pad-y': `${pad.y}px`, '--r': `${Math.round(radius(w, h, layout))}px`,
  } as CSSProperties;
}

/** Every slide card's one width on this screen (px). */
export const slideCardW = (vp: Pick<Viewport, 'w' | 'h'>): number => Math.round(cardWidth(vp.w, vp.h, layoutOf(vp.w, vp.h)));
