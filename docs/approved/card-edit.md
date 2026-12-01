# Card edit: a flip button turns a card over to its settings (approved 1 Dec 2026)

Mohammad, 1 Dec 2026, after rejecting the first three: **"D1 seems good"**. Reference: `/mnt/project-files/mocks/2026-12-01-card-edit/build2/D1-mac.png` and `D1-iphone.png` (builder `src/build5.mjs` beside them).
His words that set it (1 Dec): "a way to modify the card... like the doppler i should be able to modify what it's showing, just like we modify widgets"; then "the card remains a simple card as always, but there's a little button that makes it flip around to show menu to modify stuff on the card itself, like widgets do".

Traits (keep every one):
- The card stays the plain card it is. A small flip button (a quiet two-arrow glyph, no box) is always in its head, right side, before Pin or Remove; no hover needed. Only a card with a choice has it (`HAS_BACK` in `catalogue-list.ts`; today the Doppler card).
- Pressing it turns the card over on its vertical axis (out 0.62 of the surface time, then in); under Reduce Motion it crossfades. The card's box never changes: the back is laid over the picture's place and the picture stays mounted and the same size under it (hidden, not removed).
- The back is the card's own settings as ruled rows: name left, control right. Doppler: Vessel (the app's own select; the model's one probe, as the card's own menu sets it), Display (the raised control: Spectrum, Color, Variance), Window (the raised control: 3 s, 6 s, 12 s), Flow above the line (Toward, Away, told by weight). The same button turns it back.
- Settings are kept with the card on this device (`tune` in `widgets/store.ts`); the card's own controls and the back write the same state (`DopplerPane` `tune` / `onTune`).
- No live strip on the back, no side panel, no separate menu.

Differences from the picture (told in the push report): the picture's "Figures: Show/Hide" row is not built (hiding the six figures would change the card's height, which a card never does); the back keeps four rows, spread over the picture's place.

Rejected (never rebuild): A "The card turns over" with a live trace strip, an Edit word in the head and Done; B an Edit panel beside the figure; C a menu of the card's choices; D2 the flip button at the foot line.
Tests: `tests/card-flip.test.ts`. Code: `src/ui/widgets/Flip.tsx`, `flip.css`.

## The vessel cross-section card's back (1 Dec 2026, directive)
Mohammad, 1 Dec: "also i should be able to choose which vessel i'm looking at perhaps in this card as a setting from the back of it". Built as the Doppler's D1: the same flip button and turn, the card's box never changes.
- Back: one ruled row, Vessel, the app's own select over the vessels the Doppler probe can sample (the portal tree, hepatic veins, IVC, arteries, TIPS, DIPS, collaterals), named as the model names them. Kept with the card (`tune.lumen.vessel`); the main portal vein until chosen.
- The card is now called "Vessel cross-section" (it was "Portal vein cross-section"); the picture already names its vessel inside. The drawing of the clot fill is the "portal vein clot fill glitch" thread's, untouched here.
