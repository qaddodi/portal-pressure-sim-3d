// Every card the gallery offers, in its order, by group (docs/approved/widget-cards.md). Pure: names and groups only, so the store and node read it with no React; each card's
// picture is catalogue.tsx's (the chart family's own Card, fed the patient on screen). A card is here only when it reads the live patient as it stands: the cards that compare
// several patients or play a slide's own course stay on their slides.

export const GROUPS = ['Pressure', 'Look inside', 'Decide', 'Course'] as const;
export type Group = (typeof GROUPS)[number];

export const CARDS = [
  { id: 'profile', group: 'Pressure', name: 'Pressure along the circuit' },
  { id: 'ladder', group: 'Pressure', name: 'HVPG and PPG ladder' },
  { id: 'flows', group: 'Pressure', name: 'Where the blood goes' },
  { id: 'lobule', group: 'Pressure', name: 'Across the lobule' },
  { id: 'overtime', group: 'Pressure', name: 'Pressures over time' },
  { id: 'hvpg', group: 'Pressure', name: 'HVPG tracing' },
  { id: 'readouts', group: 'Pressure', name: 'Readouts' },
  { id: 'stiffness', group: 'Look inside', name: 'Stiffness bar' },
  { id: 'abdomen', group: 'Look inside', name: 'Abdomen and ascites' },
  { id: 'lumen', group: 'Look inside', name: 'Portal vein cross-section' },
  { id: 'walls', group: 'Look inside', name: 'The two walls' },
  { id: 'doppler', group: 'Look inside', name: 'Doppler ultrasound' },
  { id: 'fibroscan', group: 'Look inside', name: 'FibroScan' },
  { id: 'endoscopy', group: 'Look inside', name: 'Endoscopy' },
  { id: 'path', group: 'Decide', name: 'Algorithm path' },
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
