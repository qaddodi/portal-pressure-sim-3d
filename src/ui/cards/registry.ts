// One list of every instrument card (owner, 1 Dec 2026, unified cards plan step 1: /mnt/project-files/reviews/2026-12-01-cards-unify/PLAN.md). One row per card: its name, its
// group in the Cards gallery (null: not a gallery card), the kind a slide's data card gives the same picture (`.pz-tool[data-kind]`, ui/talk/ToolCardBody.tsx), and the Tests pane that
// shows the same instrument today (tests/panes.ts; null: none). The gallery's list (widgets/catalogue-list.ts) is read from here. The Tests card does not read it yet: it keeps its own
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
  { id: 'overtime', group: 'Pressure', name: 'Pressures over time', kind: 'trace', pane: 'scope' },
  { id: 'hvpg', group: 'Pressure', name: 'HVPG tracing', kind: 'hvpg', pane: 'hvpg' },
  { id: 'stiffness', group: 'Look inside', name: 'Stiffness bar', kind: 'stiffness', pane: null },
  { id: 'spleen', group: 'Look inside', name: 'Spleen stiffness', kind: 'stiffness', pane: null },
  { id: 'abdomen', group: 'Look inside', name: 'Abdomen and ascites', kind: 'abdomen', pane: 'abdomen' },
  { id: 'lumen', group: 'Look inside', name: 'Portal vein cross-section', kind: 'lumen', pane: null },
  { id: 'doppler', group: 'Look inside', name: 'Doppler ultrasound', kind: 'doppler', pane: 'doppler' },
  { id: 'fibroscan', group: 'Look inside', name: 'FibroScan', kind: 'fibroscan', pane: 'fibroscan' },
  { id: 'endoscopy', group: 'Look inside', name: 'Endoscopy', kind: 'scope', pane: 'endoscopy' },
  { id: 'path', group: 'Decide', name: 'Algorithm path', kind: 'path', pane: null },
  { id: 'stopcarv', group: 'Decide', name: 'Can carvedilol be stopped?', kind: 'path', pane: null },
  { id: 'holdcarv', group: 'Decide', name: 'Hold or restart carvedilol', kind: 'path', pane: null },
  { id: 'zones', group: 'Decide', name: 'Baveno VIII at a first visit', kind: 'criteria', pane: null },
  { id: 'trials', group: 'Decide', name: 'Trials', kind: 'trial', pane: 'trials' },
  { id: 'vitals', group: 'Course', name: 'Bedside monitor', kind: 'vitals', pane: null },
  { id: 'fluid', group: 'Course', name: 'Starling forces', kind: 'fluid', pane: null },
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
