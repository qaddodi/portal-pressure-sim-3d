// The widget cards' own state (docs/approved/widget-cards.md): whether the gallery is up, which group it shows, the card the phone browses, and the cards pinned on a Mac's left
// column (as many as stand in the column's height, kept on this device, one set for every patient). Pure rules (pinInto, stepCard) are exported so node judges them; nothing here is per-frame.
import { create } from 'zustand';
import { STORAGE_PREFIX, useSettings } from '../../state/settings.ts';
import type { DopTune } from '../tests/doppler/DopplerPane.tsx';
import type { ScoreLabs } from './scores-live.ts';
import { CARD_IDS, GROUPS, MERGED, cardsOf, groupOf, type CardId, type Group } from './catalogue-list.ts';
import type { LivePath } from '../charts/path/model.ts';
import type { PanelBox, RoomId } from '../surface/room.ts';

/** The most cards the store keeps pinned: every card. How many stand in the column is the column's height (owner, 1 Dec 3:19 PM: "allow me to pin more as long as there is space on the
 *  screen vertically"; it replaced 'can't have more than 2 pinned cards'): WidgetsUi.tsx asks pinInto with the room it has. */
export const MAX_PINNED = CARD_IDS.length;

const KEY = `${STORAGE_PREFIX}widgets.v1`;
/** The settings a card's back keeps (docs/approved/card-edit.md), one set per card, on this device. */
export interface Tunes {
  doppler?: DopTune; fibroscan?: { organ: 'liver' | 'spleen' }; endoscopy?: { view: 'scope' | 'wall' }; lumen?: { vessel: string };
  stent?: { stent: 'TIPS' | 'DIPS'; view: 'inside' | 'curves' | 'compare' };
  scores?: ScoreLabs;
  /** the blood card's view: where the portal blood goes, or where the liver's blood comes from (rec 80b) */
  flows?: { show: 'goes' | 'comes' };
  /** the Baveno VIII path card's path: the patient's own ('auto'), or the one its back picked (rec 80d) */
  path?: { of: 'auto' | LivePath };
  /** the What if card's setting to vary (widgets/decide-tools.ts SWEEPS) */
  whatif?: { sweep: 'stent' | 'cirrhosis' };
}
export const DEFAULT_TUNE: Required<Tunes> = {
  doppler: { mode: 'spectrum', invert: false, sweep: 3 }, fibroscan: { organ: 'liver' }, endoscopy: { view: 'scope' }, lumen: { vessel: 'PV_TRUNK' },
  stent: { stent: 'TIPS', view: 'inside' }, scores: {}, whatif: { sweep: 'stent' }, flows: { show: 'goes' }, path: { of: 'auto' },
};
export interface Saved { pinned?: unknown[]; tune?: Tunes }
function load(): Saved { try { const o = JSON.parse(localStorage.getItem(KEY) || '{}') as Saved; return o && typeof o === 'object' ? o : {}; } catch { return {}; } }
function save(s: Saved) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* kept for this visit */ } }
/** The pinned cards kept on this device, as cards of today: a card merged into another (rec 80, catalogue-list.ts MERGED) comes back as that card, once, and its back is set to show what
 *  the old card showed unless that back was already set; an id no card has is dropped. Pure (node judges it, tests/card-merge.test.ts). */
export function keptPins(saved: Saved): { pinned: CardId[]; tune: Tunes } {
  const pinned: CardId[] = [];
  let tune: Tunes = saved.tune && typeof saved.tune === 'object' ? saved.tune : {};
  for (const x of saved.pinned ?? []) {
    if (typeof x !== 'string') continue;
    const m = MERGED[x], id = m ? m.into : (CARD_IDS as readonly string[]).includes(x) ? (x as CardId) : null;
    if (!id || pinned.includes(id)) continue;
    pinned.push(id);
    if (m?.tune) for (const [k, v] of Object.entries(m.tune) as [keyof Tunes, never][]) if (tune[k] == null) tune = { ...tune, [k]: v };
  }
  return { pinned: pinned.slice(0, MAX_PINNED), tune };
}
const KEPT = keptPins(load());

/** Cards is shelved (owner, 1 Dec 2026, 7:44 PM ET: "let's switch off for now and delete later"; docs/approved/widget-cards.md): Settings › Diagnostics › Cards, off by default. While it is
 *  off nothing opens Cards, no card stands pinned, no card is in use (so no widget puts a device on the figure) and nothing is saved, so the pins and backs kept on this device wait
 *  untouched and come back when it is turned on. Tests holds the live instruments; the clicked card stands in the left column again, as no card is pinned. */
export const cardsOn = (): boolean => useSettings.getState().showCards;

/** Pin `id` into `pinned`: at `at` (0 top, 1 under it) when given, else at the foot. A card already pinned moves; with the column full (`fits` false: the card does not stand in what is
 *  left of the column's height) the card at `at` (or the lowest one) is swapped out. */
export function pinInto(pinned: readonly CardId[], id: CardId, at?: number, fits = true): CardId[] {
  const rest = pinned.filter((x) => x !== id);
  if (pinned.includes(id) || (fits && rest.length < MAX_PINNED) || rest.length === 0) {
    const i = at == null ? rest.length : Math.max(0, Math.min(rest.length, at));
    return [...rest.slice(0, i), id, ...rest.slice(i)];
  }
  const i = at == null ? rest.length - 1 : Math.max(0, Math.min(rest.length - 1, at));
  const out = rest.slice(0, MAX_PINNED);
  out[i] = id;
  return out;
}

/** The least figure the Mac's gallery leaves clear between the columns, px (owner's pick, Fable rec 45, 1 Dec 2026: "the gallery stays open while at least 320 px of figure stays clear between
 *  the columns, and shuts on smaller screens"). */
export const FIGURE_CLEAR_MIN = 320;
/** The figure left clear between the left-hand boxes (the pinned column, a left panel) and the right-hand ones (the gallery, the panels, the liver or vessel card standing beside them), px.
 *  A sheet over the foot and a panel that fills the screen are not columns. Infinity when one side stands empty. Pure. */
export function figureClear(boxes: readonly PanelBox[]): number {
  let left = -Infinity, right = Infinity;
  for (const b of boxes) {
    if (b.fills || b.side === 'foot' || b.rect.w <= 0 || b.rect.h <= 0) continue;
    if (b.side === 'left') left = Math.max(left, b.rect.x + b.rect.w);
    else right = Math.min(right, b.rect.x);
  }
  return left === -Infinity || right === Infinity ? Infinity : right - left;
}
/** Whether the open gallery stays when another right-hand box opens (the liver or vessel card, History, Compare, Why): only while FIGURE_CLEAR_MIN of figure stays clear. */
export const galleryStays = (boxes: readonly PanelBox[]): boolean => figureClear(boxes) >= FIGURE_CLEAR_MIN;

type Boxes = Readonly<Partial<Record<RoomId, PanelBox>>>;
/** A right-hand box that opens (the liver or vessel card, History, Compare, Why: not the cards' own still boxes, card rec 4) shuts the cards, unless the Mac's gallery is up (it publishes
 *  its box) and FIGURE_CLEAR_MIN of figure stays clear (Fable rec 45). The phone's sheet publishes no box and shuts as before. `room`: surface/room.ts usePanelRoom. */
export function bindGalleryRoom(room: { subscribe(fn: (s: { boxes: Boxes }, p: { boxes: Boxes }) => void): () => void }): () => void {
  const right = (b: Boxes) => Object.entries(b).filter(([id, x]) => x && x.side !== 'left' && id !== 'gallery' && id !== 'pins').length;
  return room.subscribe((s, p) => {
    if (right(s.boxes) <= right(p.boxes)) return;
    const all = Object.values(s.boxes).filter((x): x is PanelBox => !!x);
    if (!(s.boxes.gallery && galleryStays(all))) useWidgets.getState().close();
  });
}

/** Whether Cards can show now (WidgetsLayer.tsx sets it: not during a talk, not under the full-width timeline chart). While it cannot, opening Cards does nothing (Fable rec 50): before,
 *  the button read pressed, Tests and Treat shut, nothing appeared, and the gallery opened by itself when the talk ended. */
let showable: () => boolean = () => true;
export const gateCards = (fn: () => boolean): void => { showable = fn; };

/** One step through every card, group after group (the phone's swipe and arrows): it carries on into the next group, and wraps at the ends. */
export function stepCard(id: CardId, dir: 1 | -1): CardId {
  const i = CARD_IDS.indexOf(id), n = CARD_IDS.length;
  return CARD_IDS[(i + dir + n) % n]!;
}
/** "3 of 9": the card's place in its own group. */
export function placeInGroup(id: CardId): { at: number; of: number } {
  const g = cardsOf(groupOf(id));
  return { at: g.indexOf(id) + 1, of: g.length };
}

interface WidgetStore {
  /** the gallery (Mac) or the foot card (phone) is up */
  open: boolean;
  group: Group;
  /** the card the phone shows, and the way it came (1: from the right, the next one; -1: from the left) */
  card: CardId;
  dir: 1 | -1;
  pinned: CardId[];
  tune: Tunes;
  /** the card last pressed on a Mac, pinned or in the gallery (docs/approved/card-controls.md, rec 12, which replaced 2.1): it stays while it is on screen */
  worked: CardId | null;
  /** the card in use: the only card whose device stands on the figure (WidgetsUi publishes it: a Mac's worked gallery card, a phone's sheet card; null when shut) */
  inUse: CardId | null;
  /** the card Search asked for: the gallery eases it into view once, then lets it go */
  seek: CardId | null;
  setWorked(id: CardId | null): void;
  setInUse(id: CardId | null): void;
  setTune<K extends keyof Tunes>(id: K, t: NonNullable<Tunes[K]>): void;
  toggle(): void;
  /** open Cards on this card (Search, owner's pick 18, 1 Dec): a Mac's gallery on its group with it the card in use; a phone's sheet on it */
  show(id: CardId): void;
  close(): void;
  pickGroup(g: Group): void;
  step(dir: 1 | -1): void;
  pin(id: CardId, at?: number, fits?: boolean): void;
  unpin(id: CardId): void;
}

export const useWidgets = create<WidgetStore>((set, get) => ({
  open: false,
  group: GROUPS[0],
  card: CARD_IDS[0]!,
  dir: 1,
  pinned: cardsOn() ? KEPT.pinned : [],
  tune: KEPT.tune,
  worked: null,
  inUse: null,
  seek: null,
  setWorked: (id) => { if (get().worked !== id) set({ worked: id }); },
  setInUse: (id) => { if (!cardsOn()) id = null; if (get().inUse !== id) set({ inUse: id }); },
  setTune: (id, t) => { if (!cardsOn()) return; const tune = { ...get().tune, [id]: t }; save({ pinned: get().pinned, tune }); set({ tune }); },
  // (shutting the gallery lets go a gallery card in use; a pinned one stays in use)
  toggle: () => { const s = get(); if (!s.open && (!showable() || !cardsOn())) return; set({ open: !s.open, worked: s.worked && s.pinned.includes(s.worked) ? s.worked : null }); },
  close: () => { const s = get(); set({ open: false, worked: s.worked && s.pinned.includes(s.worked) ? s.worked : null }); },
  show: (id) => {
    const s = get(); if (!showable() || !cardsOn()) return;
    set({ open: true, group: groupOf(id), card: id, dir: CARD_IDS.indexOf(id) >= CARD_IDS.indexOf(s.card) ? 1 : -1, worked: id, seek: id });
  },
  pickGroup: (g) => { const s = get(); if (g === s.group) return; const first = cardsOf(g)[0]!; set({ group: g, card: first, dir: GROUPS.indexOf(g) > GROUPS.indexOf(s.group) ? 1 : -1 }); },
  step: (dir) => { const next = stepCard(get().card, dir); set({ card: next, group: groupOf(next), dir }); },
  pin: (id, at, fits) => { if (!cardsOn()) return; const pinned = pinInto(get().pinned, id, at, fits); save({ pinned, tune: get().tune }); set({ pinned }); },
  unpin: (id) => {
    if (!cardsOn()) return;
    const s = get(), pinned = s.pinned.filter((x) => x !== id);
    save({ pinned, tune: s.tune });
    set({ pinned, worked: s.worked === id && !s.open ? null : s.worked });
  },
}));

// (the switch turned on: the pins and backs kept on this device come back; turned off: Cards shuts and every card leaves, nothing saved, so the kept ones wait for it)
useSettings.subscribe((s, p) => {
  if (s.showCards === p.showCards) return;
  if (s.showCards) { const kept = keptPins(load()); useWidgets.setState({ pinned: kept.pinned, tune: kept.tune }); }
  else useWidgets.setState({ open: false, pinned: [], worked: null, inUse: null, seek: null });
});

/** The shell's sheet slot as the cards see it (shell/store.ts useShell): which menu or sheet is up, and whether a shell panel is. */
export interface SheetSlot { sheet: string | null; panels: { history: boolean; compare: boolean; why: boolean } }
interface SlotStore { getState(): SheetSlot & { closeAll(): void }; subscribe(fn: (s: SheetSlot, p: SheetSlot) => void): () => void }
const slotUp = (s: SheetSlot): boolean => !!s.sheet || s.panels.history || s.panels.compare || s.panels.why;
/** Cards is one of the phone's sheets (owner, 1 Dec: "the menus are unified so they should act the same including the cards"): where surfaces are sheets (a phone, an upright iPad),
 *  one sheet stands at a time, so opening Cards puts away the menu or sheet that was up, and a menu or sheet that opens puts Cards away, whichever opener did it (its tab, the C key,
 *  Search). Before, only the Cards tab shut a menu, and Settings, Show or Search opened over the Cards sheet. On a wide screen the gallery is a right-column panel and a floating menu
 *  stands over it, as over every panel. */
let putAway = false;
/** Whether another sheet, panel or card still stands over the dock (WidgetsLayer.tsx sets it: a menu or shell panel, Treat, Tests, the vessel's or organ's card): Cards waits for the last of them. */
let standing: () => boolean = () => false;
export const gateGiveBack = (fn: () => boolean): void => { standing = fn; };
/** Another sheet or panel is putting Cards away (rec 87, 1 Dec): shut it and remember that it was that sheet's doing, so the card comes back when the sheet goes. */
export function putCardsAway(sheetNow: () => boolean): void {
  const w = useWidgets.getState();
  if (!w.open) return;
  w.close();
  putAway = sheetNow();
}
/** The sheet that put Cards away has closed and nothing else stands: Cards rises again on the same card, by the sheets' own rise. Only if that sheet put it away: a Cards shut by the
 *  owner, or opened since (any opener clears the mark in bindOneSheet), is never brought back. */
export function giveCardsBack(sheetNow: () => boolean): void {
  if (!putAway || standing()) return;
  putAway = false;
  if (sheetNow() && !useWidgets.getState().open) useWidgets.getState().toggle();
}
export function bindOneSheet(shell: SlotStore, sheetNow: () => boolean): () => void {
  const a = useWidgets.subscribe((s, p) => {
    if (s.open && !p.open) { putAway = false; if (sheetNow() && slotUp(shell.getState())) shell.getState().closeAll(); }
  });
  const b = shell.subscribe((s, p) => {
    const opened = (!!s.sheet && s.sheet !== p.sheet) || (['history', 'compare', 'why'] as const).some((k) => s.panels[k] && !p.panels[k]);
    if (opened && sheetNow() && useWidgets.getState().open) putCardsAway(sheetNow);
    else if (slotUp(p) && !slotUp(s)) giveCardsBack(sheetNow);
  });
  return () => { a(); b(); };
}
