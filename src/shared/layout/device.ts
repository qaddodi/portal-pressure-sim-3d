// What kind of screen this is, and the type it sets. Text never shrinks to fit: these sizes are the floor and the whole scale.

import { layoutOf, layoutClassOf, isSideways, cardScale, WIDE, type LayoutClass } from './card-rules.ts';

export type DeviceClass = 'desktop' | 'tablet-portrait' | 'phone-portrait' | 'phone-landscape';

export interface Insets { top: number; right: number; bottom: number; left: number }
export interface Rect { x: number; y: number; w: number; h: number }
/** `wordsTop`: the reader's Settings choice to stand a talk's teaching card above its instrument card (plan.ts wordsOnTop says where it applies). */
export interface Viewport { w: number; h: number; safe: Insets; wordsTop?: boolean }

/** The classes (card-rules.ts, from its media queries): an iPhone held sideways is `phone-landscape` (one card column), an iPhone upright `phone-portrait`,
 *  an iPad upright `tablet-portrait` (the phone stack at 70 % width), Mac and iPad on its side `desktop`. */
export const deviceOfLayout = (l: LayoutClass): DeviceClass => (l === 'phone-side' ? 'phone-landscape' : l === 'phone' ? 'phone-portrait' : l === 'tablet-tall' ? 'tablet-portrait' : 'desktop');
export const deviceClass = (w: number, h: number): DeviceClass => deviceOfLayout(layoutClassOf(w, h));

export const isPhone = (c: DeviceClass) => c === 'phone-portrait' || c === 'phone-landscape';

/** The type of every card, in px: the roles (card-rules.ts cardScale) for this screen. One table: the CSS reads it as custom properties, the tests judge it. */
export interface TypeScale {
  // lint-ok long-line: as it stood, one word changed
  deckTitle: number; slideTitle: number; /** the title one step down (WIDE.tight), never under its floor over the body: only where the words cannot get the height any other way */ slideTitleTrim: number; body: number; data: number; kicker: number; bigNumber: number;
  /** line-height multipliers */
  deckTitleLead: number; slideTitleLead: number; bodyLead: number;
}

/** The slide words' steps off the card roles (docs/approved/type.md, pick B "Bigger title"); app-04 --slide-head and --slide-words read the same numbers. */
export const SLIDE_TYPE = { stackedTitle: 1.11, stackedBody: 0.973, floatingBody: 0.96 } as const;

/** What the stylesheet gives the teaching card on this screen: the stacked layouts set the line in its label role and the heading in its value role
 *  (styles/app-05-presenter-cards.css .pz.stack); every floating card sets the line in body and the heading in title. */
export function typeFor(w: number, h: number): TypeScale {
  if (isSideways(w, h)) {
    // a phone held sideways: the one card column is 38 % of the screen wide, 290 to 360 px (card-rules.ts sideColW; docs/approved/landscape-phone.md): a 22
    // px title, 13.5 px words, 12 px small words, 26 px numbers
    const body = 13.5, slideTitle = 22;
    return { deckTitle: 22, slideTitle, slideTitleTrim: Math.min(slideTitle, Math.max(slideTitle * WIDE.tight, 1.4 * body)), body, kicker: 12, data: 12, bigNumber: 26, deckTitleLead: 1.06, slideTitleLead: 1.17, bodyLead: 1.42 };
  }
  const layout = layoutOf(w, h);
  const stacked = layout === 'stack' || layout === 'tab';
  const text = cardScale({ vw: w, vh: h, layout, part: 'text', card: true });
  const data = cardScale({ vw: w, vh: h, layout, part: 'data' });
  const up = SLIDE_TYPE;
  const body = stacked ? text.lab * up.stackedBody : Math.max(FLOORS.body.floating, text.body * up.floatingBody);
  const slideTitle = stacked ? text.val * up.stackedTitle : text.title;
  return {
    deckTitle: stacked ? text.big : text.title, slideTitle, slideTitleTrim: Math.min(slideTitle, Math.max(slideTitle * WIDE.tight, (stacked ? 1.33 : 1.4) * body)), body, kicker: stacked ? text.lab : text.cap, data: Math.max(12, data.lab), bigNumber: data.big,
    deckTitleLead: 1.06, slideTitleLead: 1.06, bodyLead: 1.4,
  };
}

/** The floors the owner set (19 Nov): body 17 on a floating card, 16 stacked, 13 on a phone's side column (approved 23 Nov, the mock's 13.5).
 *  A slide title at least 1.458× the body (1.36× stacked, 1.4× sideways; pick B keeps the second size's px); data text and tags at least 12 px.
 *  The title floor is also a long title's one second size (owner, 3 Dec 2026: "One second size, reword the rest"; titleSecondPx). */
export const FLOORS = { body: { floating: 17, stacked: 16, sideways: 13 }, titleRatio: { floating: 1.458, stacked: 1.36, sideways: 1.4 }, data: 12 } as const;

/** The title floor's multiple of the body text on this screen (FLOORS.titleRatio). */
export const titleRatioFor = (w: number, h: number): number => {
  if (isSideways(w, h)) return FLOORS.titleRatio.sideways;
  const l = layoutOf(w, h);
  return l === 'stack' || l === 'tab' ? FLOORS.titleRatio.stacked : FLOORS.titleRatio.floating;
};
/** A long title's one second size in px, for a body of `bodyPx`: the floor, never a step above or below it (the card caps it at the title's own size). */
export const titleSecondPx = (bodyPx: number, ratio: number): number => bodyPx * ratio;

export function checkTypeScale(w: number, h: number, t: TypeScale = typeFor(w, h)): string[] {
  const bad: string[] = [];
  const l = layoutOf(w, h), stacked = l === 'stack' || l === 'tab', side = isSideways(w, h), at = `${w}×${h}`;
  const body = side ? FLOORS.body.sideways : stacked ? FLOORS.body.stacked : FLOORS.body.floating;
  if (t.body < body - 1e-9) bad.push(`${at}: body ${t.body} px is under ${body}`);
  const ratio = side ? FLOORS.titleRatio.sideways : stacked ? FLOORS.titleRatio.stacked : FLOORS.titleRatio.floating;
  if (t.slideTitle / t.body < ratio - 1e-6) bad.push(`${at}: slide title ${t.slideTitle} px is ${(t.slideTitle / t.body).toFixed(2)}× the body, under ${ratio}×`);
  if (t.data < FLOORS.data) bad.push(`${at}: data text ${t.data} px is under ${FLOORS.data}`);
  if (t.kicker < FLOORS.data) bad.push(`${at}: kicker ${t.kicker} px is under ${FLOORS.data}`);
  if (t.deckTitle < t.slideTitle) bad.push(`${at}: the deck title is smaller than a slide title`);
  return bad;
}
