# Context menu (right-click, long press)

Approved 1 Dec 2026, 11:54 AM, by Mohammad: "1A, 2. yes, 4 nah". Spec: `/mnt/project-files/reviews/2026-12-01-context-menu/RECS.md` (rulings at its foot) and `menu-mocks.png`, panels A (list), T (touch) and D (empty figure). Built from the mock's own CSS (`mock/index.html`) in `src/ui/shell/context-menu/`.

## What he picked, in his words
- 1A: design A, the ruled list. The pressure strip of B was not named, so it is not in the build; the head is A's name and one readings line.
- 2 yes: right-click opens the menu. "Open card" is its first row. A left click still opens the card, as before.
- 4 nah: no preset Narrow steps (None, 25, 50, 75, 90 %). Narrow and Clot open the card on that slider.
- 3 and 5: he did not follow them; the thread decided: leave out Name on the figure and Focus (nobody asked), and a long press that lifts without moving opens the same list as a sheet at the foot.
- Copy figure and Save figure do not belong in Layers (his ask, 1 Dec): they live in the menu's Figure group, in every lens, view and device size.

## Phone: no menu (1 Dec 2026, 1:24 PM, "Skip menu on phone")
His iPhone screenshot showed the foot sheet sitting over the view switcher, and he chose to skip the menu on a phone. On a phone (`phone-portrait`, `phone-landscape`) a long press that lifts, or a tap, opens the card of what is under the finger straight away, as before the menu existed; no menu shows. Mac and iPad keep the menu (the touch sheet below, and the float menu on an iPad on its side). The iPad in portrait uses the same thumb dock as a phone; the sheet there rests above the dock and its view switch (59a29293), so it cannot cover the switcher. Copy figure and Save figure stay off phones (1 Dec 1:27 PM): Settings > Capture screen already saves a picture of the whole screen on a phone (the figure with its cards and labels, handed to the share sheet: Save Image, Messages, Mail, Files; `src/ui/capture/capture.ts`). It is the phone's one way to a picture; it does not copy to the clipboard and does not crop to the figure.

## Copy figure and Save figure removed (1 Dec 2026, 1:27 PM)
"It seems those figure options save and capture aren't necessary." They are in no menu now: not in Layers or Blood (moved out earlier), and not in this menu on Mac or iPad (the Figure group is gone), and not in a talk. Settings > Capture screen stays as it is and covers them. The menu in a talk shows nothing (as before the menu existed). Empty figure on Mac or iPad shows only the Layers row. The code behind them (`figure-image-dom.ts`) stays, unused by any menu. Everything below that mentions a Figure group, Copy figure or Save figure, panel D's Figure rows, or "in a talk" is superseded by this.

## Traits (the target)
- Ruled list on the app's glass (`glass.css`, `.cm`), 236 px wide, 10 px corners, the card's soft lift as the only shadow. Display face 17 px for the name, 12 px readings under it (value in ink, unit in grey): `16 mmHg · 1.0 L/min · 12 mm`.
- Rows 36 px (mouse) on hairlines, 14 px; small uppercase headings 12 px. Words only: no icons, pills, dots, chips, badges or underlines. The hot row (first row at the start, then the pointer or the arrow keys) is the accent wash (`--accent-soft`).
- Order: Open card (hint "click" on a mouse, no hint on a finger), CHANGE (Narrow ›, Clot ›, Add shunt from here), LOOK (Doppler), GO (Test in IR, Open the lobule), FIGURE (Copy figure, Save figure). A group with no rows is not drawn. Rows come only from the card's own verbs (Narrow and Clot where the card has the Stenosis and Thrombus sliders; Add shunt where the vessel can start one; Test in IR on a TIPS or DIPS; Open the lobule on liver vessels and on the liver; in the lobule, Open the sinusoid).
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
