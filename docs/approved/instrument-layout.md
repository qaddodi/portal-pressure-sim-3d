# One instrument layout (the eight Tests panes)

Approved by Mohammad, 3 Dec 2026: option 1, "Build the whole layout" (UI coherence review of 3 Dec, recommendation 6).
Reference pictures: `instrument-layout-mac.jpg` and `instrument-layout-iphone-402.jpg` beside this sheet; full sheets, the Pro Max sheet and the builder in
`/mnt/project-files/reviews/2026-12-03-instrument-anatomy/` (README.md, one-layout-{mac,iphone-402,iphone-440}.png, tools/build.mjs).
Build order: after recommendation 4 (each instrument owns one stylesheet), so the layout lands once per instrument. Built so far: Endoscopy, IR and Readouts (3 Dec 2026, below); the others are in their own threads.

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
- **Endoscopy:** head Esophagus | Stomach; the screen holds the grade (left) and red signs (right) above the disc and the position line under it, as the scope card (`docs/approved/scope-card.md`); the disc as big as the pane leaves it (Mohammad, 3 Dec 2026, below; the mock had 300 px on a Mac, 200 on an iPhone 18 Pro); Diameter, Wall thickness | Bands placed, Cherry spots; Band (EVL) the primary with Measure EUS-PPG a text button beside it.
- **Ascites:** no head; the belly is the screen (litres, grade, daily balance in it); IAP, SAAG | Fluid protein, Fluid albumin; settings rows Serum albumin (stepper), Diuretics (switch, the doses as its line), Volume to drain (stepper), Albumin (switch, the grams as its line); Drain the primary.
- **FibroScan:** head Liver | Spleen; the elastogram; the approved stiffness bar under the screen; the bar's note (the rule of five, or the 15 to 25 kPa note) as the line. Mohammad's pick, 3 Dec 2026: FibroScan keeps its notes as the pane's line (the mock had "no line").
- **Readouts:** no head, no screen; each group's caption, then its readings as one-column figures with the rating word; Work backward from readings (secondary) at the foot.
- **Trials:** head List | Forest; the patient's HVPG, PPG | Varices, Ascites as figures; "Closest to this patient" then each trial as a ruled row (name, comparison, how many key rules met, a chevron); the folded sections as rows with their counts.

### Endoscopy, as built (3 Dec 2026)
- Code: `EndoPane` (head: `Seg` of Esophagus | Stomach), `ScopeView` and `GastricView` (body: `.endo-screen` with `.endo-top` grade | red signs, `.endo-disc`, `.endo-pos`; `Figures` from `endo/parts.tsx`; `ActionRow` with `EusButton`, a `Button kind="text"`, before the `Button kind="primary"`). The stomach keeps the same parts with Sarin type | Red spots in the second column and Glue the primary.
- The disc is `min(the screen's width, the views' height less the screen's words, head, figures and action)`, never under 100 px (`SCOPE_MIN`). (Until 3 Dec 2026 it was capped at 300 px on an instrument 440 px or wider and 200 px below; see the ruling below.)
- `NEEDS.endoscopy` is head 62 + screen words 68 + disc 100 + figures 48 + action 44 + two part gaps (424 with the pane padding); Half is not grown on a 390, 402 or 440 phone. The one declared scroll is the stop sheet on a 375 x 667 phone (`tests/sheet-content-fits.test.ts`).
- Tests: `tests/endo-own-look.test.ts` (parts in this order, the one sheet), `tests/b11-takeover.test.ts` (EUS-PPG beside the primary).

## What it replaces or removes (told before the pick)

- The scope disc in the Tests card is 300 px on a Mac (380 before) and 200 px on an iPhone 18 Pro.
- The Ascites pressure dial and its slim IAP bar go; the IAP is one figure row.
- IR's four-step list becomes the line; its filled blue Start and outlined Watch buttons become the ink primary and text buttons.
- EUS-PPG leaves its own row for a text button beside Band.
- `.pressure-switch` / `.ps-btn` in these panes become `Seg` (review recommendation 1).

## Built (3 Dec 2026)

- **IR** (`src/ui/tests/ir/IrPane.tsx`, `measure-view.ts`, `ir.css`): head Measure | TIPS (the shared `Seg`); the monitor as the screen, the card's full width at the tracing's shape (9:4), giving height back to the rows down to 120 px on a short sheet; FHVP, WHVP | HVPG (its rating word in its colour), Usual HVPG (quiet), one column on a card 420 px or narrower; the settings row "Watch on the figure" with TIPS, BRTO (BATO with gastric varices) and PPG by IR as text buttons; the step as the line ("Step 3 of 4 · …"; the idle words, a treatment's step or the PPG by IR's formula otherwise), aside where the sheet has no room; Measure HVPG / Measure again the ink primary at the foot. A stented patient reads PSG and its target in the figures. The four-step list, the filled Start and the outlined Watch buttons are gone.
- **Readouts** (`src/ui/tests/ReadoutsPane.tsx`, `readouts/readouts.css`): each group's caption, then its readings as one column of ruled rows (name; number, unit and rating word in its colour, or the change from a pinned moment); Work backward from readings (secondary) in the action row at the foot. The tiles, bars, trend arrows and the "Have a patient's numbers?" caption are gone. Still a declared scrolling list.
- **Held by the rules around the sheet:** a Readouts row is a button (tap for Why?), so it is the tap size (`--hit`: 36 px with a mouse, 44 on touch), not the mock's 24 px. Type is the instrument's three steps (reading 16, label 14, caption 12; 14 and 12 under 300 px), so the settings row's name is 14 (mock 15) and IR's line 12 (mock 13). The settings row is `--hit` + 8.
- **Fit (`pane-need.ts` NEEDS hvpg):** the iPhone 18 Pro (581) and Pro Max (663) hold IR at Half and Full in every phase of a case; the line steps aside on the Pro and stays on the Pro Max, as mocked. A 375 x 667 phone, and the older 390 and 393 px phones while a case's bar is up, cannot hold it: there it keeps its least and scrolls in the card (`tests/sheet-content-fits.test.ts` SCROLLS). Tests: `tests/instrument-own-sheet.test.ts`.

## Rejected

- Option 2 (head and foot only, the middle of each pane kept) and option 3 (keep today), 3 Dec 2026.

## Built: Ascites (3 Dec 2026)
- `src/ui/tests/abdomen/AbdomenPane.tsx` and its one sheet `abdomen.css`: the belly on the screen (its litres, grade and balance in it, the type in the belly's own width units, the sizes a slide's card already had), IAP, SAAG | Fluid protein, Fluid albumin as figures, the four settings rows (steppers of two icon `Button`s with the value between, `Switch` rows), Drain the one primary in `ActionRow`. The dial (and `dialFrame`) and the slim IAP bar are gone.
- Sizes: three steps from the root's width (`@container ab`): 16 / 14 / 12 px (reading, label, caption) to 639 px, 18 / 16 / 13 from 640 (an upright iPad). The belly is as large as the card's height leaves it, 96 px at least, at most 170 on the side card (124 on a phone, 200 on an iPad's sheet).
- Differences from the picture (one step each): setting names 14 px (sheet 15) and their small line 12 px (sheet 12.5), so the pane has three steps; the IAP's rating word ("High", "Very high") shows only from 12 mmHg, and the block stays two columns on a phone (the words are short and one column would not fit the Pro's 581 px).
- Room: 525 px with the card's head at the belly's floor on a phone (`pane-need.ts` NEEDS abdomen); 550 on an upright iPad's sheet, whose wider steps (the screen's 16 px, rows of --hit + 10) Half grows to hold (820x1180: 531 to 550). Full holds it on every phone (Pro 581, Pro Max 663) and a Mac's card (760); an iPad on its side holds it in its 638 px card.
- **Short sheets (other screens, 3 Dec 2026).** Where Half's cap is under the least, the sheet's own steps, in `resolveNeed`'s order: the rows stand at the tap size and the parts 8 px apart (`tight`, 495 px), then the rows' small lines (the diuretic doses, the albumin grams) ease aside (`noteAside`, 482 px); the pane's root carries `data-fit="tight" | "aside"` and its sheet sets the same sums into the belly's room. The belly's floor, the figures, the rows and the type never give way. So while a case's bar is up the iPhone 18 Pro holds it at Half tightened with its lines (cap 509), the Pro Max as built, and the 390 and 393 px phones at Half and Full with the lines aside. Only a 375x667 keeps its least (404 px body) and scrolls (`tests/sheet-content-fits.test.ts` SCROLLS, `tests/fixtures/tests-sheet-stops.json`), and a phone on its side (a 346 to 384 px side card) scrolls in its card as every pane does there.
- A slide's data card shows the screen alone, as before (the belly at the size the card hands it, the paracentesis lines under it at the card's own caption and label sizes (`--pz-tool-cap` / `--pz-tool-lab`, the 2D `--fs-12` / `--fs-14` of `.pz-tool`), the sizes they had before the layout).
- Tests: `tests/abdomen-own-look.test.ts` (one sheet names the prefix, selectors two deep and no host, steps by the root's container query, the parts in order, the fit), `tests/b11-abdomen.test.ts`.

## Built: FibroScan and Trials (3 Dec 2026, with R4 and R5)
- **FibroScan** (`src/ui/tests/fibro/`, `fibro.css`): Liver | Spleen (`Seg`), the elastogram, the stiffness bar straight under it (the view's 8 px gap; its own 10 px margin went, as the mock). The empty cut-offs key (`.fs-key`, no rows for either organ) is gone.
- **FibroScan's line** (Mohammad, 3 Dec 2026: FibroScan keeps its notes as the pane's line): the bar's note, in the same words, typed once (`stiffNote` in `charts/stiff/model.ts`: the rule of five, the 15 to 25 kPa note, the 100 Hz probe's, the congested and vascular notes), set under the bar as `.fibroscan-line`, 13 px, 400, third ink, line height 1.45 (the bar no longer draws it). It steps aside where the sheet has no room (`pane-need.ts` resolveNeed, `fibroLineH`): aside on a 375 x 667 phone (the liver's with or without a case's bar, the spleen's while the bar is up); kept on a 390 x 844, the iPhone 18 Pro and Pro Max (Half and Full) and a Mac's side card (760). A slide's card has no line, as before. Event rates stay dropped from Trials. Tests: `tests/fibro-trials-layout.test.ts`, `tests/sheet-content-fits.test.ts`, `tests/fixtures/tests-sheet-stops.json` (the FibroScan rows: Half grows to 443 on a 390 x 844 with a case's bar, 426 for the spleen on a 375 x 667).
- **Trials** (`src/ui/trials/`, `trials.css`): List | Forest (`Seg`); HVPG, PPG | Varices, Ascites as figure rows (`figuresOf` in `trials-model.ts`; a stent reads PSG against its target; one column at 400 px or narrower when a rating word is said); "Closest to this patient", each trial a ruled `Row` (name, the comparison, "N of M key rules met" or why it is here, a chevron that turns as it opens); Also possible, Not this patient, Needs history the model lacks as `Row`s with their counts and a chevron. "Trials for this patient", its head line, the rates on a row and the lifted closest rows are gone. The chips that filter Not this patient are inside its fold (they showed under the shut fold). Still a declared scrolling list.
- Test: `tests/fibro-trials-layout.test.ts` (parts in order, one sheet per instrument naming its prefix, steps from a container query, selectors two levels at most).

## Ruling: a really big scope, shown at once (3 Dec 2026)
- Mohammad, 3 Dec 2026, 5:46 PM: "the scope card should be really big scope" and "no need to wait for scope to be in position to render the image".
- **Big:** the Tests card's disc (the esophagus and the stomach alike) has no cap: it takes the screen's full width and all the height the head, the screen's two word lines, the figures and the action leave (`endo.css` `.endo-screen > .endo-disc`). The sheet's stops are unchanged. Sizes before → after: a Mac's side card (1440 x 900) 300 → about 410 px; an iPad's sheet at Full 300 → about 410; an iPhone 18 Pro Max at Full 200 → about 340; an iPhone 18 Pro at Full 200 → about 255. At Half the phones keep the room they had (about 130 on the Pro, 170 on the Pro Max): the sheet's Half was not grown.
- **At once:** the round picture is drawn as soon as the view opens. The loader that lay over it while the figure's scope travelled ("Positioning the scope", owner 2 Dec 2026, `EndoWait.tsx`) is deleted, with the card's record of where the scope stands (`useScope.placed`) and the layer's `publishPlace`. The figure's scope still travels and the figure still pans to the J. Test: `tests/endo-no-wait.test.ts`.
- Replaces: the 300 / 200 px disc of the layout mock and the 2 Dec loader.

