# Icons: one family

**Approved:** Mohammad, 3 Dec 2026, 1:55 PM ET, decision card "Build the redrawn icon family as shown on the sheet?", option **"Build all as shown"** (review item R10, VIS-15).
**Reference picture:** `docs/approved/icons-sheet.png` (also `/mnt/project-files/visual-mocks/icons-family/`), rendered in node from the paths now in `src/ui/shell/icon-paths.ts`.

## Traits
- One family: every icon is an inline stroke drawing on a 24 px grid, 1.8 stroke, round caps and joins (`ICON_PATHS`, `ICON_STROKE`). No bitmap atlas: `icons-r.png`, `icons-s.png` and `icons-b.png` are gone, and no stylesheet masks an icon.
- One source: `Icon` and `I` (shell/icons.tsx), `OrderIcon` (action/icons.tsx) and `svgIcon` (readings/dom2d.ts) all draw from `icon-paths.ts`.
- One meaning per glyph. The gauge is Tests only. FibroScan has its own glyph (tab and verb). Show menu keeps layers; Blur effect, Sharp while moving, Gentle tilt, Depth of field, Living fluid, Device shadows and Organ depth each have their own. Keyboard shortcuts has a keyboard; Readouts keeps the grid; Capture this talk has its own. Guide is an open book, Tutorial the cap, Trials a flask, References a page. Histories keeps the clock (histories.md); the Doppler sweep is a timer, Pregnancy a calendar. Restart in the play bar is its own glyph; reset stays for settings. Spleen, serum albumin (a tube) and the lobule view have their own; the drop is bile.
- Retired: select, probe, case, lapse, settle, ff, theme, panel, tools, alert, bell, chevrons.
- Stroke widths set per place in the stylesheets (for example the bars' `--ic-w-m`) are unchanged.

## Rejected
- (none yet)

## Test
`tests/icon-family.test.ts`: no atlas left, every asked name drawn, one meaning per glyph for the uses above.
