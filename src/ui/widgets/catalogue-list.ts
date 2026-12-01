// Every card the gallery offers, in its order, by group (docs/approved/widget-cards.md), read from the one card registry (cards/registry.ts). Pure: names and groups only, so the
// store and node read it with no React; each card's picture is catalogue.tsx's (the chart family's own Card, fed the patient on screen). A card is here only when it is a slide deck's
// instrument card that reads the live patient as it stands: the cards that compare several patients or play a slide's own course stay on their slides, and so does a teaching
// picture that is not this patient (The two walls: owner, 1 Dec, "two walls should not be a card here, not necessary").
import { GROUPS, REGISTRY, type CardId, type Group } from '../cards/registry.ts';

export { GROUPS, type CardId, type Group };

export const CARDS = REGISTRY.filter((r): r is Extract<(typeof REGISTRY)[number], { group: Group }> => r.group !== null);
export const CARD_IDS: readonly CardId[] = CARDS.map((c) => c.id);
export const cardOf = (id: CardId) => CARDS.find((c) => c.id === id)!;
export const groupOf = (id: CardId): Group => cardOf(id).group;
export const nameOf = (id: CardId): string => cardOf(id).name;
export const cardsOf = (g: Group): CardId[] => CARDS.filter((c) => c.group === g).map((c) => c.id);

/** The kind a slide's data card gives the same picture (ui/talk/ToolCard.tsx `.pz-tool[data-kind]`): the lifted card rules size and fit each picture by it, so a widget card's picture
 *  stands in the box a slide's data card gives it, never bare (owner, 1 Dec: the cards were "not at the right height or placement or proportions"). */
export const SLIDE_KIND = Object.fromEntries(CARDS.map((c) => [c.id, c.kind])) as Record<CardId, string>;

/** The cards with a back (docs/approved/card-edit.md): a choice of their own to keep, so a flip button in the head turns them over to it. */
export const HAS_BACK: readonly CardId[] = ['doppler'];
export const hasBack = (id: CardId): boolean => HAS_BACK.includes(id);
