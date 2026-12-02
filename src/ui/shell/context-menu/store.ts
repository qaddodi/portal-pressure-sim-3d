// The figure menu's open state: where the pointer was, whether a finger made it, and what it was on. The scene's pointer handler writes it (scene/Stage.tsx `context`), the menu reads it.
// `open()` selects what was pointed at, exactly as a click does (the card follows), so every row that is a shortcut to a card verb starts from the same selection a click would make.
import { create } from 'zustand';
import type { Sel } from '../../action/selection.ts';
import { useShell } from '../store.ts';
import { useUi } from '../../ui-store.ts';
import { SURFACES, kindOf, type SurfaceId } from '../../surface/kinds.ts';

export interface CmTarget {
  /** what was pointed at, as a click would select it (null: empty figure, or something with no card). The menu works out the card, and so the rows, from it. */ sel: Sel | null;
  /** what a click on it does: select it (and open its card) */ open(): void;
}
export interface CmState {
  at: { x: number; y: number; touch: boolean } | null; target: CmTarget | null;
  /** bumped on every opening, so a menu that is already up is made again at the new place */ n: number;
}

export const useContextMenu = create<CmState>(() => ({ at: null, target: null, n: 0 }));
/** One menu at a time (UI production audit, 2 Dec 2026, cause 1): the figure menu takes the place of a menu in the shell's one slot (Settings, Show, the lens menu ...)
 *  and of the slide list; a panel (the Chart, Tests) and a dialog stay. tests/context-menu-one-menu.test.ts. */
const slotMenuUp = (sheet: string | null): boolean => !!sheet && sheet in SURFACES && kindOf(sheet as SurfaceId) === 'menu';
export function openContextMenu(x: number, y: number, touch: boolean, target: CmTarget): void {
  const shell = useShell.getState();
  if (slotMenuUp(shell.sheet)) shell.close();
  if (useUi.getState().jump) useUi.getState().setJump(false);
  useContextMenu.setState((s) => ({ at: { x, y, touch }, target, n: s.n + 1 }));
}
export function closeContextMenu(): void {
  if (useContextMenu.getState().at) useContextMenu.setState({ at: null });
}

// and the other way: a menu opened in the slot, or the slide list, puts the figure menu away
useShell.subscribe((s, p) => { if (s.sheet !== p.sheet && slotMenuUp(s.sheet)) closeContextMenu(); });
useUi.subscribe((s, p) => { if (s.jump && !p.jump) closeContextMenu(); });
