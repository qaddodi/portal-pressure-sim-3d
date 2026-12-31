// A control in the shell whose work belongs to a later batch (Treat, Tests, History, Compare, the Circuit and lobule views…). The control is on the screen with the
// the words; this table says whether anything is behind it. A batch that builds the feature calls `registerFeature` and the control starts working; until
// then a tap says so, once, in a line (never nothing, never a dead button). The parity score counts a control as present either way and as wired only when a handler is here.
import { useShell } from './store.ts';
import { notYet } from './words.ts';
import { selectStructure } from '../action/selection.ts';
import { UI } from '../strings.generated.ts';
import type { LayoutClass } from '../layout/card-rules.ts';
import type { SurfaceId } from '../surface/kinds.ts';

export type FeatureId =
  | 'treat' | 'tests' | 'chart' | 'compare' | 'undo' | 'redo' | 'rotate'
  | 'doppler' | 'endoscopy' | 'fibroscan' | 'graft' | 'ir' | 'shunt' | 'view:circuit' | 'view:lobule' | 'view:sinusoid' | 'guide-about' | 'guide-references' | 'guide-privacy';

type FeatureRun = (o?: { hold?: boolean }) => void;
// Each control keeps the handlers registered for it in the order they came; the last one runs. A remover takes only its own handler out, so the one that stood before is back
// exactly as it was (a pane that handles a control while it is up gives the control back to the slot's own handler when it goes, 10 Dec: "Test TIPS in IR" after a visit to IR).
const handlers = new Map<FeatureId, FeatureRun[]>();
const current = (id: FeatureId): FeatureRun | undefined => handlers.get(id)?.at(-1);
/** A batch hands over the work behind a control. Returns the remover, which puts back the handler that stood before this one. */
export function registerFeature(id: FeatureId, run: FeatureRun): () => void {
  handlers.set(id, [...(handlers.get(id) ?? []), run]);
  return () => {
    const rest = (handlers.get(id) ?? []).filter((h) => h !== run);
    if (rest.length) handlers.set(id, rest); else handlers.delete(id);
  };
}
export const hasFeature = (id: FeatureId): boolean => handlers.has(id);

/** The features that carry a person from a vessel or organ card to an instrument in the Tests card (Doppler, Endoscope, FibroScan, IR). One rule for all of them, however they are reached
 *  (a card's button, the stent line's "Open in Tests, IR", the Details face): the card is left, so it closes (owner, 26 Nov: "when I hit IR from the TIPS card, the card should close").
 *  The shunt keeps its own rule (it puts the card away only when it finds a target) and the views drop a card their picture cannot show (selection.ts dropSelectionForView). */
export const LEAVES_CARD: ReadonlySet<FeatureId> = new Set<FeatureId>(['doppler', 'endoscopy', 'fibroscan', 'graft', 'ir']);

/** Run a control's work, or say that it is not in the 3D app yet.
 *  A feature that leaves the card closes it after its handler has read what it needs from the selection (the Doppler's vessel, the IR's stent). */
export function runFeature(id: FeatureId, name: string, o?: { hold?: boolean }): boolean {
  const h = current(id);
  if (h) { h(o); if (LEAVES_CARD.has(id)) selectStructure(null); return true; }
  useShell.getState().say(notYet(name));
  return false;
}

// ── The bar controls: one name each, and where each stands on every screen (UI production audit W7, 2 Dec) ──
// The top bar, the thumb bar and the presenter pill are generated from this table (shell/TopBar.tsx, ThumbBar.tsx, deck/PresenterBar.tsx):
// a control's word, icon and place are written here and nowhere else, so the phone's Show tab and the laptop's Show button cannot be named apart again
// (the tab said Figure and then Layers, the button Show). Mohammad, 2 Dec: "Show everywhere".
// The tooltip of the top bar's controls stays in the interface words (UI.topbar, which the parity table reads); the word is read from there too, so it is typed once.

/** Every control that stands in a bar: the top bar's (Treat, Tests, Settings, Search, Show, the lens), the thumb bar's tabs, the presenter pill's buttons. */
export type BarId = 'treat' | 'tests' | 'search' | 'show' | 'settings' | 'lens' | 'prev' | 'slides' | 'next' | 'end-talk';
/** A bar: `top` the top bar, `thumb` the tab row of the foot (a phone or an upright iPad), `pill` the presenter's pill. */
export type BarPlace = 'top' | 'thumb' | 'pill';
/** What a control shows in a bar: its icon, its word, or both (the word is always its accessible name). */
export type BarFace = 'icon' | 'word' | 'both';
/** The top bar's two pills: the figure's (Show, the lens) and the actions' (Treat, Tests, Settings, Search). */
export type BarZone = 'figure' | 'actions';
export interface BarSlot { face: BarFace; zone?: BarZone }
export interface BarControl {
  id: BarId;
  /** the control's one name, the same in every bar it stands in */
  word: string;
  /** its icon in the atlas (icons.tsx); null where the control draws its own face (the slide count) */
  icon: string | null;
  /** the tooltip, where the control has more to say than its word */
  tip: string | null;
  /** the surface it opens (a menu, a dialog or a panel), or the feature it runs */
  opens?: SurfaceId;
  feature?: FeatureId;
  /** where it stands: a control with a `thumb` slot leaves the top bar on a screen whose bar is the thumb bar; one with only a `top` slot (the lens) stays in the top bar on every screen */
  at: Partial<Record<BarPlace, BarSlot>>;
}

const topWord = (id: string): { label: string; title: string | null } => {
  const t = UI.topbar.find((x) => x.id === id);
  if (!t || !t.label) throw new Error(`UI.topbar has no ${id}`);
  return { label: t.label, title: t.title };
};
const fromTop = (id: string) => ({ word: topWord(id).label, tip: topWord(id).title });

export const BAR: readonly BarControl[] = [
  { id: 'show', ...fromTop('btnBlood'), icon: 'layers', opens: 'show', at: { top: { face: 'both', zone: 'figure' }, thumb: { face: 'both' } } },
  { id: 'lens', ...fromTop('btnLayers'), icon: 'chev-down', opens: 'lens', at: { top: { face: 'both', zone: 'figure' } } },
  { id: 'treat', ...fromTop('btnTreat'), icon: 'pill', opens: 'treat', feature: 'treat', at: { top: { face: 'both', zone: 'actions' }, thumb: { face: 'both' } } },
  { id: 'tests', ...fromTop('tabInstruments'), icon: 'gauge', opens: 'tests', feature: 'tests', at: { top: { face: 'both', zone: 'actions' }, thumb: { face: 'both' } } },
  { id: 'search', ...fromTop('btnPalette'), icon: 'search', opens: 'search', at: { top: { face: 'both', zone: 'actions' }, thumb: { face: 'both' } } },
  { id: 'settings', ...fromTop('btnSettings'), icon: 'gear', opens: 'settings', at: { top: { face: 'icon', zone: 'actions' }, thumb: { face: 'both' }, pill: { face: 'icon' } } },
  { id: 'prev', word: 'Previous slide', tip: 'Previous (←)', icon: 'chev-left', at: { pill: { face: 'icon' } } },
  { id: 'slides', word: 'Slide list', tip: 'Slide list (G)', icon: null, opens: 'slides', at: { pill: { face: 'word' } } },
  { id: 'next', word: 'Next slide', tip: 'Next (→)', icon: 'chev-right', at: { pill: { face: 'icon' } } },
  { id: 'end-talk', word: 'End talk', tip: 'End talk (Esc)', icon: 'close', at: { pill: { face: 'icon' } } },
];
/** The thumb bar's tabs in the order they stand: Treat, Tests, Search, Show, Settings. */
const THUMB_ORDER: readonly BarId[] = ['treat', 'tests', 'search', 'show', 'settings'];
/** The presenter pill's buttons in the order they stand, left to right; the gear stands before the exit. */
const PILL_ORDER: readonly BarId[] = ['prev', 'slides', 'next', 'settings', 'end-talk'];

export const barControl = (id: BarId): BarControl => {
  const c = BAR.find((x) => x.id === id);
  if (!c) throw new Error(`no bar control ${id}`);
  return c;
};
/** Which bar holds the actions on a screen: the top bar on a laptop, an iPad on its side and a phone held sideways;
 *  the thumb bar on a phone upright and an iPad upright (layout/layout-class.ts isSheetLayout). */
export const BAR_PLACE: Record<LayoutClass, 'top' | 'thumb'> = { wide: 'top', 'phone-side': 'top', phone: 'thumb', 'tablet-tall': 'thumb' };

/** The controls that stand in `place` on a `layout`, in order. The top bar keeps a control that has no thumb slot (the lens) on every screen, and drops the ones that stand in the thumb bar there. */
export function barControls(place: BarPlace, layout: LayoutClass): readonly BarControl[] {
  if (place === 'pill') return PILL_ORDER.map(barControl);
  if (place === 'thumb') return BAR_PLACE[layout] === 'thumb' ? THUMB_ORDER.map(barControl) : [];
  return BAR.filter((c) => c.at.top && (!c.at.thumb || BAR_PLACE[layout] === 'top'));
}
