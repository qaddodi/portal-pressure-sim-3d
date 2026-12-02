// What every control that opens a surface of the shell says about it (UI production audit W7, 2 Dec): one place writes `data-opens`, `aria-haspopup`, `aria-expanded` and `aria-controls`, so a
// menu opener on the top bar, the thumb bar, the presenter pill or the timeline never says it its own way. Every surface of the shell (a menu, a panel, a dialog) stands in a box with
// `role="dialog"` (surface/Menu.tsx, kinds.ts PANEL_ROLE), so the one value is `dialog`; "menu" would promise a menu role the box does not have. A listbox opener (the vessel pick) and the
// Tests IR views' own small menu are not surfaces of the shell and keep their own. Pure: no DOM, no imports beyond types, so node tests load it (tests/bar-table.test.ts).
import { kindOf, PANEL_ROLE, type SurfaceId } from './kinds.ts';

/** The one `aria-haspopup` of every opener of a surface: the role its box wears. */
export const OPENER_POPUP = PANEL_ROLE;
/** The id of a menu's box (surface/Menu.tsx writes it, an opener's `aria-controls` names it). */
export const menuDomId = (id: SurfaceId): string => `menu-${id}`;

export interface OpenerProps {
  'data-opens': SurfaceId; 'aria-haspopup': typeof OPENER_POPUP; 'aria-expanded': boolean; 'aria-controls'?: string;
}
/** The attributes of the control that opens `surface`, `open` while it stands. A menu names its box (`aria-controls`); a panel's box mounts with its card, so it names none. */
export function opener(surface: SurfaceId, open: boolean): OpenerProps {
  return { 'data-opens': surface, 'aria-haspopup': OPENER_POPUP, 'aria-expanded': open, ...(kindOf(surface) === 'menu' ? { 'aria-controls': menuDomId(surface) } : {}) };
}
