// The Tests card's own state: whether it is up, which instrument it shows, the FibroScan's organ. Remembered on this device under
// `pps.instruments` (the instrument left open comes back). Nothing here is per-frame.
import { create } from 'zustand';
import { STORAGE_PREFIX } from '../../state/settings.ts';
import type { PaneId } from './panes.ts';
import { PANES } from './panes.ts';

const KEY = `${STORAGE_PREFIX}tests.v1`;
interface Saved { pane?: PaneId; /** the sheet's height as a share of the stage and the sideways phone's card width in px (`pps.instruments` h and w) */ h?: number | null; w?: number | null }
function load(): Saved { try { const o = JSON.parse(localStorage.getItem(KEY) || '{}') as Saved; return o && typeof o === 'object' ? o : {}; } catch { return {}; } }
function save(s: Saved) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage unavailable */ } }

export type FibroOrgan = 'liver' | 'spleen';
/** The card's state (dock.js setState): open, or in focus (the instrument fills the screen: `.app.instrument-focus`; Esc takes it back to open). The folded "peek" has no road in. */
export type TestsState = 'open' | 'focus';

interface TestsStore {
  open: boolean;
  /** the instrument on show */
  pane: PaneId;
  fibro: FibroOrgan;
  state: TestsState;
  /** the second instrument shown with `pane` where the card has room for two (`open` holds up to two); null: one */
  second: PaneId | null;
  /** waiting for a tab to be picked as the second instrument (the tabs outline, a hint says so) */
  picking: boolean;
  /** the remembered sheet height (share of the stage) and sideways-phone width (px), null until the divider is used */
  heightRatio: number | null;
  widthPx: number | null;
  /** the phone's sheet: 0 Half, 1 Full; Half on every opening */
  /** the phone's sheet: 0 Half, 1 Full, 2 Peek (the head row only, the figure free above it) */
  sheetSize: 0 | 1 | 2;
  show(id: PaneId, o?: { alongside?: boolean }): void;
  toggle(): void;
  close(): void;
  setFibro(o: FibroOrgan): void;
  setState(s: TestsState): void;
  /** the "second instrument" picker: with two up, back to one; picking, cancel; else wait for a tab */
  toggleSecond(): void;
  /** a tab picked while waiting: it becomes the second instrument */
  pickSecond(id: PaneId): void;
  endPick(): void;
  /** Esc: ends a pick, else takes a focused instrument back to open, else closes the card */
  back(): void;
  /** An instrument that is no longer offered gives its place to the first one; the card stays up or down as it was. */
  leave(id: PaneId): void;
  setSize(o: { h?: number | null; w?: number | null }): void;
  setSheetSize(n: 0 | 1 | 2): void;
}

const saved = load();
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
export const useTests = create<TestsStore>((set, get) => {
  const remember = () => { const s = get(); save({ pane: s.pane, h: s.heightRatio, w: s.widthPx }); };
  return {
    open: false,
    pane: saved.pane && PANES[saved.pane] ? saved.pane : 'profile',
    fibro: 'liver',
    state: 'open',
    second: null,
    picking: false,
    heightRatio: num(saved.h),
    widthPx: num(saved.w),
    sheetSize: 0,
    show: (id, o) => {
      if (!PANES[id]) return;
      const s = get(), same = id === s.pane;
      if (o?.alongside && s.open && !same) { set({ open: true, second: id, picking: false }); return; }
      if (s.second === id && !same) { set({ open: true, picking: false }); return; }   // (already on show as the second: nothing changes)
      // a tab shows that instrument alone
      set({ open: true, pane: id, picking: false, second: same ? s.second : null, sheetSize: s.open ? s.sheetSize : 0 });
      remember();
    },
    toggle: () => { if (get().open) get().close(); else set({ open: true, sheetSize: 0 }); },
    close: () => set({ open: false, picking: false, state: 'open' }),
    setFibro: (o) => set({ fibro: o }),
    setState: (state) => set({ state, picking: false }),
    toggleSecond: () => {
      const s = get();
      if (s.second) { set({ second: null, picking: false }); return; }
      set({ picking: !s.picking });
    },
    pickSecond: (id) => { const s = get(); if (!PANES[id] || id === s.pane) { set({ picking: false }); return; } set({ second: id, picking: false }); },
    back: () => { const s = get(); if (s.picking) set({ picking: false }); else if (s.state === 'focus') set({ state: 'open' }); else get().close(); },
    leave: (id) => { const s = get(); if (s.second === id) set({ second: null }); if (s.pane === id) { set({ pane: s.second && s.second !== id ? s.second : 'profile', second: null }); remember(); } },
    endPick: () => { if (get().picking) set({ picking: false }); },
    setSize: (o) => { set({ ...(o.h !== undefined ? { heightRatio: o.h } : {}), ...(o.w !== undefined ? { widthPx: o.w } : {}) }); remember(); },
    setSheetSize: (n) => set({ sheetSize: n }),
  };
});

/** Whether the Tests card pages by a swipe: on any touch screen (a phone's sheet, an iPad upright or on its side, a side card), with one instrument up.
 *  Touch events only come from a touch screen, so a mouse is never a swipe
 *  (owner, 23 Nov: "also swipe test cards on iPad, even landscape"; it was only the phone's sheet). */
export const swipeOn = (g: { open: boolean; focus: boolean; second: unknown }): boolean => g.open && !g.focus && !g.second;

// Tests opened from the keyboard or a screen reader: focus goes into the card (12 Dec 2026 outside review, M2).
// The opener is in the top bar and the card is a chunk that may not be in yet, so the ask is held here, outside both. It is asked only by an
// activation that is not a pointer's (a click with no pointer behind it, `detail` 0), only when the card is closed, and the card takes it when it
// opens;
// a card that is not open clears it, so a later opening by a slide or a tap never takes the focus.
let asked = false;
export const askTestsFocus = (): void => { asked = true; };
export const clearTestsFocus = (): void => { asked = false; };
/** True once when an ask is waiting; the card then moves focus to its active instrument's tab. */
export function takeTestsFocus(): boolean { const a = asked; asked = false; return a; }
