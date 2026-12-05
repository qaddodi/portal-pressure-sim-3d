# Sheet stops and the picture size (4 Dec 2026)

Rulings by Mohammad, 4 Dec 2026, on the bug hunt's sizes rows (`/mnt/project-files/reviews/2026-12-04-bughunt/RECS.md`, S1 to S7).

## Half and Full on every sheet (S1, S2)
- His words: "Half stops 100 px under Full" (first said of the scope and Ascites cards, his pick A; now every sheet).
- Every sheet of words (Treat, Compare, Why, the action card, the case's stop card) stops at Half at least 100 px (`WANT_CLEAR`) under Full, or, where its words fit under that, is one stop at its words' height. They stood 24 px apart and looked the same at Half and Full.
- The share a sheet opens at is held 100 px under Full too (a case's bar shortens the room: a 390 x 844 stood 79 px apart).
- The case's stop card: Half is its words above Look closer; where Look closer is shorter than 100 px, the card is one stop (its whole words at Half).
- A Tests pane's note (the IR line, FibroScan's line, Ascites' small lines) steps aside before the pane lifts Half past 100 px under Full (the IR pane kept its note and stood 51 px under Full on a Pro Max).

## One Half for the Tests sheet (S3)
- His pick, "One Half for the sheet": the Tests sheet on iPhone keeps one Half, the tallest tab's, 100 px under Full, so switching tabs, switching Liver / Spleen or tapping a vessel never resizes the open sheet.
- His pick, "Nothing scrolls, smaller gap": a pane's least alone may lift that one Half past 100 px under Full (never nearer than 24 px), so no pane scrolls on his phones. On the iPhone 18 Pro the IR pane lifts it: every tab's Half is 509 / Full 581 (509 / 533 while a case's bar is up). Rejected: Half 100 px under Full with the IR and Ascites panes scrolling at Half.
- Numbers (Half / Full, no case): iPhone 18 Pro 509 / 581 (words sheets 481 / 581); Pro Max 563 / 663 (case 515 / 615); iPad Air 632 / 732; iPad Pro 13 704 / 847.

## Rows counted as they stand (S7)
- A pane's rows are counted at the touch Seg (`--hit` + 6 = 50 px), not the old 30 px switch and 34 px mode row, so a picture is never under its floor at Half.

## The upright iPad's one column (S5)
- Every sheet on an upright iPad stands in the one 70 % column, Compare and Why included (they stood full width). One token, `--col-inset: 15%` (tokens.css), read by every sheet, card, dock and menu that stood at 15 %.

## A phone held sideways (S6)
- The Tests card beside the figure is 325 px tall on an iPhone 18 Pro and 363 on a Pro Max, under every tall pane's one-column least. HVPG, FibroScan, Scope and Ascites stand in two columns there (the picture at the left; the figures, rows and action at the right), as the Doppler has since 23 Nov; their panes have 12 px padding all round (--sp-3), and each two-column pane carries data-side on its root (pane-need.ts sideFit). The panes take their steps (rows tighten, then notes go) against the card's own height.
- HVPG: the head and Measure across the top, the screen beside the figures, the Watch row across the foot, no line. FibroScan: the head across the top, the map beside the stiffness bar (its line goes). Scope: see below (Band over Measure EUS-PPG, the grade and red signs on two lines).
- Ascites (4 Dec, the coordinator's ask to fix the three open items: nothing scrolls) stands in two columns too: at the left the screen (the belly the size its column leaves, 97 px on the Pro and 118 on the Pro Max, the dial beside it), the three figures in one column and Drain; at the right the four rows at the tap size, each stepper under its name, the rows' small lines aside.
- Scope (same ask: it ran 21 px over on the Pro): the switch over the screen at the left (the screen's gap 4 px), the figures from the top and the two buttons at the foot of the right column. 236 of 245 px on the Pro.
- Nothing scrolls sideways on either phone (tests/sheet-one-half.test.ts S6).
- The view switch (Circuit, Anatomy, Lobule, Sinusoid) lay over the foot of the sideways Tests card: with no card it stands beside the play bar, the pair centred on the screen; with the card up the bar kept that left edge and stopped at the card, so it was squeezed to about 75 px and the switch stood in the card. With the card up the bar now runs from the left edge to the card and the switch stands centred over it (dock-side.generated.css), as on every other screen.
- Checked in one headless batch (his OK, 4 Dec): /mnt/project-files/reviews/2026-12-04-bughunt/sideways/.

## A slide's instrument picture height (S4)
- His pick, "One size rule from height": a slide's instrument picture (Doppler, FibroScan, Ascites) takes its height from the same screen-height table as the data cards' charts (`chartH`, `layout/card-size.ts`), held down by its card's room. The width rule (a third of the screen's width, 150 to 220 px) is gone. The scope keeps its own approved size (`scopeSide`).
- Numbers: iPhone 18 Pro 192 (was 150), Pro Max 210 (150), iPad Air 260 (220), Mac 1440 x 900 243 (220).

Built: `src/ui/surface/sheet-stops.ts` (`sheetStops`), `src/ui/tests/pane-need.ts` (`resolveNeed`, `sheetHalf`, `stepAt`, `SEG_H`), `src/ui/case/StopCard.tsx`, `src/ui/layout/card-size.ts` (`slidePlot`), `src/ui/styles/tokens.css` (`--col-inset`), `src/ui/shell/shell.css`.
Tests: `tests/sheet-one-half.test.ts` (every sheet and size), `tests/sheet-detents.test.ts` with `tests/fixtures/tests-sheet-stops.json`, `tests/sheet-content-fits.test.ts`, `tests/picture-size.test.ts`.

## 4 Dec UI review (reviews/2026-12-04-ui/RECS.md, this sheet's rows)
- Decided under his overnight rule (say the word to undo): L-05 one phone edge, 8 px from the safe inset (`--edge-phone`, `layout/column.ts` PHONE_EDGE) for the dock, every sheet, the action card (was 12), the case sheet and a phone's case card (was 16), the context sheet and the menus as sheets (were 6). L-10 panels and the Tests card on a wide screen stand 12 px under the top bar (`TOP_GAP`, was 4), like every other gap round a panel.
- L-01 a talk's stacked panel (outline, quick check, a visual) starts under the safe top (it stood 8 px from the screen's top, under the island), the pill clearance unchanged.
- L-06 the touch context sheet on an iPad on its side or a sideways phone stands 8 px over the home bar, with no empty band inside.
- L-13 the upright iPad's 70 % column is one number in code (`layout/column.ts` COL_SHARE / COL_INSET), equal to `--col-inset`.
- K-11 a one-stop sheet (Half is Full) takes no grab tap: nothing would move.
- Tests: tests/ui-review-4dec-sheets.test.ts.

## Full fills the sheet on a phone (4 Dec 2026), and every card with room (5 Dec 2026)
- His words (iPhone, Ascites at Full): "When this test card goes from semi to full on phone the top section should scale up to fill as much as possible."
- Where the card has room over the pane's least (`pane-need.ts` `fillsRoom`: a sheet at Full on any device, and every side card), the open pane carries `data-fill`. Ascites: the screen takes the free height and the belly and dial grow in it to the screen's height or the width the centred pair leaves (12 px each side), the pair centred (`abdomen.css`, `abFullBelly`). Model: iPhone 18 Pro belly 123 at Half, 195 at Full; Pro Max 166, 230 (width-bound; the screen keeps the rest). IR: the monitor grows taller. Along the circuit, the Doppler and the scope already flex into Full; FibroScan's map is already at the full width.
- 5 Dec 2026 ("the test card for ascites on Mac the top portion should expand like it is on full test card on phone; there is room"): the rule had been gated to an upright phone at Full, so the Mac's side card left the instrument at its Half size with an empty band under Drain. Root cause: a rule about free room was written for one place. A card's height is the content's only at Half (and Peek shows no body); every other card, a side card (the Mac, an iPad on its side) and a sheet at Full on an iPad too, takes the room, and a belly is capped at 340 px there, not the 250 an iPad-wide card has at Half. Half and a phone on its side (two columns) are unchanged. The belly glides with the sheet's settle as the dial does (a figure, `figure-glide.ts`).
- Test: `tests/tests-full-fill.test.ts`.
