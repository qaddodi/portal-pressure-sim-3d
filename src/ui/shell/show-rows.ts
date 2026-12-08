// What the Show menu holds in each view: one table, read by the Show button's popover, the phone's Figure sheet and the right-click menu's Figure row, so no surface offers a row
// the figure cannot draw there (owner, 2 Dec 2026, "keep it, but fix three faults": docs/approved/show-menu.md).
//  - Circuit and Anatomy draw the collateral routes.
//  - The Lobule draws its three layers, the way it is drawn (Lobule drawn as: the Classic, the Portal lobule, the Acinus; geometry.ts units) and the stain.
//  - The Sinusoid draws none of them: the lobule is depth-hidden inside it (docs/decisions.md, 23 Nov), so it has no rows and no Show button (`#app.sin-focus #btnBlood`).
//  - The stain has ONE home on a screen: the stain pill where it stands (stainPillOn: the Lobule on a screen 500 px high or more), the Show menu where it does not (a phone held sideways).
import type { ViewId } from './views.ts';
import { stainPillOn } from './room.ts';
import type { UnitId } from '../../scene/lobule/geometry.ts';

export type ShowRowId = 'collaterals' | 'zones' | 'lymph' | 'bile' | 'neighbours' | 'unit' | 'stain';

/** What each view can draw, in the order the menu lists it. */
export const VIEW_ROWS: Record<ViewId, readonly ShowRowId[]> = {
  circuit: ['collaterals'],
  anatomic: ['collaterals'],
  lobule: ['zones', 'lymph', 'bile', 'neighbours', 'unit', 'stain'],
  sinusoid: [],
};

/** The rows the Show menu lists at `view` on a screen `h` px high: the view's own, less the stain where the pill carries it. */
export const showRows = (view: ViewId, h: number): readonly ShowRowId[] => VIEW_ROWS[view].filter((r) => !(r === 'stain' && stainPillOn(view, h)));

/** The words of a row, as the menu says them (strings.generated.ts menus.blood, menus.lobule, menus.stain's section). */
export const ROW_LABEL: Record<ShowRowId, string> = {
  collaterals: 'Collateral routes', zones: 'Zones 1 to 3', lymph: 'Lymph', bile: 'Bile', neighbours: 'Detailed neighbours', unit: 'Lobule drawn as', stain: 'Stain',
};
const SHORT: Record<ShowRowId, string> = {
  collaterals: 'Collateral routes', zones: 'Zones', lymph: 'Lymph', bile: 'Bile', neighbours: 'Neighbours', unit: 'Units', stain: 'Stain' };

/** What the right-click menu's Figure row says the Show menu holds here: "Zones, Lymph, Bile, Stain", "Collateral routes"; empty when there is no Show menu. */
export const showWords = (rows: readonly ShowRowId[]): string => rows.map((r) => SHORT[r]).join(', ');

/** The words of Show > Lobule drawn as (strings.generated.ts menus.unit) and the unit each picks (Show and the right-click submenu read this one table): the Voronoi lobule joins once each of
 *  its cells grows its own lobule. */
export const UNIT_ID: Record<string, UnitId> = { Classic: 'classic', Portal: 'portal', Acinus: 'acinus' };
