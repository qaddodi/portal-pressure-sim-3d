# Controls inside instrument cards, the probe, and Watch a procedure (approved 1 Dec 2026)

> **Widget cards shelved 1 Dec 2026, 7:44 PM ET** (owner: "Ok let's switch off for now and delete later"; Settings › Diagnostics › Cards, off by default; see `widget-cards.md`). This sheet's widget parts (the card in use putting its device on the figure, controls on widget cards) rest with them; slide cards and Tests are unchanged.

Mohammad, 1 Dec 2026, 2:59 PM: **"1 A1 (think of compacting those buttons into the widget to look good in the future) 2. accept your pick 3. B1 for now"**.
Mocks: `/mnt/project-files/mocks/2026-12-01-cards-unify/controls-and-tests/` (A1-controls-mac.png and -iphone.png, A0-device-*.png, B-ir-cards-*.png; README and builder `src/build.mjs` beside them). Plan: `/mnt/project-files/reviews/2026-12-01-cards-unify/PLAN.md`, steps 5 and 6.
Built: A1 and 2.1 in 58e9618d (FibroScan Organ Liver/Spleen and Endoscopy View on the backs, Measure and Band on the faces, the ascites card's albumin and diuretics on its back); B1 in the commit after it. The Tests menu and its cards are not touched until he is happy with the widgets (his order, 1 Dec 2:38 PM).

## 1. A1: choices on the back, the action on the face
- Each instrument card's face is its slide card. An action you take while watching is a real button at the right of the card's foot line, beside the line's words: HVPG tracing **Measure** (primary; runs the catheter on the figure, the tracing draws as it goes), Endoscopy **Band**. EUS-PPG is not on any scope card (removed 1 Dec 2:23 PM, eccfd614).
- A choice you set goes on the card's back, behind the approved D1 flip button (`card-edit.md`), as ruled rows told by weight: FibroScan **Organ** (Liver, Spleen); Endoscopy **View** (Scope, Wall); Doppler as `card-edit.md`. A card with no choice (HVPG tracing) has no flip button.
- The back is the same box as the face; nothing grows.
- His note for later (not part of this build): "think of compacting those buttons into the widget to look good in the future".
- Differences from the mock: the mock's "Stiffness bar Show/Hide" and "Red signs Show/Hide" rows are left out (hiding a part would change the card's height, as with Doppler's Figures row).

## 2. The device on the figure (2.1, REPLACED 1 Dec by rec 12 below)
- An instrument card puts its device on the figure only while it is the card in use, never while pinned: on a Mac, the gallery card you last worked (pressed a control on, or its action); on a phone, the card the Cards sheet shows. Shutting the gallery, pinning, or swiping to another card fades the device off. One owner for the device (the card in use), claim-safe as `slide-claim.ts`.
- **Rec 12 (his "all yes" on the Fable card review, 1 Dec 3:35 PM; /mnt/project-files/reviews/2026-12-01-cards-fable/RECS.md) replaces 2.1:** the card in use is the card you last pressed, pinned or in the gallery. One at a time; its device fades off when you press another card; a gallery card is let go when the gallery shuts, a pinned one stays in use. ~~The card in use is told by its name's weight (700, the others 600).~~ **Re-ruled 1 Dec (his pick 1 on rec 41, relayed by the coordinator): the card in use keeps weight 600 and the full text colour (`--text`); every other card's name drops to the second text colour (`--text-2`). Nothing changes width, so nothing re-wraps and no card's height changes. 700 is rejected (the type sheet allows 400, 500, 600; the one 700 is the step numeral).**
- The figure never pans or zooms for a card. Accepted consequence: on an iPhone the tall Doppler sheet covers the probe's place, so the probe is out of sight there.

## 3. B1: Watch a procedure ("for now")
- One card, Decide group. Its top keeps a fixed room for the app's one-row step rail (`ProcRow`, `pz-prail`) and the step's line; idle it says to press a procedure. Under it the procedures as ruled rows, each a round play button, its name and one short line: TIPS, TIPS with coils, BRTO, BATO, EUS coils and glue (each only while offered for the patient, as the Watch row today), and PPG by IR last.
- Pressing a row plays it on the figure; the row playing is told by weight. The card never changes size.
- As built (differences from the mock): the rows are the treatments the IR card can play today (TIPS, BRTO, BATO) and PPG by IR; the mock's "TIPS with coils" and "EUS coils and glue" are not IR runs in the app yet. Every row is always listed (one the patient is not offered is quieter, and a press says why) instead of hidden, so the card never changes size. Code `src/ui/widgets/watch.tsx`, words `watch-words.ts`, test `tests/card-watch.test.ts`.

Rejected: A2 (everything on the face), A3 (everything on the back), 2.2 (the Doppler card nudging the figure), B2 (one procedure from a menu).
## 4. TIPS stent test and the ascites card (the plan's "all yes", 1 Dec 2:38 PM, as mocked)
- TIPS stent test, Look inside: the face is the Tests TIPS view's stent drawn to scale with its chart (Pressure | Velocity over it, as the mock) and the T3 row as it reads; the foot line names the stent and patent or no flow. The back: Stent, View (Inside the stent, Tube vs patient, Compare), Shows (Pressure, Velocity). Code `src/ui/widgets/stent.tsx`, test `tests/card-stent.test.ts`.
- Differences from the mock: the card is always in the gallery (the mock offered it only while a stent is in; listing it then would change the gallery list, which the gallery's thread owns); with no stent its room says "No TIPS in this patient. Put one in from Treat, and this card tests it." at the same size. The T3 row is read only on the card (pressing a column there would open its editor under the row and grow the card). Inside and Compare share one room, sized by the taller.
- Ascites and paracentesis: the belly, the tap and Drain on the face; serum albumin and diuretics on the back (58e9618d).

## 5. From the Fable card review (all yes, 1 Dec 3:35 PM)
- Rec 13, no choice twice: the Doppler card's face names its vessel only (Vessel, Display, Window, Flow are on its back); the stent card's Pressure or Velocity is on its face only (no Shows row on the back).
- Rec 23 (stent part): with no stent the card says "No TIPS in this patient." and offers **Place a TIPS**, which opens Treat on its procedures.
- Rec 24: where the back is narrower than 380 px (a 375 px phone), the stent's View words go under the row's name.
- The flipped back stands alone: the face under it is hidden by opacity, which no part of a picture can undo (the TIPS card's Tube vs patient chart stood through the back, e9888ef3).
- Watch a procedure: the play glyph alone, no disc behind it (the mock's round fill was a pill with a fill, G2).
- Watch a procedure on a short phone (his pick 1 of 3, 1 Dec 2026, 6:57 PM ET, "Step line under the rows"): on the phone's upright sheet under 700 px tall the four rows come first and the rail and step line sit under them, so all four rows show without scrolling (at 375 x 667 PPG by IR began 11 px under the fold). Rejected: dropping the rows' descriptions; keeping it as is. Larger phones, the side card, the Mac and slides keep B1's order.

## 6. The foot action as a word (Opus first-principles review rec 78, all yes 1 Dec 2026)
- Option 1 (recommended, approved): the foot action is the accent word at the end of the foot line, in A1's place, same tap size. No filled button inside a card. Measure, Place a TIPS, Band and Drain share one rule (`.wg-actb` and its siblings in `controls.css`): weight 600, the label size, `--accent`, no fill, ring or shadow; disabled reads `--text-3`. The slide's scope card Band goes the same way (`.pz-tool[data-kind="scope"] .btn.endo-band`). Tests' own panes keep their buttons (untouched, his order). Rejected: 2, keep the filled buttons.
- Rec 90: the base `.wg-card` ring was unused (every consumer overrides its shadow) and is gone. The gallery keeps its .5 px hairline: the menus (`.menu`) carry the same ring, so the "take both off if the menus have none" condition is not met. Test `tests/card-foot-words.test.ts`.
