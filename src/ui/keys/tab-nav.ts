// Whether the person moved the focus with the keyboard (one flag for the page's keys and the talk's, 07-interactions I-07): a Tab turns it on, a press, a touch or a click turns it off.
// A button the keyboard reached keeps its own Space and Enter; a button that was clicked (Chrome leaves the focus on it), or that took the focus back when a dialog closed, does not:
// Space then is Play or Pause (outside a talk) or Next (in a talk), never a second press of that button.

let tabbed = true;
let wired = false;
/** The focus was last moved by Tab (not by a press). */
export const focusByKeyboard = (): boolean => tabbed;
/** Node tests: set the flag as a Tab (true) or a press (false) would. */
export const setFocusByKeyboard = (on: boolean): void => { tabbed = on; };
/** Listens once, on the window in the capture phase, before any key or press reaches a control. */
export function wireTabNav(win: Pick<Window, 'addEventListener'> | null = typeof window === 'undefined' ? null : window): void {
  if (wired || !win) return;
  wired = true;
  win.addEventListener('keydown', (e: Event) => { if ((e as KeyboardEvent).key === 'Tab') tabbed = true; }, true);
  win.addEventListener('pointerdown', () => { tabbed = false; }, true);
}
