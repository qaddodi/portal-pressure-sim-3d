# Context menu (right-click, long press)

Approved 1 Dec 2026, 11:54 AM, by Mohammad: "1A, 2. yes, 4 nah". Spec: `/mnt/project-files/reviews/2026-12-01-context-menu/RECS.md` (rulings at its foot) and `menu-mocks.png`, panels A (list), T (touch) and D (empty figure). Built from the mock's own CSS (`mock/index.html`) in `src/ui/shell/context-menu/`.

## What he picked, in his words
- 1A: design A, the ruled list. The pressure strip of B was not named, so it is not in the build; the head is A's name and one readings line.
- 2 yes: right-click opens the menu. "Open card" is its first row. A left click still opens the card, as before.
- 4 nah: no preset Narrow steps (None, 25, 50, 75, 90 %). Narrow and Clot open the card on that slider.
- 3 and 5: he did not follow them; the thread decided: leave out Name on the figure and Focus (nobody asked), and a long press that lifts without moving opens the same list as a sheet at the foot.
- Copy figure and Save figure do not belong in Layers (his ask, 1 Dec). (Superseded 1:27 PM the same day: both are removed from every menu, below.)

## Phone: no menu (1 Dec 2026, 1:24 PM, "Skip menu on phone")
His iPhone screenshot showed the foot sheet sitting over the view switcher, and he chose to skip the menu on a phone. On a phone (`phone-portrait`, `phone-landscape`) a long press that lifts, or a tap, opens the card of what is under the finger straight away, as before the menu existed; no menu shows. Mac and iPad keep the menu (the touch sheet below, and the float menu on an iPad on its side). The iPad in portrait uses the same thumb dock as a phone; the sheet there rests above the dock and its view switch (59a29293), so it cannot cover the switcher. Copy figure and Save figure stay off phones (1 Dec 1:27 PM; then removed everywhere, below): Settings > Capture screen already saves a picture of the whole screen on a phone (the figure with its cards and labels, handed to the share sheet: Save Image, Messages, Mail, Files; `src/ui/capture/capture.ts`). It is the phone's one way to a picture; it does not copy to the clipboard and does not crop to the figure.

## Copy figure and Save figure removed (1 Dec 2026, 1:27 PM)
"It seems those figure options save and capture aren't necessary." They are in no menu now: not in Layers or Blood (moved out earlier), and not in this menu on Mac or iPad (the Figure group is gone), and not in a talk. Settings > Capture screen stays as it is and covers them. The menu in a talk shows nothing (as before the menu existed). Empty figure on Mac or iPad shows only the Layers row. The code behind them (`figure-image-dom.ts`) stays, unused by any menu. Everything below that mentions a Figure group, Copy figure or Save figure, panel D's Figure rows, or "in a talk" is superseded by this.

## Second look: Measure, Disease, Treat, Go (1 Dec 2026, 2:37 PM, "ok fix the right menu all yes")
He approved all eight recommendations of `/mnt/project-files/reviews/2026-12-01-context-menu-opus/RECS.md`. This section supersedes the Order line under Traits and the "Narrow and Clot keep the mock's chevron" difference. Code: `model.ts` `groupsFor`, `ContextMenu.tsx` `run`.
1. **Measure** replaces Look: the test a clinician uses on the thing. Doppler where the card has it; HVPG on the hepatic veins (RHV, MHV, LHV) and the liver; FibroScan on the liver; Spleen stiffness on the spleen; Endoscopy on the varices; Test in IR on a TIPS or DIPS.
2. Measure rows open today's instrument for that exact thing (Doppler on the vessel pointed at; HVPG is the IR card measuring with the catheter wedged, as a case's Look closer asks it; FibroScan on the liver or on the spleen). They move to the unified instrument card when that plan lands (`reviews/2026-12-01-cards-unify/PLAN.md`).
3. Change is split. **Disease**: Narrow, Clot, Cirrhosis, Fibrosis (the card's sliders). **Treat**: Stent open, Edit stent, Add shunt from here, Band (EVL), Gastric balloon, Esophageal balloon, Occlude or BRTO, Remove (the card's own words; a switch says "on" at the right while it is on).
4. No chevron on Narrow and Clot (a chevron promises a menu of its own; only Layers keeps one). A Disease row opens the card with that slider ready. When the card's flip edit side (D1) lands, it opens on that side.
5. Order: Open card, Measure, Disease, Treat, Go. Look before you touch.
6. Up as well as down. In the lobule every menu ends with "Back to the anatomy"; in the sinusoid, "Back to the lobule". The sinusoid view is never an empty menu: anywhere on it is the lobule's Sinusoid (Open card, Cirrhosis, Fibrosis, Back to the lobule).
7. Organs and varices carry their own card's rows: the liver (HVPG, FibroScan, Cirrhosis, Open the lobule), the spleen (Spleen stiffness, Clot, Go to splenic vein), the varices (Endoscopy, Band, balloons, BRTO, Go to left gastric vein or short gastric veins). A card's links read "Go to …".
8. Empty figure: **Reset the view** first (the same as Fit and the 0 key, eased home), then Layers, then Go. Not in the sinusoid, where Fit is the way back to the lobule and Back to the lobule says it.
- A row is never clipped: a card word longer than 26 characters is said by the card's short word ("BRTO" for "Occlude the gastrorenal shunt (BRTO)").
- Rejected in the same review: adding the wedge pressure to a hepatic vein's head (the approved head stays).

## Traits (the target)
- Ruled list on the app's glass (`glass.css`, `.cm`), 236 px wide, 16 px corners (the card corner, `--r-card`; owner 4 Dec, UI review K-19: it was 10), the card's soft lift as the only shadow. Display face 17 px for the name, 12 px readings under it (value in ink, unit in grey): `16 mmHg · 1.0 L/min · 12 mm`.
- Rows 36 px (mouse) on hairlines, 14 px; small uppercase headings 12 px. Words only: no icons, pills, dots, chips, badges or underlines. The hot row (first row at the start, then the pointer or the arrow keys) is the accent wash (`--accent-soft`).
- Order: Open card (hint "click" on a mouse, no hint on a finger), CHANGE (Narrow ›, Clot ›, Add shunt from here), LOOK (Doppler), GO (Test in IR, Open the lobule). (FIGURE, with Copy figure and Save figure, was removed 1 Dec 1:27 PM.) A group with no rows is not drawn. Rows come only from the card's own verbs (Narrow and Clot where the card has the Stenosis and Thrombus sliders; Add shunt where the vessel can start one; Test in IR on a TIPS or DIPS; Open the lobule on liver vessels and on the liver; in the lobule, Open the sinusoid).
- An organ or a lobule part shows Open card, what it has, and Figure. Empty figure shows Figure and a LAYERS row to the Blood or Layers menu (panel D).
- Touch (panel T): the same list as a sheet at the foot, rows 44 px, name 20 px, grab bar, the sheet's own rise and leave. A long press that lifts without moving opens it; a hold that moves is still the turn, a quick tap still picks.
- Eases: fades in over `--d-small`, out over `--d-flip`; a sheet rises as every phone sheet does. Nothing pops. Nothing is clipped; a menu taller than the room is cut to it and scrolls (a menu, not a card).
- The menu never pans, zooms or turns the figure; it is placed by the pointer inside the room between the top bar and the foot.
- Keys: Esc closes it first, arrows walk the rows, Enter runs the hot one. An outside press closes it.

## Differences from the mock
- Name on the figure and Focus on this vessel rows are left out (above), so the LOOK group holds only Doppler.
- Panel D's "Lobule / Figure view" head names the view that is up (Anatomy, Circuit, Lobule, Sinusoid).
- Narrow and Clot keep the mock's chevron but go to the card's slider; the in-place opening (panel A2) was not picked.

## Rejected
- B's pressure strip in the head, C (tied to the vessel with a red leader), A2's in-place Narrow steps, Hide vessel, Put back, Name on the figure and Focus (not asked for).

## Not built
- Keys Shift-Command-C and Shift-Command-S (RECS Q6, not answered).

## 1 Dec 2026, his "5a" (docs/approved/show-menu.md)
The empty figure's LAYERS group is now titled **Figure**. Its row opens the one Show menu where the device keeps it (the top bar's Show on a Mac or an iPad on its side, the
foot's Figure sheet on a phone), in every view. The row says what Show holds there: "Flow arrows, Collateral routes" (Anatomy, Circuit), "Zones, Lymph, Bile, Stain" (Lobule; "Zones, Lymph, Bile" where the stain pill is up; none in the Sinusoid, 2 Dec).

**1 Dec 2026, 5:52 PM (his ruling on card fonts, docs/approved/type.md: "You can't use AI fonts. Just use the unified font"):** a card's own menu (right-click on the clicked vessel or organ card) names the card in Inter 600, as the card does (`.fcm-name.fcm-card`). The figure's menu (vessels, organs, the lobule, the view) keeps the display face.

## 2 Dec 2026, his "submenus in right click menus don't work": submenus open in place
The Figure row (chevron) used to close the menu and open the Show menu elsewhere (the top bar's popover, or the foot sheet), so nothing opened where he clicked. A chevron now opens its submenu **in place of the list**,
under a Back row (`‹ Figure`), in the float and in the touch sheet alike: click, tap, Enter or the right arrow opens it; the left arrow, Esc or Back goes out (a second Esc puts the menu away). Its rows are the Show rows for
this view and screen (`show-rows.ts`): switches that say "on" or "off", the stain pick where the pill is not up, and nothing else (his 2:56 PM ET: "remove labels and flow arrows"; the Show popover in the top bar keeps its Settings row). A switch or a pick leaves the menu up so several can be changed.
Root: the rule "a chevron is only on a row SUBMENUS can open, with rows to show" (`model.ts` SUBMENUS), pinned in every view, kind and height by `tests/context-menu-submenus.test.ts`. No hover-open: a menu whose list swaps under a moving mouse is worse than one click.

### Submenus never pop (his 2 Dec 2026: "submenus should always be a transition NEVER pop")
The list and the submenu are two panes side by side on one track, both always in the page. Opening slides the track one pane left, Back slides it home (`--d-small`, `--ease-move`); the list glides to the
height of the pane showing (`--d-small`, `--ease`); the pane waiting is `inert` and fades (opacity), so neither ever mounts or unmounts. Reduced motion stops the slide and keeps the cross-fade (4 Dec: the track stays home, the leaving pane fades out over the first half of `--d-small` and the coming one fades in over the second, one pane in its place at a time). Float and touch sheet
are the same code (`ContextMenu.tsx`, `context-menu.css` `.fcm-track`, `.fcm-pane`). Every future submenu (an entry in `SUBMENUS`) gets it. Pinned by `tests/context-menu-submenu-motion.test.ts`. No entry added to `tests/pop-allow.json`.

### A switch is drawn, on and off (his 2 Dec 2026, 2:56 PM ET "off doesn't show", then 3:00 PM "Yeah switch is better")
A row that is a switch (`CmRow.on`: true or false) ends in the **Show menu's own switch** (`.sh-sw`, shell.css, coloured by `data-on` here and by `aria-checked` in Show), drawn on and off, with `role="menuitemcheckbox"` and `aria-checked`.
This relaxes this menu's words-only rule for switch rows only (everything else stays words). One row component draws every switch of the menu: the Figure submenu's Zones, Lymph, Bile (or Collateral routes) and the
Treat group's card switches (Stent open, Gastric and Esophageal balloon; `CmInput.toggles`). Buttons (Band, Occlude, Remove) carry no state. The stain pick marks only the chosen stain "on" (a pick, not a switch).
Pinned by `tests/context-menu-submenus.test.ts`.
