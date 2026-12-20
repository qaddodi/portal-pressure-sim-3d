// What one Esc closes, in the original's order (keyboard.js): one Esc closes one thing. A dialog or a menu first, then a Tests instrument that fills the screen (back to the card), then the Treat
// card, then (the card's Tests: its own pick, then closed), the sinusoid (back to the lobule), a structure's card, and last a talk. The Treat card comes BEFORE the Tests card (the original:
// `treatOpen()` is asked before `dock.close()`), so with both up the first Esc puts Treat away, as the owner's Mac play-test (19 Nov) expects.
export type EscStep = 'dialog' | 'sheet' | 'tests-focus' | 'treat' | 'tests' | 'toast' | 'sinusoid' | 'selection' | 'talk' | null;

export interface EscState {
  dialog: boolean; sheet: boolean; testsOpen: boolean; testsFocus: boolean; treatOpen: boolean; sinusoid: boolean; selection: boolean; talk: boolean;
  /** what is up of `sheet` (the menus' slot, or History, Compare and Why with their own flags) is a panel, not a menu */
  sheetPanel?: boolean;
  /** the newest open panel of the right column (surface/wire.ts usePanelOrder): with two up, Esc closes the newest first ('sheet' is a panel in the menus' slot) */
  newest?: 'sheet' | 'treat' | 'tests' | null;
  /** a note is up at the foot (the toast): it is one step of its own, after the panels, so one Esc never lets it go AND closes something else (I-20) */
  toast?: boolean;
}

export function escStep(s: EscState): EscStep {
  if (s.dialog) return 'dialog';
  if (s.sheet && !s.sheetPanel) return 'sheet';
  if (s.testsOpen && s.testsFocus) return 'tests-focus';
  // (two panels side by side: the newest goes first)
  if (s.newest === 'sheet' && s.sheet) return 'sheet';
  if (s.newest === 'treat' && s.treatOpen) return 'treat';
  if (s.newest === 'tests' && s.testsOpen) return 'tests';
  if (s.sheet) return 'sheet';
  if (s.treatOpen) return 'treat';
  if (s.testsOpen) return 'tests';
  if (s.toast) return 'toast';
  if (s.selection) return 'selection';   // (the original: the sinusoid backs out only when nothing is selected)
  if (s.sinusoid) return 'sinusoid';
  if (s.talk) return 'talk';
  return null;
}

/** What sits over the page, for the Back that closes it and for the history entry that holds that Back: a dialog, a menu or panel, the Tests and Treat cards, and in free play a selected
 *  structure's card. In a talk a selection and the sinusoid view are the slide's own, so they are not "over" it. */
const OVER: readonly EscStep[] = ['dialog', 'sheet', 'tests-focus', 'tests', 'treat'];
export const isOver = (step: EscStep, talk: boolean): boolean => OVER.includes(step) || (!talk && step === 'selection');
