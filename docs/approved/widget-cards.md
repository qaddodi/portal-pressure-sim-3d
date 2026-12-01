# Widget cards (a gallery of instrument cards, two pinned on a Mac)

Approved 1 Dec 2026, 12:22 PM: **"let's build M3/P1"**. Mocks: `/mnt/project-files/mocks/2026-12-01-widget-cards/round-2/M3-mac.png` and `P1-iphone.png` (copies here: `widget-cards-M3.jpg`, `widget-cards-P1.jpg`); round 1 and README beside them.

Owner's words:
- 11:50 AM: "mock it up like a widget menu and we see all the available cards and then pick one (or drag it) and we're able to place it on the left side of the figure and obviously it stays there (and doesn't change the view pan or zoom."
- 12:06 PM: "no need to pin on iphone perhaps, just browse not full screen but like it's a gallery with tabs and swipe to the right to go from card to card? I like W2 kinda it seems good, but also can't have more than 2 pinned cards perhaps also tabbed."

Traits, Mac (M3, built on W2 "Edit the column"):
- Cards in the top bar opens the gallery in the right-hand column (420 px, the panels' standard width): "Add a card", Done, the four group names (Pressure, Look inside, Decide, Course) in the app's one raised control, and the chosen group's cards in one column you scroll, each live for the patient on screen, each with Pin in its head.
- Pin, or drag a card across the figure into the left column. At most **two** pinned, stacked in the left column (340 px cards). With two pinned, Pin swaps the lower one and a drop onto a pinned card swaps that one.
- While the gallery is open the pinned cards are in edit: Remove in each head. With it shut, Edit under the column opens the gallery.
- Pinning, removing and the gallery never pan or zoom the figure: neither the column nor the gallery takes the figure's room (src/ui/widgets/place.ts, `tests/widget-cards.test.ts`).
- The column scrolls as one when the two cards are taller than the room, its foot fading out; a card never scrolls inside.

Traits, iPhone and upright iPad: **Q2 "The card is the sheet"** (picked 1 Dec 1:48 PM on the decision card; mock `/mnt/project-files/mocks/2026-12-01-widget-cards/round-3/Q2*.png`, README beside it). It supersedes P1's foot layout below (P1 built in 2e6c0edc and fad0e3a1).
- His words that led to it (1:42 PM): "The card menu is not opening. Like other menus on phone at least. Also it's wasting space. The cards should look more cards-y?"; "Also need to be able to swipe between cards".
- The card itself rises from the dock as every phone sheet does: one glass, 6 px in from the sides, the sheet's radius, shadow and hairline, the grab bar on its top edge.
- Its head: the group on the left, "1 of 7" on the right. Then the card's name and picture, sized to what it draws (no empty room under the chart). The four groups sit in the raised control at its foot, inside the same glass. No arrows.
- Swipe sideways from anywhere on the card, its chart included, for the card before or after (carrying on into the next group, the tab follows); the arrow keys do the same. Swipe down, Cards again, Esc or a press on the figure closes it.
- Rejected in round 3: Q1 (a sheet holding a card), Q3. 

Superseded (P1, browse only, no pinning):
- The Cards tab opens one card at the foot, over the dock, not a full-screen sheet. Under it the four groups in the raised control and "3 of 9" with arrows; the tabs and count stay put, each card stands on them at its own size; the figure above does not move.
- Swipe sideways (or the arrows) to go card to card; it carries on into the next group and the tab follows. Tap a group to jump. A second tap on Cards, Esc or Done closes it.

The cards (1 Dec 1:51 PM, "more cards to work in?": every card that reads the patient on screen is in, 19):
- Pressure: Pressure along the circuit, HVPG and PPG ladder, Where the blood goes, Where the liver's blood comes from (1 Dec, 2:17 PM), Across the lobule, Pressures over time, HVPG tracing (finished, at the patient's free and wedged pressures). ~~Readouts~~ (removed 2:34 PM).
- Look inside: Stiffness bar, Spleen stiffness (2:17 PM), Abdomen and ascites, Portal vein cross-section, ~~The two walls~~ (removed 2:17 PM), Doppler ultrasound, FibroScan, Endoscopy (the Tests card's own panes).
- Decide: Algorithm path, Can carvedilol be stopped?, Hold or restart carvedilol (2:17 PM), Baveno VIII at a first visit (the Stiffness talk's zones slide with the patient's point), Trials.
- Course: Bedside monitor, Starling forces.
Left on their slides: cards that compare several patients or play a slide's own course (the all-patients table, the plane of a talk's patients, curves, forests, the event graphs). An instrument card puts no device on the figure.

Ruled 1 Dec, 2:17 PM (Mac screenshot):
- "the cards proportions isn't correct, should be wider I believe": every widget card is now a slide card's own width and type on that screen (`src/ui/layout/slide-scale.ts`, the one place the card layer reads too): the pinned column is that width, the gallery is that width plus its 16 px padding, an upright iPad's sheet is that width. The phone keeps Q2's 6 px insets. Before: 340 px cards and phone-stacked type on every screen.
- "two walls should not be a card here, not necessary": The two walls is out of the gallery (it stays on its slides).
- "There are way more cards available I believe still": added the cards that read the patient on screen and were missing: Where the liver's blood comes from (the flows card's inflow view), Spleen stiffness, Can carvedilol be stopped? (Baveno VIII 7.15 to 7.19, reads LSM and SSM), Hold or restart carvedilol (4.6, 4.7, reads the model's blood pressure). 1:55 PM: "Do not drop anything yet. Let me test everything then we talk": nothing else is dropped.
- Still left on slides (they need a slide's own story, not the live patient): the bleed, gastric, ascites, PSVD and PVT paths, the scores card, the TIPS stent card, the pressure plane, the curves, forests and event graphs.

Built-in choices (small, told in the push report): the pinned set is kept on this device and is one set for every patient (each card reads the patient on screen); the pinned cards ease out during a talk and come back after (a left-column card no longer moves them: 2:44 PM ruling below).

Ruled 1 Dec, 2:29 to 2:34 PM (Mac screenshot after e0d6b5ec: "holyshit. insane."; "the proportions SUCK, and the card on the left is weird not really looking like a card/widget"):
- Root cause: e0d6b5ec put each picture in the wide slide card's boxes (`.pz.pz-card.pz-wide`), which size a picture by the window and the deck planner's room. On a 2560 x 1440 Mac the profile's box was 384 px tall round its 251 px chart (the empty band), `.pz:not(.stack):not(.port) .pz-data.has-tool` held the picture to 540 px of a 608 px card (the band on the right), and the ladder's strips are hidden outside a grid's cell on every screen (the blank ladder card, phone too).
- Now: the picture stands in the content-sized boxes (`.pz.stack`) on every screen, the chart's own height is the box's (one source), the picture is the card's full width, the ladder card shows the stations over the patient's line. The card keeps the slide card's width and now wears the slide card's frame on a Mac: its 1 px edge, glass edge and shadow, corner (--r) and padding (--pad-x/y). The column's fade lies under the last card, never on it.
- "the readouts is a test card NOT a widget instrument card that we use in the slide decks; the cards in the widget/cards section are the same ones in slide decks": Readouts is out. Not drawn as a slide draws them yet (listed to him, not removed): Pressures over time and Trials (the Tests card's panes; slides draw TraceCard and TrialCard), HVPG and PPG ladder (one patient's strip; a slide draws six).

Ruled 1 Dec, 2:42 to 2:54 PM (Mac screenshots of b6b0952b):
- "i hate the outline surrounding the cards; they're cards" and "the cards should use the cards glass blur like all menus": no outline on any card (rejected: b6b0952b's 1 px slide-card edge and the earlier .5 px hairline). A pinned card is the menus' glass (glass.css, the one list), their corner (--r-sheet) and their shadow. The column's fade mask made the column a backdrop root, so the pinned glass blurred nothing: the fade is on only while the cards are taller than the room. In the gallery (one glass, as a menu) a card is a faint tile of it, no outline.
- "The widget themselves don't need that many height space and like two lines for title and subtitle wtf": Mac cards pad 10/14/12 px (was the slide card's 29 to 39 px) and have one head line, the card's name with its action; the group line is gone on a Mac (the gallery's tab names it). The phone keeps Q2's head.
- "the liver card or vessel card when we click on it is hiding the cards/widget that's pinned. can't do that; just show it somewhere else": a left-column panel (liver, vessel, a case's stop card) stands beside the pinned column, 12 px to its right (surface/panel-place.ts leftBeside); the pinned cards no longer ease out for it. Rejected: the pinned cards stepping aside (the built-in choice above).
- 2:54 PM, for after the card system is done: "the cards ould all be compacted including the buttons they have tbh".

Rejected: W1 gallery drawer, W3 names list (round 1); M1 one-card-at-a-time gallery, M2 two cards tabbed in one place, P2 strip with the next card in view, P3 stack (round 2). Dropped before he saw them: tile grids, dashed drop slots, a + badge.

Ruled 1 Dec, 2:51 PM (mocks `/mnt/project-files/mocks/2026-12-01-cards-unify/pressure-and-swaps/`, his words "1. P1 yes 2 B2, 3. T1, implement those"):
- **P1, Pressure along the circuit**: the slide's chart is the gallery's one Pressure chart. The moment Compare has pinned is its own dotted earlier line, named on the chart as Compare names it: "Then", or the talk's own name for it (one name per thing, 1 Dec 3:01 PM; the mock said "Snapshot A", the Tests legend's word, which Compare never says). No line key and no readings strip under it. Nothing pinned: the chart as before. Rejected: P2 (a line key under the chart), P3 (key and Tests' three readings).
- **B2, Pressures over time**: the slide's beat card (`BeatCard`), live, HVPG and its word over the beat-by-beat strip and the EKG. No pinned moment on it. Rejected: B1 (the pinned moment drawn as dotted lines). The Tests Over time pane is no longer the card (Tests itself is unchanged).
- **T1, Closest trial** (was "Trials"): the slide's trial card for the one trial closest to the patient on screen, by the Trials list's own sort (`trials-model.ts` closestOf), with whether the patient fits; its name drawn on every screen (`TrialCard compact={false}`). Rejected: T2 (the two closest stacked); dropped before he saw it: T3 (a card per fitting trial).
  The Closest trial card stands at the tallest any trial and any fit line needs on that screen (`tallestTrialH`), so it never grows when another trial becomes closest (1 Dec 3:01 PM).
  With no trial near (a healthy patient) it says "No trial is close to this patient yet" and what would bring one near, centred, at the same height (his words 3:21 PM: "closest trial is just empty; shouldn't be").
- Readings (rec 7): R1, R2 and R3 (slide tiles in one card) rejected: "rethink the entire card; perhaps those readouts should be a section and I pick any card and can pin it as its own tile on the left side". Remock pending.
- **Readings, ruled 1 Dec 3:14 PM** ("1. yes", on `/mnt/project-files/mocks/2026-12-01-cards-unify/pressure-and-swaps/6-readings-grid.png`; his ask 3:03 PM, the tiles on the cards' grid): the gallery head says two words, Cards and Readings, the chosen one darker (never a fifth tab, never underlined). Readings shows every reading (18, in five groups: Pressure, Flow, Consequences, Stiffness, Bedside) as the slide's own tile, live, three to one card's width on a Mac and two on a phone, 12 px apart as the cards are, so a row of tiles lines up with the cards. On a Mac a press pins a reading (dimmed, "Pinned", in the list) or takes it off; pinned tiles stand at the top of the left column, three to a row, over the pinned cards, six at most, on the menus' glass; while the gallery is up each says Remove. On a phone the section is browse only (no pins on a phone). The blood pressure tile leads with the mean and puts the two pressures on its word line ("111/59, normal"): 111/59 does not fit a third of a card. Rejected: option 2 (one line per reading above the cards), A's slim 200 px column (5-readings-section.png).

## The tap-anything card never moves the view (1 Dec, 3:05 PM)
- His words: "don't let the card like liver card or vessel card move/pan the view".
- Rule: the action card (liver, vessel, any part) is a still panel (surface/kinds.ts `still`, takesRoom false). On a Mac or iPad on its side it no longer pushes the figure's room right; on a phone or upright iPad its sheet height is no longer taken off the room's foot. Its box is still published so the names and floating controls step aside. Test: tests/action-card-still.test.ts (12 screens, pinned 0 to 2, beside a right panel, under a case cut).

## Rulings 1 Dec, 3:11 to 3:21 PM
- "whenever we fix a card here, should fix it in slides too": a card fix goes through the one shared code path, slide card and widget alike.
- Endoscopy "lots of wasted space": the widget's disc is the slide card's own size (3e4aa4fb), and where the card is wide enough the words stand beside the disc (see scope-card.md).
- Pinned shadows "weird clipping": the column's scroll box now keeps 24 px each side and 8 px above for the cards' lift (WidgetsUi.tsx LIFT_X, LIFT_TOP); the cards stand where they did.
- "allow me to pin more as long as there is space on the screen vertically": REPLACES Mac M3's "max 2 pinned". Pin adds a card under the others when it stands in what is left of the column's height; when it does not, Pin swaps the lowest card (a drop onto a card swaps that one).
- Pinch on a card zoomed the browser, right-click showed the browser's menu ("annoying", "also bad"): both are blocked everywhere in the app now (shell/no-page-zoom.ts), cards included; typing fields keep their menu.
- "closest trial is just empty; shouldn't be": with no trial near the patient the card says so in one line.
- "height should be at least as much as the readout tile height (that should be our standard minimum height)": every widget card stands at least 140 px tall (layout/card-size.ts CARD_MIN_H, the readings grid tile). Slide data cards are already taller (picture 150 px and up).

## More slide cards in the gallery (1 Dec, 3:28 PM: "there still way more cards btw")
Every slide card kind across the 42 talks was listed against the gallery. Added, live for the patient on screen: **Stiffness and platelets plane** (Look inside; the slide's `plane` card, the patient as the ring on Baveno VIII's plane) and **Child–Pugh and MELD** (Decide; the slide's `scores` card: the model's albumin and ascites, and on its back bilirubin, INR, creatinine, sodium and encephalopathy, each "Not given" until set and then named on the card, never made up). Left on their slides: the story paths he named (bleed, gastric, ascites, PSVD, PVT), the paths that read a slide's case facts and not the model (the stages ladder, preventing rebleeding, recompensation), the curves and the two-readings-over-days cards (each plays its own slide's sweep or days), the event graph, the menu, SAAG, the course, the shift, the forest plot, the summary tables, all-patients and the two walls (several patients or teaching, not this patient).
## The tap-anything card opens in the right column while cards are pinned (1 Dec, Fable rec 1, approved 3:35 PM)
- Rule: on a Mac with widget cards pinned, the liver, vessel or stop card opens in the right column, left of any right panel and the open gallery, not mid-figure beside the pinned cards (surface/panel-place.ts rightBeside, wire.ts). It never covers pinned cards and never moves the view (still panel; tests/action-card-still.test.ts). Replaces the 2:44 PM "beside the pinned column" place (leftBeside). With nothing pinned it keeps its left place.
## Card recs approved 1 Dec, 3:35 PM (RECS /mnt/project-files/reviews/2026-12-01-cards-fable/RECS.md, all at their recommendation)
- Rec 2: a widget card is at most 440 px wide on every screen (widgets/place.ts WIDGET_MAX_W); slide cards keep their width. This is the start of "compact all cards".
- Rec 4: the pinned column and the gallery publish still boxes, so the figure's names and the floating controls keep clear of them; the camera still never moves for a card.
- Rec 17: a pinned card's action in the gallery reads Remove (was the dead word "Pinned").
- Rec 3: the column no longer grows past the screen, as Pin adds a card only when it fits (3:19 PM ruling). It scrolls only when the pins were saved on a taller screen.
