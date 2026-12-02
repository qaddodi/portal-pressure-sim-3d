# Show menu and Settings > Labels (approved)

His ask, 1 Dec 2026, 2:41 PM ET: "Blood and Layers i don't know... those menus might need change in name or something", "even the items inside them", "same on anatomy level",
then "rethink it; shouldn't be too many menus; if something can go to settings also suggest". He answered the numbered suggestion "1B 2a 3a 4a 5a" (2:52 PM ET).

## What he picked (the spec)
1. **1B: one menu for Blood and Layers, called Show.** The colour button (the lens: "Pressure" and its key) stays its own menu. Show is one button on the top bar in every view
   (Circuit, Anatomy, Lobule, Sinusoid); in the lobule it holds the lobule's layers. The old Layers button is gone.
2. **2a: set-once choices move to Settings > Labels**: label detail (Key / All / None), Organ names, Pressures (the number beside each vessel's name). Settings, under the Figure presets.
3. **3a: Flow arrows is one three-way choice: Off / Main routes / All vessels** (in Settings since 3:28 PM, below) (was two switches, Chevrons and Key chevrons only). Under it: "Orange where the flow is reversed".
4. **4a: names.** Chevrons → Flow arrows. Potential collaterals → Collateral routes ("Dotted, closed until pressure opens them"). Zones → Zones 1 to 3 ("Portal tract to central vein").
   Trichrome stain → Collagen stain (trichrome). Pressure values → Pressures. Lymph and Bile unchanged.
5. **5a: the phone's bottom tab Layers → Figure** (Fit to screen, Turn upright on Circuit, then the Show rows). The right-click menu's empty-figure group LAYERS → **Figure**; its row opens Show.
   **Reversed on 2 Dec 2026 ("Show everywhere"): see the 2 Dec ruling below. The tab and the right-click group are Show now.**

## 1 Dec 2026, 3:28 PM ET: flow arrows to Settings
His words: "For flow arrows, just keep main routes as default, and move the selection to settings". Flow arrows (Off / Main routes / All vessels) left Show for
**Settings > Flow arrows**, above Settings > Labels. **Main routes is the default**; a choice saved before this moves to Main routes once (a `flowMain` mark in the saved
blob), and a choice made in Settings since is kept. The right-click row now reads "Collateral routes" (Anatomy, Circuit) and "Zones, Lymph, Bile, Stain" (lobule).

## 2 Dec 2026: "keep it, but fix three faults" (his answers: "1. It's already hidden I believe. 2. Yes, 3. Sure. 4. Yes"; the review is in project files `mocks/show-menu/show-menu-sheet.png`)
He kept Show in Anatomy and Circuit with Collateral routes (decision card, 2 Dec 2:04 PM ET).
1. **A view with no rows has no Show.** The Sinusoid draws none of the lobule's layers (the lobule is depth-hidden inside it, `docs/decisions.md` 23 Nov). The top bar's button was already hidden there
   (`#app.sin-focus #btnBlood`), as he believed, and the phone's Figure tab already leaves the sinusoid for the lobule. The one leak was the right-click menu's Figure row, which offered
   "Zones, Lymph, Bile, Stain" in the sinusoid and opened a Show that is not there. Root: no single statement of what a view can draw. `src/ui/shell/show-rows.ts` is that table (`VIEW_ROWS`),
   read by the popover, the phone's Figure sheet and the right-click row (`showRows`, `showWords`), so no surface offers a row the figure cannot draw there.
2. **The stain has one home on a screen.** Where the stain pill stands (`stainPillOn`: the Lobule, 500 px high or more) Show drops its Stain row and holds three switches. Where it does not (a phone
   held sideways) Show keeps the Stain pick. The one predicate decides both, so the stain is never in two places and never in none.
3. **A row at the foot goes to Settings**: "Labels and flow arrows, Set once, in Settings". The button's tooltip reads "Show: layers on the figure" (it no longer claims the labels and arrows).
4. **No section header** ("On the figure", "On the lobule") over a menu of one group. The Stain pick keeps its own small title.
Tests: `tests/show-rows.test.ts` (the table, no Show in a view with no rows, one home for the stain at every height, the foot row), `tests/context-menu.test.ts`.
The tutorial's lobule chapter and its drawings say the same (stain pill above the view switch; Show without Stain).

## 2 Dec 2026: "Show everywhere" (UI production audit, W7; he approved every recommendation)
His 1 Dec pick 5a named the phone's tab Figure while the laptop's button for the same menu said Show: one function with two names. He approved the audit's pick, **Show on every device**:
- The phone's bottom tab is **Show** (it was Figure, and before that Layers). The right-click menu's empty-figure group is **Show** and its back row says Show. The sheet's head says Show.
- **One surface.** `blood` (the top bar's popover) and `layers` (the foot sheet) became one, `show` (`src/ui/surface/kinds.ts`): one `<Menu id="show">` in `src/ui/shell/ShowMenu.tsx` (was FigureMenu.tsx),
  mounted with the sheets on every screen. The menu shell makes it a float under the button on a laptop and a sheet from the foot on a phone, so there is no owner rule any more (`figureRowsOwner`, `figureSheet` are gone).
  An old share link that names Blood or Layers still opens Show (`sheetName`, `src/ui/debug/packet/state.ts`).
- **Fit to screen and Turn upright** (Circuit) are Show's first rows only where the zoom pill is not up (`zoomPillUp`, `shell/room.ts`: the phone and the upright iPad); where it is up they are the pill's buttons. Each has one home on a screen.
- **Bars from one table.** `shell/features.ts` `BAR` holds each bar control's word, icon and place per layout; the top bar, the thumb bar and the presenter pill are generated from it, and `UI.menus.thumbTabs` is gone.
  Every opener writes `data-opens` and `aria-haspopup` through `opener()` (`surface/opener.ts`; always `dialog`, the role the shell's boxes wear; lint rule `opener-literal`). The lens button is a real `<button>`.
  Tests: `tests/bar-table.test.ts`, `tests/show-one-menu.test.ts`.

## What Show holds (as of 2 Dec 2026, items 2 and 4 above applied)
- Anatomy, Circuit: Collateral routes.
- Lobule: Zones 1 to 3, Lymph, Bile, then (only where the stain pill is not up) Stain: one pick Gross / H&E / Trichrome / Reticulin (his 1 Dec 3:55 PM and 4:11 PM, replacing the Collagen stain (trichrome) and Reticulin stain (silver) switch rows; docs/approved/reticulin.md).
- Sinusoid: nothing, and no Show button.
- Every Show ends with the row to Settings.

## Rejected
- 1A: one menu for everything, the colour lens folded into Show.
- The first naming round (each menu kept, only renamed): "rethink it".

## Code
Words: `src/ui/strings.generated.ts` (topbar btnBlood, menus.blood, menus.lobule, menus.labels); the bars' words: `src/ui/shell/features.ts` `BAR`. Menu: `src/ui/shell/ShowMenu.tsx`. Settings group: `src/ui/settings/LabelsGroup.tsx`.
Flow arrows over the stored switches: `flowOf` / `setFlow` in `src/ui/shell/figure-switch.ts` (the stored keys chevrons, keyChevrons, chips, labels are unchanged, so talks, links and
saved choices read as before). Tests: `tests/show-one-menu.test.ts`.
Before this change: integration branch at 2922f416.
