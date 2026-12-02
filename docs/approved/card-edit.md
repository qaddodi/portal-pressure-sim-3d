# Card edit: a flip button turns a card over to its settings (approved 1 Dec 2026)

> **2 Dec 2026:** the widget cards, where these backs first stood, were deleted (owner, 2 Dec: "delete it yes"). The backs live on a slide's data cards only: Doppler, Vessel cross-section, FibroScan and the scope or wall card. The Child–Pugh and MELD, What if, Where the blood goes, Baveno VIII path, TIPS stent and ascites backs went with their cards. What stands below is what is kept.

Mohammad, 1 Dec 2026, after rejecting the first three: **"D1 seems good"**. Reference: `/mnt/project-files/mocks/2026-12-01-card-edit/build2/D1-mac.png` and `D1-iphone.png` (builder `src/build5.mjs` beside them).
His words that set it (1 Dec): "a way to modify the card... like the doppler i should be able to modify what it's showing, just like we modify widgets"; then "the card remains a simple card as always, but there's a little button that makes it flip around to show menu to modify stuff on the card itself, like widgets do".

Traits (keep every one):
- The card stays the plain card it is. A small flip button (a quiet two-arrow glyph, no box) is always in its head, right side, before Pin or Remove; no hover needed. Only a card with a choice has it (`BACKS` in `cards/back/tunes.ts`).
- Pressing it turns the card over on its vertical axis (out 0.62 of the surface time, then in); under Reduce Motion it crossfades. The card's box never changes: the back is laid over the picture's place and the picture stays mounted and the same size under it (hidden, not removed).
- The back is the card's own settings as ruled rows: name left, control right. Doppler: Vessel (the app's own select; the model's one probe, as the card's own menu sets it), Display (the raised control: Spectrum, Color, Variance), Window (the raised control: 3 s, 6 s, 12 s), Flow above the line (Toward, Away, told by weight). The same button turns it back.
- A slide's settings live for that slide only (`talk/slide-tune.ts`); the card's own controls and the back write the same state (`DopplerPane` `tune` / `onTune`).
- No live strip on the back, no side panel, no separate menu.

Differences from the picture (told in the push report): the picture's "Figures: Show/Hide" row is not built (hiding the six figures would change the card's height, which a card never does); the back keeps four rows, spread over the picture's place.

Rejected (never rebuild): A "The card turns over" with a live trace strip, an Edit word in the head and Done; B an Edit panel beside the figure; C a menu of the card's choices; D2 the flip button at the foot line.
Tests: `tests/card-flip.test.ts`. Code: `src/ui/cards/back/Flip.tsx`, `flip.css`.

## The vessel cross-section card's back (1 Dec 2026, directive)
Mohammad, 1 Dec: "also i should be able to choose which vessel i'm looking at perhaps in this card as a setting from the back of it". Built as the Doppler's D1: the same flip button and turn, the card's box never changes.
- Back: one ruled row, Vessel, the app's own select over the vessels the Doppler probe can sample (the portal tree, hepatic veins, IVC, arteries, TIPS, DIPS, collaterals), named as the model names them. The main portal vein until chosen.
- The card is now called "Vessel cross-section" (it was "Portal vein cross-section"); the picture already names its vessel inside. The drawing of the clot fill is the "portal vein clot fill glitch" thread's, untouched here.

## The same backs on a slide's data cards (1 Dec 2026, his standing rule: "whenever we fix a card here, should fix it in slides too")
- A slide's Doppler, Vessel cross-section, FibroScan and scope or wall card has the flip button (top right of the picture's box) and its back (`ui/talk/SlideFlip.tsx`; the backs are `cards/back/Flip.tsx`'s). The card's box never changes: the back is laid over the picture's place and the picture stays under it.
- A slide's own state wins: a back starts from what the slide says (its vessel, organ, view) and what it sets lives for that slide only (`talk/slide-tune.ts`), gone when the slide is left. Doppler's Vessel is the model's one probe, as the card's own menu sets it; the slide sets it again when it is shown.
- The ascites card has no back: its two rows (serum albumin, diuretics) are on its face. No button on paper (the notes).

## Fable review, 1 Dec 2026 (Mohammad: all recs approved, "Everything")
- 10: the flip turns the whole card (head, name and picture), as D1 shows, on a slide card (`rotate: y` on the card's element, Web Animations; Reduce Motion fades). The back says "Settings for this card" under the name (D1's line). Neither was listed as a difference before; both now match D1.
- 14: one Vessel row for the Doppler and the cross-section backs (`VesselMenu.tsx`): the vessel's full name, grouped (Portal, Hepatic veins and IVC, Arteries, Shunts and collaterals), in a glass menu over the card.
- 15: the rows stand in the middle of the back's room.
- 16: the flip glyph is 24 px on touch, and its hover title is "Card settings".
- 26: on a slide a back's choice lasts for that slide only and is never kept (`talk/slide-tune.ts`); the printed notes skip the button, and the presenter view does not draw data cards.

## Fable review two, 1 Dec 2026 (recs 57, 58, 59; fixes to the sheet's own rules)
- 57: a slide card's flip button shows only where that slide's own tool offers the choice (`slideOffers` in `talk/slide-tune.ts`). Doppler: every slide but the EUS one. Cross-section: unless the slide names its place (`name`, `site`) or its before (`was`). FibroScan: only where the tiles name both the liver's and the spleen's stiffness. Scope and wall: none (each has its own slide). A back starts from what the slide shows, Doppler's display included; the Doppler back's Vessel moves the model's one probe, and it goes back to the slide's own vessel when the slide is left.
- 59: the Vessel menu closes on scroll or resize, takes the focus and the arrow, Home and End keys, and keeps a crisp edge (the 28 px fade is gone).

**1 Dec 2026, 6:10 PM (his "the readings versus cards thing doesn't even look like a button", applied to the backs):** on a Mac the Doppler back's Display and Window now wear the raised control this sheet names (before, the Mac's lifted Tests rule drew them as plain words); each half is its words' width and the chosen half glides. The words rows (Flow above the line, Organ, View, the labs) keep the words control, as approved.
