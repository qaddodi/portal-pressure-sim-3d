# Controls inside instrument cards, the probe, and Watch a procedure (approved 1 Dec 2026)

Mohammad, 1 Dec 2026, 2:59 PM: **"1 A1 (think of compacting those buttons into the widget to look good in the future) 2. accept your pick 3. B1 for now"**.
Mocks: `/mnt/project-files/mocks/2026-12-01-cards-unify/controls-and-tests/` (A1-controls-mac.png and -iphone.png, A0-device-*.png, B-ir-cards-*.png; README and builder `src/build.mjs` beside them). Plan: `/mnt/project-files/reviews/2026-12-01-cards-unify/PLAN.md`, steps 5 and 6.
Built: A1 and 2.1 in 58e9618d (FibroScan Organ Liver/Spleen and Endoscopy View on the backs, Measure and Band on the faces, the ascites card's albumin and diuretics on its back); B1 in the commit after it. The Tests menu and its cards are not touched until he is happy with the widgets (his order, 1 Dec 2:38 PM).

## 1. A1: choices on the back, the action on the face
- Each instrument card's face is its slide card. An action you take while watching is a real button at the right of the card's foot line, beside the line's words: HVPG tracing **Measure** (primary; runs the catheter on the figure, the tracing draws as it goes), Endoscopy **Band**. EUS-PPG is not on any scope card (removed 1 Dec 2:23 PM, eccfd614).
- A choice you set goes on the card's back, behind the approved D1 flip button (`card-edit.md`), as ruled rows told by weight: FibroScan **Organ** (Liver, Spleen); Endoscopy **View** (Scope, Wall); Doppler as `card-edit.md`. A card with no choice (HVPG tracing) has no flip button.
- The back is the same box as the face; nothing grows.
- His note for later (not part of this build): "think of compacting those buttons into the widget to look good in the future".
- Differences from the mock: the mock's "Stiffness bar Show/Hide" and "Red signs Show/Hide" rows are left out (hiding a part would change the card's height, as with Doppler's Figures row).

## 2. The device on the figure (accepted: 2.1)
- An instrument card puts its device on the figure only while it is the card in use, never while pinned: on a Mac, the gallery card you last worked (pressed a control on, or its action); on a phone, the card the Cards sheet shows. Shutting the gallery, pinning, or swiping to another card fades the device off. One owner for the device (the card in use), claim-safe as `slide-claim.ts`.
- The figure never pans or zooms for a card. Accepted consequence: on an iPhone the tall Doppler sheet covers the probe's place, so the probe is out of sight there.

## 3. B1: Watch a procedure ("for now")
- One card, Decide group. Its top keeps a fixed room for the app's one-row step rail (`ProcRow`, `pz-prail`) and the step's line; idle it says to press a procedure. Under it the procedures as ruled rows, each a round play button, its name and one short line: TIPS, TIPS with coils, BRTO, BATO, EUS coils and glue (each only while offered for the patient, as the Watch row today), and PPG by IR last.
- Pressing a row plays it on the figure; the row playing is told by weight. The card never changes size.
- As built (differences from the mock): the rows are the treatments the IR card can play today (TIPS, BRTO, BATO) and PPG by IR; the mock's "TIPS with coils" and "EUS coils and glue" are not IR runs in the app yet. Every row is always listed (one the patient is not offered is quieter, and a press says why) instead of hidden, so the card never changes size. Code `src/ui/widgets/watch.tsx`, words `watch-words.ts`, test `tests/card-watch.test.ts`.

Rejected: A2 (everything on the face), A3 (everything on the back), 2.2 (the Doppler card nudging the figure), B2 (one procedure from a menu).
Not yet ruled: TIPS stent test card (face = today's stent view and T3 row; back = stent, view, Pressure or Velocity) and Ascites and paracentesis as a widget (Drain on the face; serum albumin and diuretics on the back).
