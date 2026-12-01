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

## 1 Dec 2026, 3:28 PM ET: flow arrows to Settings
His words: "For flow arrows, just keep main routes as default, and move the selection to settings". Flow arrows (Off / Main routes / All vessels) left Show for
**Settings > Flow arrows**, above Settings > Labels. **Main routes is the default**; a choice saved before this moves to Main routes once (a `flowMain` mark in the saved
blob), and a choice made in Settings since is kept. The right-click row now reads "Collateral routes" (Anatomy, Circuit) and "Zones, Lymph, Bile, Stain" (lobule).

## What Show holds
- Anatomy, Circuit: ON THE FIGURE, Collateral routes.
- Lobule, Sinusoid: ON THE LOBULE, Zones 1 to 3, Lymph, Bile, then Stain: one pick Gross / H&E / Trichrome / Reticulin (his 1 Dec 3:55 PM and 4:11 PM, replacing the Collagen stain (trichrome) and Reticulin stain (silver) switch rows; docs/approved/reticulin.md).

## Rejected
- 1A: one menu for everything, the colour lens folded into Show.
- The first naming round (each menu kept, only renamed): "rethink it".

## Code
Words: `src/ui/strings.generated.ts` (topbar btnBlood, menus.blood, menus.lobule, menus.labels, thumbTabs). Menu: `src/ui/shell/FigureMenu.tsx`. Settings group: `src/ui/settings/LabelsGroup.tsx`.
Flow arrows over the stored switches: `flowOf` / `setFlow` in `src/ui/shell/figure-switch.ts` (the stored keys chevrons, keyChevrons, chips, labels are unchanged, so talks, links and
saved choices read as before). Which sheet holds Show on a device: `figureSheet` in `src/ui/shell/room.ts`. Tests: `tests/layers-one-owner.test.ts`.
Before this change: integration branch at 2922f416.
