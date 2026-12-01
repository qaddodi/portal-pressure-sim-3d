// Every card the gallery offers, in its order, by group (docs/approved/widget-cards.md). Pure: names and groups only, so the store and node read it with no React; each card's
// picture is catalogue.tsx's (the chart family's own Card, fed the patient on screen). A card is here only when it reads the live patient as it stands: the cards that compare
// several patients or play a slide's own course stay on their slides, and so does a teaching picture that is not this patient (The two walls: owner, 1 Dec, "two walls should not be a
// card here, not necessary").

export const GROUPS = ['Pressure', 'Look inside', 'Decide', 'Course'] as const;
export type Group = (typeof GROUPS)[number];

export const CARDS = [
  { id: 'profile', group: 'Pressure', name: 'Pressure along the circuit' },
  { id: 'ladder', group: 'Pressure', name: 'HVPG and PPG ladder' },
  { id: 'flows', group: 'Pressure', name: 'Where the blood goes' },
  { id: 'inflow', group: 'Pressure', name: "Where the liver's blood comes from" },
  { id: 'lobule', group: 'Pressure', name: 'Across the lobule' },
  { id: 'overtime', group: 'Pressure', name: 'Pressures over time' },
  { id: 'hvpg', group: 'Pressure', name: 'HVPG tracing' },
  { id: 'stiffness', group: 'Look inside', name: 'Stiffness bar' },
  { id: 'spleen', group: 'Look inside', name: 'Spleen stiffness' },
  { id: 'abdomen', group: 'Look inside', name: 'Abdomen and ascites' },
  { id: 'lumen', group: 'Look inside', name: 'Portal vein cross-section' },
  { id: 'doppler', group: 'Look inside', name: 'Doppler ultrasound' },
  { id: 'fibroscan', group: 'Look inside', name: 'FibroScan' },
  { id: 'endoscopy', group: 'Look inside', name: 'Endoscopy' },
  { id: 'path', group: 'Decide', name: 'Algorithm path' },
  { id: 'stopcarv', group: 'Decide', name: 'Can carvedilol be stopped?' },
  { id: 'holdcarv', group: 'Decide', name: 'Hold or restart carvedilol' },
  { id: 'zones', group: 'Decide', name: 'Baveno VIII at a first visit' },
  { id: 'trials', group: 'Decide', name: 'Trials' },
  { id: 'vitals', group: 'Course', name: 'Bedside monitor' },
  { id: 'fluid', group: 'Course', name: 'Starling forces' },
] as const satisfies readonly { id: string; group: Group; name: string }[];

export type CardId = (typeof CARDS)[number]['id'];
export const CARD_IDS: readonly CardId[] = CARDS.map((c) => c.id);
export const cardOf = (id: CardId) => CARDS.find((c) => c.id === id)!;
export const groupOf = (id: CardId): Group => cardOf(id).group;
export const nameOf = (id: CardId): string => cardOf(id).name;
export const cardsOf = (g: Group): CardId[] => CARDS.filter((c) => c.group === g).map((c) => c.id);

/** The kind a slide's data card gives the same picture (ui/talk/ToolCard.tsx `.pz-tool[data-kind]`): the lifted card rules size and fit each picture by it, so a widget card's picture
 *  stands in the box a slide's data card gives it, never bare (owner, 1 Dec: the cards were "not at the right height or placement or proportions"). */
export const SLIDE_KIND: Record<CardId, string> = {
  profile: 'profile', ladder: 'ladder', flows: 'flows', inflow: 'flows', lobule: 'lobule', overtime: 'trace', hvpg: 'hvpg',
  stiffness: 'stiffness', spleen: 'stiffness', abdomen: 'abdomen', lumen: 'lumen', doppler: 'doppler', fibroscan: 'fibroscan', endoscopy: 'scope',
  path: 'path', stopcarv: 'path', holdcarv: 'path', zones: 'criteria', trials: 'trial', vitals: 'vitals', fluid: 'fluid',
};

/** The cards with a back (docs/approved/card-edit.md): a choice of their own to keep, so a flip button in the head turns them over to it. */
export const HAS_BACK: readonly CardId[] = ['doppler'];
export const hasBack = (id: CardId): boolean => HAS_BACK.includes(id);
