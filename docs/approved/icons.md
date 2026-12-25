# Icons: one family

**22 Dec 2026, Mohammad, decision card "Which icon and button set should I build?", option "A. Even line":** the same drawings at a **2.3** stroke (it was 1.8), heavy enough to match the words beside them, and no box round a bar's button (Chart, Compare, the speed and play split). A disclosure chevron and the menu's three lines stay at 1.8 (`--ic-stroke-mark`), as the mock drew them. The line weights below are the 3 Dec ruling this replaces. Pictures: project files `icons-buttons-22dec/`. Rejected: B, filled icons on soft keys; C, words with no icons.

**Approved:** Mohammad, 3 Dec 2026, 1:55 PM ET, decision card "Build the redrawn icon family as shown on the sheet?", option **"Build all as shown"** (review item R10, VIS-15).
**Reference picture:** `docs/approved/icons-sheet.png` (also `/mnt/project-files/visual-mocks/icons-family/`), rendered in node from the paths now in `src/ui/shell/icon-paths.ts`.

## Traits
- One family: every icon is an inline stroke drawing on a 24 px grid, 2.3 stroke, round caps and joins (`ICON_PATHS`, `ICON_STROKE`). No bitmap atlas: `icons-r.png`, `icons-s.png` and `icons-b.png` are gone, and no stylesheet masks an icon.
- One source: `Icon` and `I` (shell/icons.tsx), `OrderIcon` (action/icons.tsx) and `svgIcon` (readings/readings-dom.ts) all draw from `icon-paths.ts`.
- One meaning per glyph. The gauge is Tests only. FibroScan has its own glyph (tab and verb). Show menu keeps layers; Blur effect, Sharp while moving, Gentle tilt, Depth of field, Living fluid, Device shadows and Organ depth each have their own; Auto detail is a square coarse on the left, fine on the right (pick 4A, 10 Dec). Keyboard shortcuts has a keyboard; Readouts keeps the grid; Capture this talk has its own. Guide is an open book, Tutorial the cap, Trials a flask, References a page. Histories keeps the clock (histories.md); the Doppler sweep is a timer, Pregnancy a calendar. Restart in the play bar is its own glyph; reset stays for settings. Spleen, serum albumin (a tube) and the lobule view have their own; the drop is bile.
- Retired: select, probe, case, lapse, settle, ff, theme, panel, tools, alert, bell, chevrons.
- One line weight everywhere, as on the sheet (approved 3 Dec 2026: "Build all as shown", the sheet is one 1.8 px stroke): every icon rule in every stylesheet reads `--ic-stroke` (tokens.css, 2.3), and an inline 24-unit icon draws `ICON_STROKE`. The old per-place weights (bars `--ic-w-m` 1.7 and `--ic-w-s` 2.1, buttons 1.6, menus 1.7, checks 2.2 to 2.6) are gone. The Stain pick swatches are pictures, not icons, and keep their own lines.

## Icon fixes (approved 3 Dec 2026, 6:08 PM ET)
**Approved:** Mohammad, decision card "Build the icon fixes sheet as shown?", option **"Build all as shown"** (12-prong review 06, Q2 and Q3).
**Reference picture:** `docs/approved/icon-fixes-sheet.png` (also `/mnt/project-files/visual-mocks/icon-fixes/`), rendered in node from the paths now in `icon-paths.ts`.

### "1.8 stroke" on screen (option A)
- The 1.8 is grid units on the 24 grid, as the sheet was drawn: it scales with the icon. Icons stand only at 16 px (`--ic-s`, a 1.2 px line, beside text), 20 px (`--ic-m`, 1.5 px, buttons and bars) and 24 px (`--ic-l`, 1.8 px, touch). Ticks inside dots stay 12 px (`--ic-mark`).
- Moved to the ladder: every 18 px icon to 20 (case bar, card flip, card bar, menu Back, deck settings, step rail, action card buttons, every icon Button); 15 and 14 px to 16 (stop card shot line and Pull up, Enlarge card, Doppler sweep, stent summary).
- 4 Dec UI review K-20: the row check (`.rw-check`) is 20, the action card's chevron (`.ac-chev`) 16 everywhere it stands, and the Chart's tick circle draws the family's `check` at the mark size (12) where it was a rotated border. `tests/button-states.test.ts` fails any icon a stylesheet sizes off 12/16/20/24.
- Rejected: B, a true 1.8 px line at every size (small icons turn heavier than their text); C, leave the seven sizes.

### Glyphs (cards 1 to 19)
1. The step rail's Play and Replay and the menu's talk rows draw the family's stroke Play and Restart; nothing in the app is a filled glyph.
4. Record window is `record`, a video camera; projector stays Presenter view.
5. One stop for one recording: `stop` is a ring with a square, stroke only, in the menu row and beside the gear (the red pulse stays).
6-7. Every "back to where you were" is `chev-left`: menu page, Treat page, the action card's Back, Back to this view, Back to the case. Chart's Back to now keeps `chev-right` after its words. `arrow-left` is retired.
8. Camera is Capture screen only. A stop's shot line is `view`; Pull up is `chev-up` (Pull down keeps `chev-down`).
9. The sinusoid (stop view and action card verb) is `sinusoid`: two cell plates with the channel and its red cells. `explore` is retired.
10-11. Endoscopy (Tests tab, action card verb, stop view) is `endoscope`, redrawn as the scope: a bending tube, its tip and lens. `scope-ring` is retired; Zones is the only ring pair.
12. Fit is drawn between two bars; Full screen keeps its four corners.
13. Enlarge a card is `enlarge` (corner arrows out) and Shrink its mirror (in); Full screen is the browser's only.
14. Jump ahead is `jump`, From readings' clock with its arrow turning forward. `ffwd` is retired.
15. Treat's pill moved 2.5 units up and left: its ink centres on 12, 12.
16. The stent rows' T3 drawings live in the family as `stent-dia`, `stent-end`, `stent-waist`, at 1.8 (they were 1.7 px on a 16 px icon, 2.55 grid units).
17. Surgical shunts and Add shunt are `shunt`, a short bridge joining two veins; `stent` keeps TIPS, DIPS, Stent open and Diameter.
18. Show frame breakdown is `breakdown`, stacked bars; frame rate keeps `frames`.
19. Every chevron draws the family's: the presenter bar and the vessel menu read `ICON_PATHS`, From readings' CSS border chevrons are `chev-right` (turned for down and up), and the search's "N match ›" is words then `chev-right`. The right-click menu's approved ‹ › stay text.
20. The quick-check card's tap mark (the last CSS border chevron, a rotated corner with a hand-set pivot) is `chev-down` through the shared `.chev` class, 16 px on the ladder, turning 180 degrees about its own centre when the answer opens. A stylesheet may not draw a chevron from two turned borders: lint rule `css-chevron` (strict; `tests/lint-rules.test.ts`).
- Kept as they were: plus and minus ("one more", "one less"), chev-right ("go there"), info (About, more about a row).
- Cards 2 (From readings row drew rewind filled) and 3 (Touch row drew Info) were bugs, fixed by "Fix close buttons and 44 px controls".

## Rejected
- (none yet)

## Test
`tests/icon-family.test.ts`: no atlas left, every asked name drawn, one meaning per glyph for the uses above, no stylesheet or inline icon overrides the 2.3 stroke, every icon size on the 16/20/24 ladder (12 for ticks), no private 24-unit glyph in the markup, the retired names gone, and the new glyphs centred.
