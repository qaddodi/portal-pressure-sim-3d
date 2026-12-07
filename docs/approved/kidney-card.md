# Kidney test card (Tests > Kidney)

Approved by Mohammad, 7 Dec 2026: round 2 pick 1 "Who carries the salt out" (3:45 PM ET), then round 3 option B, "B is good as long as it fits the theme and good icon for it and placement. Do it" (4:11 PM ET).
Reference picture: `kidney-card-mock-b.png` beside this sheet (Fluid view; the Sodium view is round 2 mock 1 in `/mnt/project-files/mocks/kidney-test-card/round-2/1-who-carries-the-salt.png`, words as round 3).
Mocks and their drawing script: `/mnt/project-files/mocks/kidney-test-card/` (round-2, round-3).

## Traits (keep every one)
- One Tests pane, the instrument layout's parts in order: head (Sodium | Fluid, the one raised control), screen on the card's inner panel (as Ascites' belly), figures as ruled rows, Diuretics as the one settings row, one line.
- **Sodium view.** Screen: "Urine sodium" with its number (mmol/day) on the top line; one bar on a 0 to 100 mmol/day scale: the kidney's own (ink), the diuretic's (the light tone), what is retained as a dashed rest up to the balance line; "Balance 78" over the line; "Kidney 11", "Diuretic 67", "Retained 67" under it; one sentence ("The diuretic accounts for 86%." / "Without the diuretic, the kidney retains sodium." / "The kidney keeps balance on its own."). Figures: Renin × normal, Above dry weight L, Ascites L, Sodium intake mmol/day.
- **Fluid view.** Screen: "Fluid balance" with the net L/day on the top line; In and Out bars on one 0 to 0.7 L/day scale (Out: urine, then insensible and stool), their labels under Out; a rule, then "Above dry weight +7.4 L" and one split bar, Plasma | Interstitial | Ascites, named under it. Figures: Plasma volume, Interstitial, Ascites, Renin.
- Diuretics row: the Ascites card's same switch and words (`DIURETICS_PANE`), so the two cards are one switch.
- Line: "Isotonic fluid; no free water, GFR or creatinine." (the mock said "Fluids are isotonic; no free water, GFR or creatinine in the model.", two lines on a phone)
- US physician words (his ruling, 7 Dec: "fluid kept seems like not physician talk"): Retained, Balance, Above dry weight, Plasma volume, Interstitial, × normal.
- No rating words or colours: no guideline cut-off exists for these numbers (kidney-cuts.js). Ink tones only; the pressure colours are not used.
- Both views stand in one cell: the card is the taller view's height from the first frame; a view change is a crossfade. The bars' parts glide when the numbers change.
- Tab: "Kidney", after Ascites, with the kidney icon (the kidney and its ureter leaving the hilum, `icon-paths.ts` `kidney`).
- One source: every number is the engine's `metrics.kidney` (hales `kidney.js` kidneyRead: the disease clock's day, never the bedside instant), and the Ascites row is the Ascites card's litres.

## His rulings after the build
- 7 Dec 2026, 6:21 PM ET, "Do your recs" (on the two numbered suggestions after his iPhone screenshot of the Fluid view):
  1. The split under "Above dry weight" carries its numbers in its names (Plasma +0.7, Interstitial +4.0, Ascites 2.7); the Fluid view's Plasma volume, Interstitial and Ascites rows are gone (they repeated the split). The Fluid view's figures are Renin alone. The card's height is unchanged (the Sodium view sets it).
  2. Under Out, "Urine" and "Insensible and stool" each sit under their own part of the bar.

## Differences from the mock (told in the push report)
- The figure rows are the app's 24 px rows (the mock drew 30).
- The bars' corners are the app's 6 px control corner (the mock drew 3 px); the split bar under "Above dry weight" has square ends, as the Legend's key.
- The Diuretics row is the surface's one Row (surface/Row.tsx) ruled like the figures, the same name, doses and switch as the mock.
- The line reads "Isotonic fluid; no free water, GFR or creatinine." (one line on the phone; the mock's longer sentence took two).
- The sodium bar's labels sit at its two ends and under the balance mark rather than centred on each part.

## Rejected
- Round 1 (sodium balance in/out, where the fluid sits, three views with a renin scale): superseded by first principles; its "untreated 12 mmol/day" was the moment after switching diuretics off, mislabelled.
- "Fluid kept" as a label (not physician talk).
- Round 3 A (both screens stacked on one card): crowds the rows on an iPhone 18 Pro.
