// The one card registry: one list of every instrument card (owner, 1 Dec 2026, unified cards plan step 1: /mnt/project-files/reviews/2026-12-01-cards-unify/PLAN.md). One row per card: its name, its
// group in the Cards gallery (null: not a gallery card), the kind a slide's data card gives the same picture (`.pz-tool[data-kind]`, ui/talk/ToolCardBody.tsx), and the Tests pane that
// shows the same instrument today (tests/panes.ts; null: none). The gallery's list below is read from it. The Tests card does not read it yet: it keeps its own
// tabs until the owner is happy with the cards (1 Dec, 2:38 PM: "don't fuck with Tests menu or its cards until i'm happy with the widgets").
// Pure: names only, so the boot, the store and node read it with no React; every picture stays lazy (widgets/catalogue.tsx).
import type { PaneId } from '../tests/panes.ts';

export const GROUPS = ['Pressure', 'Look inside', 'Decide', 'Course'] as const;
export type Group = (typeof GROUPS)[number];

/** Where a gallery card is, or is not, its slide card (Fable rec 70; tests/card-twins.test.ts). `shares`: the modules (under src/ui/) whose component both this card and its slide's
 *  data card render, so a fix there is a fix in both. `differs`: in words, how the two still part (or that there is no slide card);
 *  a row with no `shares` must say it. A new card fails the test until its row says. */
export type Twin = { readonly shares: readonly string[]; readonly differs?: string };

/** A gallery card is a slide deck's instrument card fed the live patient (owner, 1 Dec 2:34 PM: "the cards in the widget/cards section are the same ones in slide decks"). */
export const REGISTRY = [
  { id: 'profile', group: 'Pressure', name: 'Pressure along the circuit', kind: 'profile', pane: 'profile', twin: { shares: ['charts/profile/ProfileCard.tsx'] } },
  // (one card, two views of FlowsCard: where the portal blood goes, or where the liver's blood comes from, chosen on its back; rec 80b, 1 Dec 2026)
  { id: 'flows', group: 'Pressure', name: 'Where the blood goes', kind: 'flows', pane: null,
    twin: { shares: ['charts/flows/FlowsCard.tsx'], differs: "Both views on one card, chosen on its back; a slide shows the one view it names (tool.of)" },
  },
  { id: 'lobule', group: 'Pressure', name: 'Across the lobule', kind: 'lobule', pane: null, twin: { shares: ['charts/lobule/LobuleCard.tsx'] } },
  { id: 'hvpg', group: 'Pressure', name: 'HVPG tracing', kind: 'hvpg', pane: 'hvpg',
    twin: { shares: [], differs: "Three pictures of one tracing: this card (HvpgPicture), a slide (HvpgTool) and Tests (IrPane); only the catheter run is shared" },
  },
  // (the plane with this patient as the point and a trail from the pinned moment: owner's rec 35, 1 Dec 2026)
  { id: 'flowplane', group: 'Pressure', name: 'Pressure and flow plane', kind: 'plane', pane: null, twin: { shares: ['charts/plane/PlaneCard.tsx'] } },
  { id: 'abdomen', group: 'Look inside', name: 'Abdomen and ascites', kind: 'abdomen', pane: 'abdomen',
    twin: { shares: ['tests/abdomen/AbdomenPane.tsx'], differs: "The back here holds albumin and diuretics as two rows; on a slide they stand on the face" },
  },
  { id: 'plane', group: 'Look inside', name: 'Stiffness and platelets plane', kind: 'plane', pane: null, twin: { shares: ['charts/plane/PlaneCard.tsx'] } },
  // (the SAAG plane with this patient's own tap as its point, the belly card's own numbers: rec 33)
  { id: 'saag', group: 'Look inside', name: 'SAAG and ascitic protein', kind: 'saag', pane: null, twin: { shares: ['charts/saag/SaagCard.tsx'] } },
  { id: 'lumen', group: 'Look inside', name: 'Vessel cross-section', kind: 'lumen', pane: null, twin: { shares: ['charts/lumen/LumenCard.tsx'] } },
  // (the Tests card's TIPS view as a card: the stent view and the T3 row on its face, docs/approved/card-controls.md)
  { id: 'stent', group: 'Look inside', name: 'TIPS stent test', kind: 'stent', pane: null,
    twin: { shares: [], differs: "The gallery draws Tests' TIPS view (StentPicture); a slide's stent kind is StentCard, a different card under the same name" },
  },
  { id: 'doppler', group: 'Look inside', name: 'Doppler ultrasound', kind: 'doppler', pane: 'doppler', twin: { shares: ['tests/doppler/DopplerPane.tsx'] } },
  // (the stiffness bar is FibroScan's foot, and spleen stiffness is FibroScan with Organ set to Spleen on its back: the two cards that said the same are this one, rec 80a, 1 Dec 2026)
  { id: 'fibroscan', group: 'Look inside', name: 'FibroScan', kind: 'fibroscan', pane: 'fibroscan', twin: { shares: ['tests/fibro/FibroPane.tsx'] } },
  { id: 'endoscopy', group: 'Look inside', name: 'Endoscopy', kind: 'scope', pane: 'endoscopy', twin: { shares: ['tests/endo/EndoPane.tsx'] } },
  // (Decide by use, owner's pick 52, 1 Dec 2026: the three cards that answer "what next" for the patient on screen first, then the scores and paths, then the trial and the procedures)
  // (the slide decks' treatment menu and curve card on the live patient: Fable cards review recs 31 and 36, owner 1 Dec 2026; widgets/decide.tsx)
  { id: 'treat', group: 'Decide', name: 'What each treatment would do', kind: 'menu', pane: null, twin: { shares: ['charts/menu/MenuCard.tsx'] } },
  { id: 'whatif', group: 'Decide', name: 'What if, one setting swept', kind: 'curve', pane: null, twin: { shares: ['charts/curve/CurveCard.tsx'] } },
  // (the one Baveno VIII path card, rec 80d, 1 Dec 2026: its face is the path the patient on screen is on, its back picks any of the five; charts/path/model.ts livePathOf)
  { id: 'path', group: 'Decide', name: 'Baveno VIII path', kind: 'path', pane: null,
    twin: { shares: ['charts/path/PathCard.tsx'], differs: "Five paths on one card, the patient's own on its face; a slide shows the one path it names (tool.of)" },
  },
  { id: 'zones', group: 'Decide', name: 'Baveno VIII at a first visit', kind: 'criteria', pane: null, twin: { shares: ['charts/criteria/CriteriaCard.tsx'] } },
  { id: 'scores', group: 'Decide', name: 'Child–Pugh and MELD', kind: 'scores', pane: null, twin: { shares: ['charts/scores/ScoresCard.tsx'] } },
  { id: 'trials', group: 'Decide', name: 'Closest trial', kind: 'trial', pane: 'trials', twin: { shares: ['charts/trial/TrialCard.tsx'] } },
  // (the Tests card's IR Watch row and its PPG by IR as a card, owner's pick B1, docs/approved/card-controls.md; a slide's procedure is the deck's step rail, not a data card)
  { id: 'watch', group: 'Decide', name: 'Watch a procedure', kind: 'watch', pane: null, twin: { shares: [], differs: "No slide twin: a slide's procedure is the deck's step rail, not a data card" } },
  // (the slides' procedure graph on the live patient: the two readings around the last procedure played, Opus review rec 89; widgets/around.tsx)
  { id: 'around', group: 'Decide', name: 'Around the last procedure', kind: 'evgraph', pane: null, 
    twin: { shares: ['charts/evgraph/EvGraphCard.tsx'], differs: "A slide's graph is fed by the slide's own procedure; this one by the last procedure played on the live patient" },
  },
  // (Course holds the cards of time, Fable rec 39, 1 Dec: the beat card moves here; rec 34: the long view of the record since the page began, with every change marked, is Tests' own
  // Over time pane, the only home of that view outside Tests)
  // (named "Beat by beat" beside "Trend since you started", so one says seconds and the other the visit: rec 81, 1 Dec 2026; renamed from its first name)
  { id: 'overtime', group: 'Course', name: 'Beat by beat', kind: 'trace', pane: null, twin: { shares: ['tests/slide/BeatCard.tsx'] } },
  { id: 'trend', group: 'Course', name: 'Trend since you started', kind: 'trace', pane: 'scope',
    twin: { shares: [], differs: "No slide twin: Tests' own Over time pane (OverTimePane), not a slide's trace card" },
  },
  // (the slide decks' flow-time card around a meal on the live patient, the meal run on the sweep engines, a healthy adult's dotted: owner's yes to rec 88, 1 Dec 2026; widgets/meal.tsx)
  { id: 'meal', group: 'Course', name: 'After a meal', kind: 'flowtime', pane: null, twin: { shares: ['charts/flowtime/FlowTimeCard.tsx'] } },
  // (the approved arrow table between the moment Compare pinned and now: rec 32)
  { id: 'thennow', group: 'Course', name: 'Then and now', kind: 'thennow', pane: null,
    twin: { shares: [], differs: "No slide twin: no slide's data card draws ThenNowCard (the test found it; the kind 'thennow' names none)" },
  },
  { id: 'vitals', group: 'Course', name: 'Bedside monitor', kind: 'vitals', pane: null, twin: { shares: ['charts/vitals/VitalsCard.tsx'] } },
  { id: 'fluid', group: 'Course', name: 'Lymph and ascites', kind: 'fluid', pane: null, twin: { shares: ['charts/fluid/FluidCard.tsx'] } },
  // (a Tests pane with no slide card: not in the gallery, owner 1 Dec 2:34 PM, "the readouts is a test card NOT a widget instrument card")
  { id: 'readouts', group: null, name: 'Readouts', kind: null, pane: 'readouts', twin: { shares: [], differs: "A Tests pane with no slide card" } },
] as const satisfies readonly { id: string; group: Group | null; name: string; kind: string | null; pane: PaneId | null; twin: Twin }[];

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
/** The words a card's face wears for the view its back has chosen: Where the blood goes is also the liver's inflow (rec 80b), so its title, accessible name and menu name follow the
 *  choice (external review #5, 1 Dec 2026). One source for the gallery, the pinned copy, the phone head and the right-click menu; the registry name stays the gallery's index word. */
export const FLOWS_COMES_TITLE = 'Where the liver\'s blood comes from';
export const titleOf = (id: CardId, flowsShow?: string): string => (id === 'flows' && flowsShow === 'comes' ? FLOWS_COMES_TITLE : nameOf(id));
export const cardsOf = (g: Group): CardId[] => CARDS.filter((c) => c.group === g).map((c) => c.id);

/** The kind a slide's data card gives the same picture (ui/talk/ToolCard.tsx `.pz-tool[data-kind]`): the lifted card rules size and fit each picture by it, so a widget card's picture
 *  stands in the box a slide's data card gives it, never bare (owner, 1 Dec: the cards were "not at the right height or placement or proportions"). */
export const SLIDE_KIND = Object.fromEntries(CARDS.map((c) => [c.id, c.kind])) as Record<CardId, string>;

/** The cards with a back (docs/approved/card-edit.md): a choice of their own to keep, so a flip button in the head turns them over to it. */
export const HAS_BACK: readonly CardId[] = ['flows', 'doppler', 'fibroscan', 'endoscopy', 'abdomen', 'lumen', 'stent', 'path', 'scores', 'whatif'];

/** The cards that were merged into another (rec 80, 1 Dec 2026: 33 cards to 27), and the card that now shows what each showed, with the back's setting that shows it. A card kept
 *  pinned on this device under an old id comes back as its card (store.ts), never silently dropped. */
export const MERGED: Readonly<Record<string, { into: CardId; tune?: { flows?: { show: 'comes' }; fibroscan?: { organ: 'spleen' }} }>> = {
  stiffness: { into: 'fibroscan' }, spleen: { into: 'fibroscan', tune: { fibroscan: { organ: 'spleen' } } },
  inflow: { into: 'flows', tune: { flows: { show: 'comes' } } },
  ladder: { into: 'profile' },
  ascites: { into: 'path' }, pvtocc: { into: 'path' }, stopcarv: { into: 'path' }, holdcarv: { into: 'path' },
};
export const hasBack = (id: CardId): boolean => HAS_BACK.includes(id);
