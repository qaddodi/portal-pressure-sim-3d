// The figure's right-click menu, its pure half (owner, 1 Dec: "1A, 2 yes, 4 no", then "all yes" to the second look; docs/approved/context-menu.md). Which rows a pointed-at thing carries,
// in which groups, from one source: the card catalogue's own verb ids (ui/action/cards.ts). A row is a shortcut to a verb the card already has (a vessel that cannot narrow shows no Narrow),
// or to the instrument a clinician measures that thing with (HVPG on a hepatic vein and the liver, spleen stiffness on the spleen), or a step up or down a level.
import type { ViewId } from '../views.ts';
import { showWords, ROW_LABEL, UNIT_ID, type ShowRowId } from '../show-rows.ts';
import { UI } from '../../strings.generated.ts';
import type { UnitId } from '../../../scene/lobule/geometry.ts';

/** What the pointer was on: a vessel, an organ, a part of the lobule, or nothing. */
export type CmKind = 'edge' | 'organ' | 'lobule' | 'empty';
export type CmRowId = 'open' | 'narrow' | 'clot' | 'cirrhosis' | 'fibrosis' | 'shunt' | 'stent' | 'band' | 'balloon-gas' | 'balloon' | 'occlude' | 'remove'
  | 'doppler' | 'hvpg' | 'fibroscan' | 'spleen-stiff' | 'endoscope' | 'ir' | 'lobule' | 'sinusoid' | 'up' | 'reset' | 'show' | 'back' | `show:${string}` | `link:${number}`;
interface CmRow {
  id: CmRowId; label: string;
  /** a small word at the right (Open card: "click"; the stain picked: "on") */ hint?: string;
  /** the row is a switch: true or false, drawn as the Show menu's switch, on or off (one row, every switch of the menu) */ on?: boolean;
  /** a chevron: the row opens a menu of its own, in place of the list (Show); a row with one has an entry in SUBMENUS */ chev?: boolean;
  /** the row that goes back out of a submenu: a chevron to the left of its words */ back?: boolean;
}
interface CmGroup { title: string | null; rows: CmRow[] }

/** The words of the menu (the mock's, menu-mocks.png panels A, T and D; the groups of the second look, owner 1 Dec 2:37 PM "all yes"). */
export const CM_WORDS = {
  open: 'Open card', openHint: 'click', narrow: 'Narrow', clot: 'Clot', cirrhosis: 'Cirrhosis', fibrosis: 'Fibrosis', shunt: 'Add shunt from here',
  doppler: 'Doppler', hvpg: 'HVPG', fibroscan: 'FibroScan', spleenStiff: 'Spleen stiffness', endoscope: 'Endoscopy', ir: 'Test in IR',
  lobule: 'Open the lobule', sinusoid: 'Open the sinusoid', upToLobule: 'Back to the lobule', upToAnatomy: 'Back to the anatomy', reset: 'Reset the view', on: 'on',
  // (the row opens the one Show menu, owner 1 Dec "5a", renamed Show on 2 Dec ("Show everywhere"): its head is Show; the words say what the Show menu holds in this view, show-rows.ts)
  measure: 'Measure', disease: 'Disease', treat: 'Treat', go: 'Go', showHead: 'Show', figureView: 'Figure view',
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
  /** the ids of the card's switches, on or off: their rows show the state both ways */ toggles?: ReadonlySet<string>;
  /** the places the card links to ("Left gastric vein"), in its order */ links?: readonly string[];
  /** the vessel's id, for a vessel */ edge?: string;
  /** the organ's id, for an organ */ organ?: string;
  /** a finger made it: "click" means nothing there */ touch?: boolean;
  /** a talk is up: no Show row (the talk sets its own layers) */ talk?: boolean;
  /** what the Show menu holds here (show-rows.ts showRows); left out, the collateral routes; empty (the Sinusoid), no Show row */ show?: readonly ShowRowId[];
}

/** The groups of the menu, in order (owner, 1 Dec "all yes": look before you touch): Open card with no heading; then Measure, Disease, Treat, Go. Empty groups are left out.
 *  Empty space: Reset the view, Show, and Go (back up a level). No picture rows: Settings > Capture screen covers them (1 Dec). */
export function groupsFor(i: CmInput): CmGroup[] {
  const out: CmGroup[] = [];
  const has = (v: string) => i.verbs.has(v);
  const push = (title: string | null, rows: CmRow[]) => { if (rows.length) out.push({ title, rows }); };
  // back up a level: the sinusoid to the lobule, the lobule to the anatomy
  const up: CmRow[] = i.view === 'sinusoid' ? [{ id: 'up', label: CM_WORDS.upToLobule }] : i.view === 'lobule' ? [{ id: 'up', label: CM_WORDS.upToAnatomy }] : [];
  if (i.kind === 'empty') {
    if (i.talk) return out;
    if (i.view !== 'sinusoid') push(null, [{ id: 'reset', label: CM_WORDS.reset }]);   // (in the sinusoid a refit is the way back up: Back to the lobule says it)
    const show = i.show ?? ['collaterals'];
    if (show.length) push(CM_WORDS.showHead, [{ id: 'show', label: showWords(show), chev: true }]);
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
  push(CM_WORDS.treat, TREAT_IDS.filter(has).map((id): CmRow => ({ id, label: id === 'shunt' ? CM_WORDS.shunt : i.labels?.[id] ?? id, on: i.toggles?.has(id) ? !!i.on?.has(id) : undefined })));
  // Go: down a level, back up, and the places the card links to
  const go: CmRow[] = [];
  const down = i.view === 'lobule' ? i.kind === 'lobule' : i.view === 'anatomic' || i.view === 'circuit' ? (i.kind === 'edge' ? LIVER_VESSELS.has(i.edge ?? '') : has('lobule')) : false;
  if (down) go.push({ id: i.view === 'lobule' ? 'sinusoid' : 'lobule', label: i.view === 'lobule' ? CM_WORDS.sinusoid : CM_WORDS.lobule });
  go.push(...up);
  (i.links ?? []).forEach((l, n) => go.push({ id: `link:${n}`, label: CM_WORDS.goTo(l) }));
  push(CM_WORDS.go, go);
  return out;
}

// ---- Submenus (owner, 2 Dec 2026: "submenus in right click menus don't work").
// A row with a chevron opens its submenu IN PLACE: the menu's list is swapped for the submenu's rows, under a Back row,
// so it is the same box on a mouse and as the sheet on a finger, and needs no second box to place. Click, Enter and the right arrow open it;
// the left arrow, Esc and Back close it (Esc a second time puts the menu away). The one rule: a row may carry a chevron only if SUBMENUS has
// the rows it opens, so a chevron never promises a menu that is not there (tests/context-menu-submenus.test.ts).
/** What the Show switches stand at now (read from their owners by the menu). */
export interface CmShowState {
  collaterals: boolean; zones: boolean; lymph: boolean; bile: boolean; neighbours?: boolean; stain: 'gross' | 'hne' | 'trichrome' | 'reticulin';
  /** the way the lobule is drawn (Show > Lobule drawn as; geometry.ts units), Classic when the menu does not say */
  unit?: UnitId;
}
export const STAIN_ORDER = ['gross', 'hne', 'trichrome', 'reticulin'] as const;
/** The Show submenu: the Show rows that apply here (each switch shows its state on and off; the way the lobule is drawn and the stain are each one pick under its own heading, the one picked
 *  marked "on", as Show itself holds them). */
export function figureSubmenu(show: readonly ShowRowId[], st: CmShowState): CmGroup[] {
  const sw = show.filter((r) => r !== 'stain' && r !== 'unit').map((r): CmRow => ({ id: `show:${r}`, label: ROW_LABEL[r], on: !!st[r as 'zones'] }));
  const out: CmGroup[] = [];
  if (sw.length) out.push({ title: null, rows: sw });
  if (show.includes('unit')) {
    const at = st.unit ?? 'classic';
    out.push({ title: ROW_LABEL.unit, rows: UI.menus.unit.map((r): CmRow => ({ id: `show:unit:${UNIT_ID[r.label]}`, label: r.label, hint: at === UNIT_ID[r.label] ? CM_WORDS.on : undefined })) });
  }
  if (show.includes('stain')) {
    const picks = UI.menus.stain.map((r, i): CmRow => ({ id: `show:stain:${STAIN_ORDER[i]}`, label: r.label, hint: st.stain === STAIN_ORDER[i] ? CM_WORDS.on : undefined }));
    out.push({ title: ROW_LABEL.stain, rows: picks });
  }
  return out;
}
/** The submenus by the id of the row that opens them. Each takes what the menu knows now and returns its groups (empty: nothing to open). */
export const SUBMENUS: Record<string, (show: readonly ShowRowId[], st: CmShowState) => CmGroup[]> = { show: figureSubmenu };
/** How the two panes stand while a submenu is open or not: the track's place (the list, or one pane left to the submenu), which pane waits inert (and fades), and the height the list glides to.
 *  Both panes are always in the page, so opening and Back are slides and a height glide, never a mount (owner, 2 Dec 2026: "submenus should always be a transition NEVER pop"). */
export function submenuPose(page: string | null, heights: { main: number | null; sub: number | null }): { track: 'main' | 'sub'; mainInert: boolean; subInert: boolean; height: number | null } {
  return { track: page ? 'sub' : 'main', mainInert: !!page, subInert: !page, height: page ? heights.sub : heights.main };
}

/** What a Show row of the submenu does (its id after "show:"): flip a switch to the other state, pick a stain, or go to Settings. Pure, so the menu and the test read the one rule. */
export type CmShowAct = { do: 'switch'; key: 'collaterals' | 'zones' | 'lymph' | 'bile' | 'neighbours'; on: boolean }
  | { do: 'stain'; pick: (typeof STAIN_ORDER)[number] } | { do: 'unit'; pick: UnitId };
export function showAct(what: string, st: CmShowState): CmShowAct | null {
  if (what.startsWith('stain:')) { const pick = STAIN_ORDER.find((s) => s === what.slice(6)); return pick ? { do: 'stain', pick } : null; }
  if (what.startsWith('unit:')) { const pick = Object.values(UNIT_ID).find((u) => u === what.slice(5)); return pick ? { do: 'unit', pick } : null; }
  if (what === 'collaterals' || what === 'zones' || what === 'lymph' || what === 'bile' || what === 'neighbours') return { do: 'switch', key: what, on: !st[what] };
  return null;
}
/** The row that goes back out of a submenu, first in the submenu's list. */
export const BACK_ROW: CmRow = { id: 'back', label: CM_WORDS.showHead, back: true };
/** What a key does in the menu, apart from walking the rows: open the hot row's submenu, or go back out of one. */
export function submenuKey(key: string, st: { page: boolean; hot?: CmRow }): 'open' | 'back' | null {
  if (st.page) return key === 'ArrowLeft' || key === 'Escape' ? 'back' : null;
  return (key === 'ArrowRight' || key === 'Enter') && st.hot?.id && st.hot.id in SUBMENUS ? 'open' : null;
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
