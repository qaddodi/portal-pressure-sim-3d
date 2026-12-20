// What one Esc (or one Back) closes of the PAGE's own things right now, read from the stores: the one place that gathers the state for escStep (keys/escape.ts, the order) and carries the step out.
// useKeys (the page's Esc), the talk's Esc (deck/useDeckInput.ts: it asks here before it ends a talk) and Back (shell/talk-history-wire.ts) all read it,
// so none keeps a copy of the order (16 Dec, INT-01).
// Things that open over the page as popups, menus and the slider's − and + are layers (surface/layers.ts) and take the key first, before anything here.
import { useShell, anyShellPanel } from '../shell/store.ts';
import { useTests } from '../tests/store.ts';
import { useTreat } from '../treat/store.ts';
import { useSelection, selectStructure } from '../action/selection.ts';
import { goToView } from '../shell/view-actions.ts';
import { talkOn } from '../../state/deck.ts';
import { escStep, isOver, type EscStep } from './escape.ts';

export { isOver };
import { panelOrder, closeNewestShellPanel } from '../surface/wire.ts';
import { isPanel } from '../surface/kinds.ts';
import { dialogOpen, cancelTopDialog } from '../surface/dialog-stack.ts';

/** For Esc: whether a menu or a panel of the shell is up (`sheet`: the menus' slot, History, Compare, Why), whether that is a panel rather than a menu, and which panel is
 *  newest of the right column (surface/wire.ts usePanelOrder). */
function escPanels(sh: ReturnType<typeof useShell.getState>): { sheet: boolean; sheetPanel: boolean; newest: 'sheet' | 'treat' | 'tests' | null } {
  const right = panelOrder().filter((p) => p !== 'action'), last = right[right.length - 1] ?? null;
  return { sheet: !!sh.sheet || anyShellPanel(sh), sheetPanel: !sh.sheet || isPanel(sh.sheet), newest: last === 'treat' || last === 'tests' ? last : last ? 'sheet' : null };
}

/** The step one Esc takes now, in escStep's order (null: none of the page's things is up; a talk is then the talk's own). */
export function escNow(): EscStep {
  const sh = useShell.getState(), tests = useTests.getState();
  return escStep({ dialog: dialogOpen() || !!sh.dialog, testsOpen: tests.open, testsFocus: tests.open && tests.state === 'focus', treatOpen: useTreat.getState().open,
    sinusoid: sh.view === 'sinusoid', selection: !!useSelection.getState().sel, talk: talkOn(), toast: !!sh.toast, ...escPanels(sh) });
}

/** Carries the step out (one thing closes). */
export function closeEscStep(step: EscStep = escNow()): void {
  const sh = useShell.getState(), tests = useTests.getState();
  if (step === 'dialog') { if (!cancelTopDialog('esc')) useShell.getState().closeDialog(); }
  // (a menu first; with none, the newest of the shell's panels)
  else if (step === 'sheet') { if (sh.sheet && !isPanel(sh.sheet)) sh.close(); else closeNewestShellPanel(); }
  else if (step === 'tests-focus' || step === 'tests') tests.back();   // (the Tests card; its Why? is the shared sheet above, closed first)
  else if (step === 'treat') useTreat.getState().setOpen(false);
  else if (step === 'toast') sh.dismissToast();
  else if (step === 'selection') selectStructure(null);
  else if (step === 'sinusoid') goToView('lobule');   // (the original: Esc in the sinusoid backs out to the lobule)
  // ('talk': a talk ends only by its own Esc, deck/clicker.ts, in its order: the black screen, then the enlarged card, then the end. An Esc that reached here was a control's, I-03)
}
