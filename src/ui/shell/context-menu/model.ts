// The figure's right-click menu, its pure half (owner, 1 Dec: "1A, 2 yes, 4 no", then "all yes" to the second look; docs/approved/context-menu.md). Which rows a pointed-at thing carries,
// in which groups, from one source: the card catalogue's own verb ids (ui/action/cards.ts). A row is a shortcut to a verb the card already has (a vessel that cannot narrow shows no Narrow),
// or to the instrument a clinician measures that thing with (HVPG on a hepatic vein and the liver, spleen stiffness on the spleen), or a step up or down a level.
import type { ViewId } from '../views.ts';

/** What the pointer was on: a vessel, an organ, a part of the lobule, or nothing. */
export type CmKind = 'edge' | 'organ' | 'lobule' | 'empty';
export type CmRowId = 'open' | 'narrow' | 'clot' | 'cirrhosis' | 'fibrosis' | 'shunt' | 'stent' | 'band' | 'balloon-gas' | 'balloon' | 'occlude' | 'remove'
  | 'doppler' | 'hvpg' | 'fibroscan' | 'spleen-stiff' | 'endoscope' | 'ir' | 'lobule' | 'sinusoid' | 'up' | 'reset' | 'layers' | `link:${number}`
  /** a widget card's own rows (rec 85, widgets/column-glide.ts cardMenu) */
  | 'card-back' | 'card-pin' | 'card-remove' | 'card-up' | 'card-down';
export interface CmRow {
  id: CmRowId; label: string;
  /** a small word at the right (Open card: "click"; a switch that is on: "on") */ hint?: string;
  /** a chevron: the row opens a menu of its own (Layers) */ chev?: boolean;
}
export interface CmGroup { title: string | null; rows: CmRow[] }

/** The words of the menu (the mock's, menu-mocks.png panels A, T and D; the groups of the second look, owner 1 Dec 2:37 PM "all yes"). */
export const CM_WORDS = {
  open: 'Open card', openHint: 'click', narrow: 'Narrow', clot: 'Clot', cirrhosis: 'Cirrhosis', fibrosis: 'Fibrosis', shunt: 'Add shunt from here',
  doppler: 'Doppler', hvpg: 'HVPG', fibroscan: 'FibroScan', spleenStiff: 'Spleen stiffness', endoscope: 'Endoscopy', ir: 'Test in IR',
  lobule: 'Open the lobule', sinusoid: 'Open the sinusoid', upToLobule: 'Back to the lobule', upToAnatomy: 'Back to the anatomy', reset: 'Reset the view', on: 'on',
  // (the row opens the one Show menu, owner 1 Dec "5a": its head is Figure; the words say what the Show menu holds in this view)
  layers: 'Zones, Lymph, Bile, Stain', blood: 'Collateral routes',
  measure: 'Measure', disease: 'Disease', treat: 'Treat', go: 'Go', layersHead: 'Figure', figureView: 'Figure view',
  // a widget card's own rows (rec 85): its back, Pin or Remove, and its place in the pinned column (Alt and the arrow keys do the same on a focused pinned card)
  cardBack: 'Card settings', cardFront: 'Back to the card', cardPin: 'Pin', cardRemove: 'Remove', cardUp: 'Move up', cardDown: 'Move down', upKeys: '⌥↑', downKeys: '⌥↓',
  goTo: (place: string) => `Go to ${place.charAt(0).toLowerCase()}${place.slice(1)}`,
  views: { anatomic: 'Anatomy', circuit: 'Circuit', lobule: 'Lobule', sinusoid: 'Sinusoid' } as Record<string, string>,
} as const;

/** The vessels that run into the liver, where "Open the lobule" goes down a level from the thing pointed at:
 *  the hepatic veins, the portal branches in the hilum, the hepatic artery, the sinusoids. */
export const LIVER_VESSELS: ReadonlySet<string> = new Set(['RHV_IVC', 'MHV_IVC', 'LHV_IVC', 'PVH_R', 'PVH_L', 'A_HEP', 'A_HR', 'A_HL', 'SIN_RR', 'SIN_LL']);
/** The hepatic veins, where a hepatologist measures the HVPG (the wedged catheter). */
export const HEPATIC_VEINS: ReadonlySet<string> = new Set(['RHV_IVC', 'MHV_IVC', 'LHV_IVC']);
/** The card's own treatments, in the order the menu lists them. Buttons run; switches flip and say "on" while they are on; a panel opens the card. */
export const TREAT_IDS = ['stent', 'shunt', 'band', 'balloon-gas', 'balloon', 'occlude', 'remove'] as const;
/** The card's disease sliders: the row opens the card with that slider ready. */
export const DISEASE_IDS = ['narrow', 'clot', 'cirrhosis', 'fibrosis'] as const;

/** The longest row a 236 px menu holds whole at 14 px (with room for "on" at the right): a card word longer than this is said by the card's short word ("BRTO"). Nothing is clipped. */
export const ROW_CHARS = 26;
export const menuLabel = (label: string, short?: string): string => (label.length > ROW_CHARS && short ? short : label);

export interface CmInput {
  kind: CmKind; view: ViewId | string;
  /** the ids of the verbs the card shows now (narrow, clot, shunt, doppler, ir, lobule, band, fibroscan…) */ verbs: ReadonlySet<string>;
  /** the card's own words for a verb, where the menu takes them (a treatment: "Stent open", "Remove TIPS", "Occlude (BRTO)") */ labels?: Readonly<Record<string, string>>;
  /** the switches that are on now */ on?: ReadonlySet<string>;
  /** the places the card links to ("Left gastric vein"), in its order */ links?: readonly string[];
  /** the vessel's id, for a vessel */ edge?: string;
  /** the organ's id, for an organ */ organ?: string;
  /** a finger made it: "click" means nothing there */ touch?: boolean;
  /** a talk is up: no Figure row (the talk sets its own layers) */ talk?: boolean;
  /** the lobule's Show rows (zones, lymph, bile, stain) in place of the collateral routes */ lobuleLayers?: boolean;
}

/** The groups of the menu, in order (owner, 1 Dec "all yes": look before you touch): Open card with no heading; then Measure, Disease, Treat, Go. Empty groups are left out.
 *  Empty space: Reset the view, Layers, and Go (back up a level). No picture rows: Settings > Capture screen covers them (1 Dec). */
export function groupsFor(i: CmInput): CmGroup[] {
  const out: CmGroup[] = [];
  const has = (v: string) => i.verbs.has(v);
  const push = (title: string | null, rows: CmRow[]) => { if (rows.length) out.push({ title, rows }); };
  // back up a level: the sinusoid to the lobule, the lobule to the anatomy
  const up: CmRow[] = i.view === 'sinusoid' ? [{ id: 'up', label: CM_WORDS.upToLobule }] : i.view === 'lobule' ? [{ id: 'up', label: CM_WORDS.upToAnatomy }] : [];
  if (i.kind === 'empty') {
    if (i.talk) return out;
    if (i.view !== 'sinusoid') push(null, [{ id: 'reset', label: CM_WORDS.reset }]);   // (in the sinusoid a refit is the way back up: Back to the lobule says it)
    push(CM_WORDS.layersHead, [{ id: 'layers', label: i.lobuleLayers ? CM_WORDS.layers : CM_WORDS.blood, chev: true }]);
    push(CM_WORDS.go, up);
    return out;
  }
  push(null, [{ id: 'open', label: CM_WORDS.open, hint: i.touch ? undefined : CM_WORDS.openHint }]);
  // Measure: the test a clinician uses on this thing
  const measure: CmRow[] = [];
  if (has('doppler')) measure.push({ id: 'doppler', label: CM_WORDS.doppler });
  if ((i.kind === 'edge' && HEPATIC_VEINS.has(i.edge ?? '')) || (i.kind === 'organ' && i.organ === 'liver')) measure.push({ id: 'hvpg', label: CM_WORDS.hvpg });
  if (has('fibroscan')) measure.push({ id: 'fibroscan', label: CM_WORDS.fibroscan });
  if (i.kind === 'organ' && i.organ === 'spleen') measure.push({ id: 'spleen-stiff', label: CM_WORDS.spleenStiff });
  if (has('endoscope')) measure.push({ id: 'endoscope', label: CM_WORDS.endoscope });
  if (has('ir')) measure.push({ id: 'ir', label: CM_WORDS.ir });
  push(CM_WORDS.measure, measure);
  // Disease: the card's sliders that make the patient sick
  push(CM_WORDS.disease, DISEASE_IDS.filter(has).map((id) => ({ id, label: CM_WORDS[id] })));
  // Treat: the card's treatments
  push(CM_WORDS.treat, TREAT_IDS.filter(has).map((id): CmRow => ({ id, label: id === 'shunt' ? CM_WORDS.shunt : i.labels?.[id] ?? id, hint: i.on?.has(id) ? CM_WORDS.on : undefined })));
  // Go: down a level, back up, and the places the card links to
  const go: CmRow[] = [];
  const down = i.view === 'lobule' ? i.kind === 'lobule' : i.view === 'anatomic' || i.view === 'circuit' ? (i.kind === 'edge' ? LIVER_VESSELS.has(i.edge ?? '') : has('lobule')) : false;
  if (down) go.push({ id: i.view === 'lobule' ? 'sinusoid' : 'lobule', label: i.view === 'lobule' ? CM_WORDS.sinusoid : CM_WORDS.lobule });
  go.push(...up);
  (i.links ?? []).forEach((l, n) => go.push({ id: `link:${n}`, label: CM_WORDS.goTo(l) }));
  push(CM_WORDS.go, go);
  return out;
}

/** Every row of the groups, flat, in the order the arrow keys walk them. */
export const flatRows = (g: readonly CmGroup[]): CmRow[] => g.flatMap((x) => x.rows);

/** Where a floating menu's top-left lands for a pointer at (x, y): at the pointer, moved back inside the room (left, top, right, bottom) with a margin. Pure numbers. */
export function placeFloat(x: number, y: number, w: number, h: number, room: { left: number; top: number; right: number; bottom: number }, gap = 2): { x: number; y: number; maxH: number } {
  const maxH = Math.max(0, room.bottom - room.top);
  const hh = Math.min(h, maxH);
  const px = Math.min(Math.max(room.left, x + gap), Math.max(room.left, room.right - w));
  const py = Math.min(Math.max(room.top, y + gap), Math.max(room.top, room.bottom - hh));
  return { x: px, y: py, maxH: hh < h ? hh : 0 };
}
