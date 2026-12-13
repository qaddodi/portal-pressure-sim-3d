// One phone edge, the panels' gap under the top bar and the upright iPad's one column (4 Dec 2026 UI review L-05, L-10, L-13; docs/approved/sheet-stops.md
// "One token"). On an upright iPad a talk's cards, the dock, every sheet and the Tests card stand in the middle 70 % of the screen, 15 % in from each side; tokens.css --col-inset
// is the same number for the stylesheets (tests/ui-review-4dec-sheets.test.ts holds them equal).
/** How far in from each side the column starts, as a share of the screen's width. */
export const COL_INSET = 0.15;
/** The column's share of the screen's width. */
export const COL_SHARE = 1 - 2 * COL_INSET;
/** The one phone edge (4 Dec 2026 UI review L-05, decided under his overnight rule): the dock, every sheet, the action card, a talk's cards and the case sheet and card stand this far in
 *  from the safe inset on a phone (tokens.css --edge-phone, --sp-2). */
export const PHONE_EDGE = 8;
/** The gap every panel (and the Tests card in their column) keeps under the top bar on a wide screen: 12, like every other gap round a panel (4 Dec 2026 UI review L-10, decided under his
 *  overnight rule; it was 4). surface/panel-place.ts PANEL_TOP_GAP. */
export const TOP_GAP = 12;
