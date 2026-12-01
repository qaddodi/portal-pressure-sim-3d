// The one card registry: one list of every instrument card (owner, 1 Dec 2026, unified cards plan step 1: /mnt/project-files/reviews/2026-12-01-cards-unify/PLAN.md). One row per card: its name, its
// group in the Cards gallery (null: not a gallery card), the kind a slide's data card gives the same picture (`.pz-tool[data-kind]`, ui/talk/ToolCardBody.tsx), and the Tests pane that
// shows the same instrument today (tests/panes.ts; null: none). The gallery's list below is read from it. The Tests card does not read it yet: it keeps its own
// tabs until the owner is happy with the cards (1 Dec, 2:38 PM: "don't fuck with Tests menu or its cards until i'm happy with the widgets").
// Pure: names only, so the boot, the store and node read it with no React; every picture stays lazy (widgets/catalogue.tsx).
import type { PaneId } from '../tests/panes.ts';

export const GROUPS = ['Pressure', 'Look inside', 'Decide', 'Course'] as const;
export type Group = (typeof GROUPS)[number];

/** A gallery card is a slide deck's instrument card fed the live patient (owner, 1 Dec 2:34 PM: "the cards in the widget/cards section are the same ones in slide decks"). */
export const REGISTRY = [
  { id: 'profile', group: 'Pressure', name: 'Pressure along the circuit', kind: 'profile', pane: 'profile' },
  { id: 'ladder', group: 'Pressure', name: 'HVPG and PPG ladder', kind: 'ladder', pane: null },
  { id: 'flows', group: 'Pressure', name: 'Where the blood goes', kind: 'flows', pane: null },
  { id: 'inflow', group: 'Pressure', name: "Where the liver's blood comes from", kind: 'flows', pane: null },
  { id: 'lobule', group: 'Pressure', name: 'Across the lobule', kind: 'lobule', pane: null },
  { id: 'hvpg', group: 'Pressure', name: 'HVPG tracing', kind: 'hvpg', pane: 'hvpg' },
  // (the plane with this patient as the point and a trail from the pinned moment: owner's rec 35, 1 Dec 2026)
  { id: 'flowplane', group: 'Pressure', name: 'Pressure and flow plane', kind: 'plane', pane: null },
  { id: 'stiffness', group: 'Look inside', name: 'Stiffness bar', kind: 'stiffness', pane: null },
  { id: 'spleen', group: 'Look inside', name: 'Spleen stiffness', kind: 'stiffness', pane: null },
  { id: 'abdomen', group: 'Look inside', name: 'Abdomen and ascites', kind: 'abdomen', pane: 'abdomen' },
  { id: 'plane', group: 'Look inside', name: 'Stiffness and platelets plane', kind: 'plane', pane: null },
  // (the SAAG plane with this patient's own tap as its point, the belly card's own numbers: rec 33)
  { id: 'saag', group: 'Look inside', name: 'SAAG and ascitic protein', kind: 'saag', pane: null },
  { id: 'lumen', group: 'Look inside', name: 'Vessel cross-section', kind: 'lumen', pane: null },
  // (the Tests card's TIPS view as a card: the stent view and the T3 row on its face, docs/approved/card-controls.md)
  { id: 'stent', group: 'Look inside', name: 'TIPS stent test', kind: 'stent', pane: null },
  { id: 'doppler', group: 'Look inside', name: 'Doppler ultrasound', kind: 'doppler', pane: 'doppler' },
  { id: 'fibroscan', group: 'Look inside', name: 'FibroScan', kind: 'fibroscan', pane: 'fibroscan' },
  { id: 'endoscopy', group: 'Look inside', name: 'Endoscopy', kind: 'scope', pane: 'endoscopy' },
  { id: 'path', group: 'Decide', name: 'Algorithm path', kind: 'path', pane: null },
  { id: 'stopcarv', group: 'Decide', name: 'Can carvedilol be stopped?', kind: 'path', pane: null },
  { id: 'holdcarv', group: 'Decide', name: 'Hold or restart carvedilol', kind: 'path', pane: null },
  // (the model's own ascites and portal vein clot light their Baveno VIII paths; owner 1 Dec 2026, Fable rec 37. The other paths stay on slides: they need a history the model lacks.)
  { id: 'ascites', group: 'Decide', name: 'Ascites path', kind: 'path', pane: null },
  { id: 'pvtocc', group: 'Decide', name: 'Portal vein clot path', kind: 'path', pane: null },
  { id: 'zones', group: 'Decide', name: 'Baveno VIII at a first visit', kind: 'criteria', pane: null },
  { id: 'scores', group: 'Decide', name: 'Child–Pugh and MELD', kind: 'scores', pane: null },
  { id: 'trials', group: 'Decide', name: 'Closest trial', kind: 'trial', pane: 'trials' },
  // (the Tests card's IR Watch row and its PPG by IR as a card, owner's pick B1, docs/approved/card-controls.md; a slide's procedure is the deck's step rail, not a data card)
  { id: 'watch', group: 'Decide', name: 'Watch a procedure', kind: 'watch', pane: null },
  // (the slide decks' treatment menu and curve card on the live patient: Fable cards review recs 31 and 36, owner 1 Dec 2026; widgets/decide.tsx)
  { id: 'treat', group: 'Decide', name: 'What each treatment would do', kind: 'menu', pane: null },
  { id: 'whatif', group: 'Decide', name: 'What if, one setting swept', kind: 'curve', pane: null },
  // (Course holds the cards of time, Fable rec 39, 1 Dec: the beat card moves here; rec 34: the long view of the record since the page began, with every change marked, is Tests' own
  // Over time pane, the only home of that view outside Tests)
  { id: 'overtime', group: 'Course', name: 'Pressures over time', kind: 'trace', pane: null },
  { id: 'trend', group: 'Course', name: 'Trend since you started', kind: 'trace', pane: 'scope' },
  // (the approved arrow table between the moment Compare pinned and now: rec 32)
  { id: 'thennow', group: 'Course', name: 'Then and now', kind: 'thennow', pane: null },
  { id: 'vitals', group: 'Course', name: 'Bedside monitor', kind: 'vitals', pane: null },
  { id: 'fluid', group: 'Course', name: 'Lymph and ascites', kind: 'fluid', pane: null },
  // (a Tests pane with no slide card: not in the gallery, owner 1 Dec 2:34 PM, "the readouts is a test card NOT a widget instrument card")
  { id: 'readouts', group: null, name: 'Readouts', kind: null, pane: 'readouts' },
] as const satisfies readonly { id: string; group: Group | null; name: string; kind: string | null; pane: PaneId | null }[];

type Row = (typeof REGISTRY)[number];
export type EntryId = Row['id'];
/** The cards the gallery offers (a row with a group), in the registry's order. */
export type CardId = Extract<Row, { group: Group }>['id'];
export const entryOf = (id: EntryId): Row => REGISTRY.find((r) => r.id === id)!;
/** The registry's row for a Tests pane (each pane has exactly one: tests/cards-registry.test.ts). */
export const entryOfPane = (pane: PaneId): Row | undefined => REGISTRY.find((r) => r.pane === pane);

// ── The gallery: every card it offers, in its order, by group (docs/approved/widget-cards.md). Each card's picture is catalogue.tsx's (the chart family's own Card, fed the patient on
// screen). A card is here only when it is a slide deck's instrument card that reads the live patient as it stands: the cards that compare several patients or play a slide's own course
// stay on their slides, and so does a teaching picture that is not this patient (The two walls: owner, 1 Dec, "two walls should not be a card here, not necessary"). ──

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
export const HAS_BACK: readonly CardId[] = ['doppler', 'fibroscan', 'endoscopy', 'abdomen', 'lumen', 'stent', 'scores', 'whatif'];
export const hasBack = (id: CardId): boolean => HAS_BACK.includes(id);
