// The figure menu's open state: where the pointer was, whether a finger made it, and what it was on. The scene's pointer handler writes it (scene/Stage.tsx `context`), the menu reads it.
// `open()` selects what was pointed at, exactly as a click does (the card follows), so every row that is a shortcut to a card verb starts from the same selection a click would make.
import { create } from 'zustand';
import type { Sel } from '../../action/selection.ts';
import type { CmGroup, CmRowId } from './model.ts';

export interface CmTarget {
  /** what was pointed at, as a click would select it (null: empty figure, or something with no card). The menu works out the card, and so the rows, from it. */ sel: Sel | null;
  /** what a click on it does: select it (and open its card) */ open(): void;
  /** a thing with rows of its own, not a card of the figure (a widget card, rec 85): its name, its rows, and what each does. The figure's rows are left out. */
  own?: { name: string; groups: CmGroup[]; run(id: CmRowId): void };
}
export interface CmState {
  at: { x: number; y: number; touch: boolean } | null; target: CmTarget | null;
  /** bumped on every opening, so a menu that is already up is made again at the new place */ n: number;
}

export const useContextMenu = create<CmState>(() => ({ at: null, target: null, n: 0 }));
export function openContextMenu(x: number, y: number, touch: boolean, target: CmTarget): void {
  useContextMenu.setState((s) => ({ at: { x, y, touch }, target, n: s.n + 1 }));
}
export function closeContextMenu(): void {
  if (useContextMenu.getState().at) useContextMenu.setState({ at: null });
}
