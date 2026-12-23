// A talk starting puts away everything free play has open (Mohammad, 4 Dec: "when i open a talk the test cards and any menus open should CLOSE"): the Tests card (every tab, and the
// instrument in focus), Treat, Compare, Why, the chart, the tap-anything card, every menu of the shell's slot (Show, the lens, Settings, Search, the talks menu ...), the dialogs,
// the figure's own menu and a case's stop card. Each goes by its own close, the one its X, Esc or a press outside uses, so each eases out the way it always does; nothing is hidden.
// One table over every surface the app has (surface/kinds.ts SURFACES): it is a Record over the surface ids, so a surface added there without saying here how it is put away
// does not typecheck, and no new panel can stay open behind a talk. startTalk (shell/talk.ts) is the one road into a talk (the menu, Presenter view, Search, a shared link, a
// restored session) and calls `closeForTalk` once the talk is known. tests/talk-closes-everything.test.ts opens every one, starts a talk and finds them all closed.
import type { SurfaceId } from '../surface/kinds.ts';
import { PANEL_STATE } from '../surface/panel-state.ts';
import { useShell, type Sheet } from './store.ts';
import { useUi } from '../ui-store.ts';
import { useDialogs, closeDialog as closeDeckDialog } from '../deck/dialogs.ts';
import { useGuard, leaving } from '../case/guard.ts';
import { useCase } from '../case/store.ts';
import { useCompare } from '../compare/store.ts';
import { caseBarUp } from '../case/room.ts';
import { closeContextMenu, useContextMenu } from './context-menu/store.ts';

export interface Closer { open(): boolean; close(): void }

/** A menu or dialog that stands in the shell's one slot (useShell.sheet). */
const inSlot = (id: Exclude<Sheet, null>): Closer => ({
  open: () => useShell.getState().sheet === id,
  close: () => { if (useShell.getState().sheet === id) useShell.getState().close(); },
});
/** A small dialog of the shell (Reset everything?, About, Privacy, the study comparison). */
const shellDialog = (id: 'reset' | 'about' | 'privacy' | 'studies'): Closer => ({
  open: () => useShell.getState().dialog === id,
  close: () => { if (useShell.getState().dialog === id) useShell.getState().closeDialog(true); },
});
/** A question of the library (a name, a confirm, a link, the import box): answered as its Cancel answers it, so the code waiting on it goes on. */
const deckDialog: Closer = {
  open: () => !!useDialogs.getState().dialog,
  close: () => {
    const d = useDialogs.getState().dialog;
    if (!d) return;
    if (d.kind === 'ask') d.done(null); else if (d.kind === 'confirm') d.done(false); else d.done();
    if (useDialogs.getState().dialog === d) closeDeckDialog();
  },
};
/** The case's question: answered "Stay", as its Esc answers it. */
const caseGuard: Closer = { open: () => !!useGuard.getState().ask, close: () => { useGuard.getState().ask?.done(false); } };
/** A case's stop card (and its bar): the case stops here, as when the person takes it elsewhere themselves (guard.ts `leave`): the talk takes the figure over. */
const caseStop: Closer = { open: () => caseBarUp(useCase.getState().phase), close: () => { if (caseBarUp(useCase.getState().phase)) leaving.leave(); } };

/** Compare: its panel closes AND the pinned moment is let go, or a pin kept hidden behind the talk holds the figure on Then, or on the Change lens (19 Dec review E-13). */
const comparing: Closer = {
  open: () => PANEL_STATE.compare.open() || useCompare.getState().snap !== null,
  close: () => { PANEL_STATE.compare.close(); useCompare.getState().stop(); },
};

/** How each surface is put away when a talk starts. */
export const TALK_CLOSES: Record<SurfaceId, Closer> = {
  menu: inSlot('menu'), settings: inSlot('settings'), help: inSlot('help'), readings: inSlot('readings'), show: inSlot('show'), lens: inSlot('lens'),
  speed: inSlot('speed'), jump: inSlot('jump'),
  // (the slide list is the talk's own: starting a talk again over one, From the start, puts it away)
  slides: { open: () => useUi.getState().jump, close: () => { if (useUi.getState().jump) useUi.getState().setJump(false); } },
  // (the IR views' small menu stands inside the Tests card's IR tab: it goes with the card)
  'tips-views': PANEL_STATE.tests,
  tests: PANEL_STATE.tests, treat: PANEL_STATE.treat, compare: comparing, why: PANEL_STATE.why, timeline: PANEL_STATE.timeline, action: PANEL_STATE.action,
  stop: caseStop,
  search: inSlot('search'), guide: inSlot('guide'), reset: shellDialog('reset'), about: shellDialog('about'), privacy: shellDialog('privacy'), studies: shellDialog('studies'),
  'deck-dialog': deckDialog, 'case-guard': caseGuard,
};

/** What stands over the figure outside the surface table: the figure's own menu (a right click, a long press). */
export const OTHER_CLOSES: Record<'figure-menu', Closer> = {
  'figure-menu': { open: () => !!useContextMenu.getState().at, close: closeContextMenu },
};

/** Every closer, in the order they go: dialogs and menus first, then the panels, then the case. */
const ORDER: readonly Closer[] = [
  ...(['case-guard', 'deck-dialog', 'reset', 'about', 'privacy', 'studies', 'search', 'guide'] as const).map((k) => TALK_CLOSES[k]),
  OTHER_CLOSES['figure-menu'],
  ...(Object.keys(TALK_CLOSES) as SurfaceId[]).map((k) => TALK_CLOSES[k]),
];

/** The surfaces still open, by name (for the test and the debug page). */
export const openForTalk = (): string[] => [
  ...(Object.keys(TALK_CLOSES) as SurfaceId[]).filter((k) => TALK_CLOSES[k].open()),
  ...(Object.keys(OTHER_CLOSES) as (keyof typeof OTHER_CLOSES)[]).filter((k) => OTHER_CLOSES[k].open()),
];

/** Puts away everything open, each by its own close. Also closes the shell's sheet and panels in one write (closeAll), for any slot sheet the table names twice. */
export function closeForTalk(): void {
  for (const c of ORDER) { try { if (c.open()) c.close(); } catch { /* one surface's close never keeps the talk from starting */ } }
  useShell.getState().closeAll();
}
