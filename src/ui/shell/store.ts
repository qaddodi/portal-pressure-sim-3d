// The shell's own state: what is showing (free play or a talk), the view, which sheet or menu is open, the toast, and the figure's switches
// (the Show menu, the colour lens). Nothing here is per-frame: a frame never writes to it. The engine's numbers reach it only when a displayed word changes.
import { create } from 'zustand';
import { UI } from '../strings.generated.ts';
import { STORAGE_PREFIX } from '../../state/settings.ts';
import type { ViewId } from './views.ts';
import type { LensId } from '../../scene/lenses/model.ts';

import { clock, type TimerId } from '../../clock/frame.ts';
import { UNIT_IDS, type UnitId } from '../../scene/lobule/geometry.ts';
import { SURFACES, kindOf, type SurfaceId } from '../surface/kinds.ts';
/** What stands in the menus' one slot: a menu (or the timeline chart, until it is a panel). Opening one closes the one before it. */
export type Sheet = 'menu' | 'settings' | 'search' | 'help' | 'guide' | 'show' | 'lens' | 'speed' | 'jump' | 'readings' | 'timeline' | null;
/** The panels of the shell that stood in the menus' slot until stage 2 of the menu unification: each has its own flag (`panels`), so a menu opens over them;
 *  the slot table (surface/wire.ts) says which panels a panel coming up puts away. (History is no panel: its story is the Chart's side, bigtime/Story.tsx, 2 Dec.) */
export const SHELL_PANEL_IDS = ['compare', 'why'] as const;
export type ShellPanelId = (typeof SHELL_PANEL_IDS)[number];
export const isShellPanel = (p: string | null | undefined): p is ShellPanelId => p === 'compare' || p === 'why';
/** What can be opened by name: a sheet of the menus' slot or a panel of the shell. */
export type Place = Exclude<Sheet, null> | ShellPanelId;
export type MenuTab = 'present' | 'patients' | 'histories';
/** The ten lenses of the menu, in its order (the scene's own list also holds the two a slide uses). */
export const LENS_IDS: readonly LensId[] = UI.lenses.map((l) => l.id as LensId);
export type LabelLevel = 'key' | 'all' | 'none';

/** The figure's own choices the shell owns. The Blood menu's switches (chevrons, key chevrons, pressure values, collaterals, organ names) live in `useBlood`
 *  (scene/blood/options.ts); write any switch through `setFigureSwitch` (figure-switch.ts), never here. */
export interface Figure {
  labelLevel: LabelLevel;
  /** Layers (the lobule view) */
  zones: boolean; lymph: boolean; bile: boolean; trichrome: boolean; reticulin: boolean; hne: boolean;
  /** The way the lobule is drawn (Show > Lobule drawn as; scene/lobule/geometry.ts) */
  unit: UnitId;
}
export const FIGURE_DEFAULTS: Figure = { labelLevel: 'key', zones: false, lymph: true, bile: true, trichrome: false, reticulin: false, hne: false, unit: 'classic' };

export interface ToastAction { label: string; run(): void }
export interface Toast { id: number; text: string; tone: 'info' | 'bad'; action?: ToastAction }
export interface ToastRun { seq: number; ms: number; from: number; paused: boolean }
export interface Transport { running: boolean; speed: number; lapse: number; time: string; day: number }

interface ShellState {
  view: ViewId;
  /** the view the camera has ARRIVED at: the view once its flight is over, null from the moment another is asked for (view-actions.ts watchLanding); the stain pill waits for it */
  landed: ViewId | null;
  /** the views the scene can draw (Anatomy now; the Circuit and the lobule batches turn theirs on with `markViewReady`) */
  ready: Record<ViewId, boolean>;
  sheet: Sheet;
  /** the first menu of the chain this sheet was opened through (Settings, the main menu): a menu opened from inside another stands by that one's opener, not by a fixed button
   *  (surface/Menu.tsx anchorFor); null when opened by a key, a link or a panel */
  openedFrom: Place | null;
  /** which panels of the shell are open (Compare, Why), each on its own */
  panels: Record<ShellPanelId, boolean>;
  /** a small dialog over everything (Reset everything?) */
  dialog: 'reset' | 'about' | 'privacy' | null;
  /** the About page's section to scroll to (References) */
  aboutSection: 'refs' | null;
  menuTab: MenuTab;
  menuQuery: string;
  helpSection: 'keys' | 'touch' | 'present' | null;
  toast: Toast | null;
  /** A talk has closed and the person's own patient is not back yet: the bars wait, so they come in once, with him (talk.ts stopTalk). */
  comingHome: boolean;
  /** The note's clock, drawn as the rule under it (Toast.tsx): it shortens from `from` (share of the note's time left) to nothing over `ms`; paused while held; null for a sticky note. */
  toastRun: ToastRun | null;
  figure: Figure;
  transport: Transport;
  patientId: string;
  /** a number that rises on every refit ask (second tap on the active view, Fit, the 0 key): the scene's camera follows it */
  refit: number;
  /** Opens a sheet (in place of the one in the menus' slot) or a panel (beside the panels up; the menu or chart it was chosen from goes). */
  open(sheet: Place): void;
  /** Closes the sheet in the menus' slot (never a panel: `closePanel`). */
  close(): void;
  closePanel(id: ShellPanelId): void;
  /** Closes the sheet and every panel of the shell (a talk starting, a capture of the bare figure). */
  closeAll(): void;
  /** Close from a press that may be on the sheet's own opener (a scrim or backdrop press): the opener's click that follows does not reopen it. */
  closeByPress(): void;
  toggle(sheet: Place): void;
  /** One line at the foot; with an `action` it stays ACTION_MS and carries a button (Copy feedback report's "Copy report" after a refused copy). */
  say(text: string, tone?: 'info' | 'bad', action?: ToastAction, sticky?: boolean): void;
  /** A finger or the pointer is on the note (true) or has left it (false): it stays while held, then fades TOAST_LINGER_MS after. A sticky note is never timed. */
  holdToast(on: boolean): void;
  /** Swipe, a click on the note, or Esc: the note fades now. */
  dismissToast(): void;
  setFigure(p: Partial<Figure>): void;
  markViewReady(v: ViewId): void;
  /** Puts away the sheet and the dialog together (a capture of the bare figure, the audit's and the stress run's clean screen). Panels stay: `closeAll` is the one that closes them too. */
  clearOverlays(): void;
  /** A small dialog comes up over everything and the sheet goes. `aboutSection` is written only when given (Reset and Privacy leave the About page's section as it was). */
  showDialog(dialog: NonNullable<ShellState['dialog']>, aboutSection?: ShellState['aboutSection']): void;
  /** The dialog goes; `clearSection` also forgets the About section it was scrolled to. */
  closeDialog(clearSection?: boolean): void;
  /** The menu's own three fields, in one change (a link or a talk opening it at a tab, a typed query, a swipe between tabs). */
  setMenu(p: Partial<Pick<ShellState, 'sheet' | 'menuTab' | 'menuQuery'>>): void;
  /** The view asked for; `clearOverlays` puts the sheet and dialog away in the same change (a talk starting). */
  setView(v: ViewId, clearOverlays?: boolean): void;
  /** The view the camera has arrived at, or null while another is asked for (view-actions.ts watchLanding). */
  setLanded(v: ViewId | null): void;
  /** One more refit ask: the scene's camera follows the number. */
  bumpRefit(): void;
  setTransport(t: Transport): void;
  /** The shown patient's id (the engine's `presetId` is its own store: engine/store.ts setPresetId). */
  setPatientId(id: string): void;
}

const KEY = `${STORAGE_PREFIX}figure.v1`;
/** The Trichrome stain is off by default (1 Dec). A setting saved before the `triDefaultOff` mark is dropped, so old visits start with it off; a choice made since is kept. */
export function loadFigure(): Figure {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || '{}');
    const b = (k: keyof Figure) => (typeof o[k] === 'boolean' ? o[k] : (FIGURE_DEFAULTS[k] as boolean));
    const labelLevel = ['key', 'all', 'none'].includes(o.labelLevel) ? o.labelLevel : 'key';
    return { labelLevel, zones: b('zones'), lymph: b('lymph'), bile: b('bile'), trichrome: o.triDefaultOff === true ? b('trichrome') : false,
      reticulin: b('reticulin') && !(o.triDefaultOff === true && b('trichrome')), hne: b('hne') && !b('reticulin') && !(o.triDefaultOff === true && b('trichrome')),
      unit: (UNIT_IDS as readonly string[]).includes(o.unit) ? (o.unit as UnitId) : 'classic' };
  } catch { return { ...FIGURE_DEFAULTS }; }
}
const saveFigure = (f: Figure) => { try { localStorage.setItem(KEY, JSON.stringify({ ...f, triDefaultOff: true })); } catch { /* kept for this visit */ } };

let toastId = 0, toastTimer: TimerId | undefined, toastSticky = false, toastHeld = false, toastDue = 0, toastTotal = 1, toastLeft = 0, runSeq = 0;
/** The least a note stays (also 3.2 s). */
export const TOAST_MS = 3200;
/** A note stays about a word's reading time per word (250 ms), never under TOAST_MS or over TOAST_MAX_MS, so a long one is not gone mid-sentence. */
export const TOAST_WORD_MS = 250, TOAST_MAX_MS = 10000;
/** How long a note lingers after the finger or pointer that held it lets go. */
export const TOAST_LINGER_MS = 1500;
export const toastMs = (text: string): number => Math.min(TOAST_MAX_MS, Math.max(TOAST_MS, text.trim().split(/\s+/).filter(Boolean).length * TOAST_WORD_MS));
/** A toast with a button stays long enough to reach it. */
export const ACTION_MS = 9000;

/** A press on a scrim (or a palette's backdrop) closes the sheet, and the scrim sits over the dock, so a press on the sheet's own opener (the Settings tab) lands on the scrim and the opener's click that follows
 *  finds the scrim gone and toggles the sheet straight back open (owner, 23 Nov, iPhone: tapping Settings again did not close it). `closeByPress` records the sheet it closed; `toggle` of that same sheet is
 *  then ignored until the next press starts (or PRESS_CLOSE_MS passes), so the tail of the closing tap never reopens what it closed. One rule for every opener of every sheet. */
export const PRESS_CLOSE_MS = 1500;
let pressClosed: { sheet: Place; at: number } | null = null;
if (typeof window !== 'undefined') window.addEventListener('pointerdown', () => { pressClosed = null; }, true);   // (capture: a new press clears it before any handler of that press sets it again)
const reopenedByTail = (sheet: Place): boolean => {
  const p = pressClosed; pressClosed = null;
  return !!p && p.sheet === sheet && clock.now() - p.at < PRESS_CLOSE_MS;
};

/** Asks the sheets' chunk again while it is not in, and says whether it did. sheets-load.ts gives it as it is read in: the store imports no loader,
 *  or it would import the sheets that import it. */
let askSheetsAgain: (() => boolean) | undefined;
export const setAskSheets = (f: () => boolean): void => { askSheetsAgain = f; };

const NO_PANELS: Record<ShellPanelId, boolean> = { compare: false, why: false };
type Up = Pick<ShellState, 'sheet' | 'panels' | 'openedFrom'>;
/** Whether `p` is up: a panel by its flag, a sheet by the slot. */
export const isUp = (s: Up, p: Place): boolean => (isShellPanel(p) ? s.panels[p] : s.sheet === p);
/** Any panel of the shell is up. */
export const anyShellPanel = (s: Pick<ShellState, 'panels'>): boolean => s.panels.compare || s.panels.why;
/** The state that shows `p`: a panel joins the panels up and the sheet it was chosen from goes; a sheet takes the slot. */
const showing = (s: Up, p: Place): Partial<ShellState> => {
  if (isShellPanel(p)) return { panels: { ...s.panels, [p]: true }, sheet: null, openedFrom: null };
  // (a menu opened while another menu is up keeps the chain: Help from the main menu's foot stands by the main menu's button, Help from Settings by the gear)
  const from = s.sheet && s.sheet !== p && p in SURFACES && kindOf(p as SurfaceId) === 'menu' && s.sheet in SURFACES && kindOf(s.sheet as SurfaceId) === 'menu' ? (s.openedFrom ?? s.sheet) : null;
  return { sheet: p, openedFrom: from };
};
/** The state that puts `p` away (nothing changes when it is not up). */
const hiding = (s: Up, p: Place): Partial<ShellState> => (!isUp(s, p) ? {} : isShellPanel(p) ? { panels: { ...s.panels, [p]: false } } : { sheet: null });

export const useShell = create<ShellState>((set, get) => ({
  view: 'anatomic',
  landed: 'anatomic',
  ready: { circuit: true, anatomic: true, lobule: true, sinusoid: true },
  sheet: null, openedFrom: null, panels: NO_PANELS, dialog: null, aboutSection: null, menuTab: 'present', menuQuery: '', helpSection: null, comingHome: false, toast: null, toastRun: null,
  figure: loadFigure(),
  transport: { running: false, speed: 1, lapse: 0, time: '0:00', day: 0 },
  patientId: 'healthy',
  refit: 0,
  open: (sheet) => set(showing(get(), sheet)),
  close: () => { if (get().sheet) set({ sheet: null }); },
  closePanel: (id) => { const s = get(); if (s.panels[id]) set(hiding(s, id)); },
  closeAll: () => { const s = get(); if (s.sheet || anyShellPanel(s)) set({ sheet: null, panels: NO_PANELS }); },
  closeByPress: () => { const sheet = get().sheet; if (!sheet) return; pressClosed = { sheet, at: clock.now() }; set({ sheet: null }); },
  toggle: (sheet) => {
    const s = get();
    if (!isUp(s, sheet) && reopenedByTail(sheet)) return;
    // (asked and nothing shown yet because the sheets are still being read in: a second tap is the same ask, never a close; it asks the chunk again)
    if (isUp(s, sheet) && askSheetsAgain?.()) return;
    set(isUp(s, sheet) ? hiding(s, sheet) : showing(s, sheet));
  },
  say: (text, tone = 'info', action, sticky = false) => {
    clock.cancel(toastTimer);
    // (a sticky note stays until its owner closes it, as the toast with `sticky`)
    toastSticky = sticky; toastHeld = false;   // (a new note is timed on its own, even when the pointer still rests where the last one was)
    const ms = action ? ACTION_MS : toastMs(text);
    toastTotal = ms; toastDue = clock.now() + ms;
    set({ toast: { id: ++toastId, text, tone, ...(action ? { action } : {}) }, toastRun: sticky ? null : { seq: ++runSeq, ms, from: 1, paused: false } });
    if (!sticky) { const id = toastId; toastTimer = clock.after(() => { if (get().toast?.id === id) set({ toast: null, toastRun: null }); }, ms); }
  },
  holdToast: (on) => {
    if (!get().toast || toastSticky || on === toastHeld) { toastHeld = on; return; }
    toastHeld = on;
    clock.cancel(toastTimer);
    if (on) {
      toastLeft = Math.max(0, toastDue - clock.now());
      set({ toastRun: { seq: ++runSeq, ms: toastLeft, from: toastLeft / toastTotal, paused: true } });
      return;
    }
    // let go: the rest of its time, and never less than TOAST_LINGER_MS to finish reading; the rule picks up where it stopped
    const ms = Math.max(toastLeft, TOAST_LINGER_MS), id = toastId;
    toastDue = clock.now() + ms;
    set({ toastRun: { seq: ++runSeq, ms, from: toastLeft / toastTotal, paused: false } });
    toastTimer = clock.after(() => { if (get().toast?.id === id) set({ toast: null, toastRun: null }); }, ms);
  },
  dismissToast: () => {
    if (!get().toast) return;
    clock.cancel(toastTimer); toastHeld = false;
    set({ toast: null, toastRun: null });
  },
  setFigure: (p) => { const f = { ...get().figure, ...p }; set({ figure: f }); saveFigure(f); },
  markViewReady: (v) => set({ ready: { ...get().ready, [v]: true } }),
  clearOverlays: () => set({ sheet: null, dialog: null }),
  showDialog: (dialog, aboutSection) => set({ sheet: null, dialog, ...(aboutSection !== undefined ? { aboutSection } : {}) }),
  closeDialog: (clearSection = false) => set(clearSection ? { dialog: null, aboutSection: null } : { dialog: null }),
  setMenu: (p) => set(p),
  setView: (view, clearOverlays = false) => set(clearOverlays ? { view, sheet: null, dialog: null } : { view }),
  setLanded: (landed) => set({ landed }),
  bumpRefit: () => set({ refit: get().refit + 1 }),
  setTransport: (transport) => set({ transport }),
  setPatientId: (patientId) => set({ patientId }),
}));

/** Open the Guide dialog (at a section). Here, not with the dialog's own code (HelpSheets.tsx): the keys and the Help rows ask for it at boot, the dialog is read in behind the first picture. */
export const setComingHome = (on: boolean) => useShell.setState({ comingHome: on });
export const openGuide = (section: 'keys' | 'touch' | 'present' | null = null) => useShell.setState({ sheet: 'guide', helpSection: section });
