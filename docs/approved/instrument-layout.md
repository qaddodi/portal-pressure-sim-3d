# One instrument layout (the eight Tests panes)

Approved by Mohammad, 3 Dec 2026: option 1, "Build the whole layout" (UI coherence review of 3 Dec, recommendation 6).
Reference pictures: `instrument-layout-mac.jpg` and `instrument-layout-iphone-402.jpg` beside this sheet; full sheets, the Pro Max sheet and the builder in
`/mnt/project-files/reviews/2026-12-03-instrument-anatomy/` (README.md, one-layout-{mac,iphone-402,iphone-440}.png, tools/build.mjs).
Build order: after recommendation 4 (each instrument owns one stylesheet), so the layout lands once per instrument. Not built yet.

## Traits (keep every one)

Every Tests pane is built from these six parts, in this order, and leaves out the parts it does not need:

1. **Head.** What the instrument looks at (its name with a chevron when it can change, as Doppler's vessel) and the pane's views as the one raised control (`Seg`), left-aligned after it; quiet tools (Doppler's ⇅ and sweep) at the right. A pane with one view and nothing to choose has no head.
2. **Screen.** The picture, dark, the card's full width, inner corner 10 px (today's `--r-card`); its own reading stays in its own top line (Doppler's strip, the HVPG monitor's number, FibroScan's kPa, the belly's litres, the scope's grade and red signs).
3. **Figures.** Doppler's approved mock Q rows: a hairline above each row, name left (14 px, 500, third ink), number right (16 px, 600) with a 12 px unit, 24 px rows, two columns, no tiles, no bar. A rating word follows the unit (12 px, 600, in its colour). On a phone a block that carries rating words is one column. A "usual" row is quiet (14 px, 500, third ink).
4. **Settings.** Ruled rows: name (15 px, 500) and a small line (12.5 px, third ink) at the left, the control at the right (stepper of two icon buttons with the value between, `Switch`, text buttons).
5. **Line.** One quiet sentence (13 px, third ink). It steps aside when the card has no room for it, as the pane note does today (`pane-need.ts` resolveNeed).
6. **Action.** At most one primary, at the foot, in the action row (`ui-actions`: at the right on a wide card, the full width in a column 400 px or narrower). A second action is a text button beside it.

Every pane fits its card with no scrolling on a Mac (760 px), an iPhone 18 Pro (581 px Full) and a Pro Max (663 px Full). Readouts and Trials stay declared scrolling lists (`NEEDS` kind `scrolls`).

## Per pane (as mocked)

- **Pressure:** no head; the chart is the screen (its inside belongs to `docs/approved/gut-to-heart.md` and the Tests pressure chart thread); HVPG, PPG, Portal vein, IVC as figures; the note and the Now/Healthy legend as the line.
- **IR:** head Measure | TIPS; the monitor; FHVP, WHVP | HVPG, Usual HVPG; settings row "Watch on the figure" with TIPS, BRTO, PPG by IR as text buttons; the step as the line ("Step 4 of 4 · HVPG = WHVP − FHVP…"); Measure again (or Measure HVPG) the primary.
- **Doppler:** unchanged, mock Q (`docs/approved/doppler-card.md`). It is the template.
- **Endoscopy:** head Esophagus | Stomach; the screen holds the grade (left) and red signs (right) above the disc and the position line under it, as the scope card (`docs/approved/scope-card.md`); disc 300 px on a Mac, 200 px on an iPhone 18 Pro; Diameter, Wall thickness | Bands placed, Cherry spots; Band (EVL) the primary with Measure EUS-PPG a text button beside it.
- **Ascites:** no head; the belly is the screen (litres, grade, daily balance in it); IAP, SAAG | Fluid protein, Fluid albumin; settings rows Serum albumin (stepper), Diuretics (switch, the doses as its line), Volume to drain (stepper), Albumin (switch, the grams as its line); Drain the primary.
- **FibroScan:** head Liver | Spleen; the elastogram; the approved stiffness bar under the screen; no line.
- **Readouts:** no head, no screen; each group's caption, then its readings as one-column figures with the rating word; Work backward from readings (secondary) at the foot.
- **Trials:** head List | Forest; the patient's HVPG, PPG | Varices, Ascites as figures; "Closest to this patient" then each trial as a ruled row (name, comparison, how many key rules met, a chevron); the folded sections as rows with their counts.

## What it replaces or removes (told before the pick)

- The scope disc in the Tests card is 300 px on a Mac (380 before) and 200 px on an iPhone 18 Pro.
- The Ascites pressure dial and its slim IAP bar go; the IAP is one figure row.
- IR's four-step list becomes the line; its filled blue Start and outlined Watch buttons become the ink primary and text buttons.
- EUS-PPG leaves its own row for a text button beside Band.
- `.pressure-switch` / `.ps-btn` in these panes become `Seg` (review recommendation 1).

## Rejected

- Option 2 (head and foot only, the middle of each pane kept) and option 3 (keep today), 3 Dec 2026.

## Built: FibroScan and Trials (3 Dec 2026, with R4 and R5)
- **FibroScan** (`src/ui/tests/fibro/`, `fibro.css`): Liver | Spleen (`Seg`), the elastogram, the stiffness bar straight under it (the view's 8 px gap; its own 10 px margin went, as the mock). No line: the bar's rule-of-five / indeterminate note, the words that stepped aside on a short sheet, is not drawn, so `pane-need.ts` counts the bar without it and nothing steps aside. The empty cut-offs key (`.fs-key`, no rows for either organ) is gone.
- **Trials** (`src/ui/trials/`, `trials.css`): List | Forest (`Seg`); HVPG, PPG | Varices, Ascites as figure rows (`figuresOf` in `trials-model.ts`; a stent reads PSG against its target; one column at 400 px or narrower when a rating word is said); "Closest to this patient", each trial a ruled `Row` (name, the comparison, "N of M key rules met" or why it is here, a chevron that turns as it opens); Also possible, Not this patient, Needs history the model lacks as `Row`s with their counts and a chevron. "Trials for this patient", its head line, the rates on a row and the lifted closest rows are gone. The chips that filter Not this patient are inside its fold (they showed under the shut fold). Still a declared scrolling list.
- Test: `tests/fibro-trials-layout.test.ts` (parts in order, one sheet per instrument naming its prefix, steps from a container query, selectors two levels at most).
