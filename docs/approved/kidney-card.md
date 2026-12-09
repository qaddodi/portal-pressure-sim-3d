# Kidney test card (Tests > Kidney)

## CURRENT SPEC: round 19 picks Blood B, Sodium A, Fluid B (Mohammad, 9 Dec 2026, 8:35 AM ET: "blood: B / sodium: A / fluid: B")
His ask (9 Dec 2026, 8:13 AM ET): "should be better, more prominent, easier to read, bigger font/emphasized stuff need to be emphasized, and as beautiful if not more beautiful and minimal".
Reference picture beside this sheet: `kidney-card-r19.png` (iPhone 18 Pro Max; top row his screenshot's numbers, bottom row the same patient three days off diuretics). Mocks, scripts and the
rejected options: `/mnt/project-files/kidney-card-mocks-9dec/` (build.mjs; cards/ has Now, A and B of every view at the Pro and Pro Max).
- One type ladder for the pane: the view's answer 32, readings 20, labels 15, units and ranges 13, the Sodium headline 22 and its sentence 14 (it was 16, 12 to 16, 14, 12, 18, 12). A label stands
  over its number. Outside its normal a number keeps the caution ink and its arrow. Every view is 316 px tall (304 before), so the Tests sheet's one Half on the iPhone 18 Pro does not move.
- **Blood B, "the gap is the perfusion"**: the screen's top line is the IAP (label left, reading right). The renal artery and vein come in from the left at their pressures on one mmHg scale, the
  same for every patient, and bend into the hilum, so the space between them is the artery less the vein; "Renal perfusion" and its number (the view's answer) stand in that space beside a
  double arrow from vessel to vessel. Renal artery over the artery, renal vein under the vein. Renal blood flow is the screen's foot, under a hairline. No figure rows.
- **Sodium A, "C2, louder"**: round 18 C2 exactly (below), at the new sizes: bar 60 px with 20 px numbers inside, intake and urine sodium at 20; the retained hatch lighter (1.2 px at 32%) so
  "Retained" reads on it. Where the foot and "Urine sodium" cannot share a line it moves to the names line, or under the urine sodium. Renin stays the figure row, at 20.
- **Fluid B, "answer, then where, then the sheet"**: Above dry weight with its number as the view's answer; straight under it the split of that volume as one bar, Plasma | Interstitial | Ascites,
  each named over its number under its own part; then the EMR flowsheet's Intake and Output bands and rows (24 px), ending on Net, a strong row with its reading at the right edge.
- Rejected in round 19: Blood A (same picture, louder), Sodium B (the 88 px bar), Fluid A (the sheet first, the split last).
- Differences from the mock, as built (told in the push report):
  - Blood's mmHg scale is 1.3 px a mmHg from 0 at 46 px over the picture's foot (the mock: 100 mmHg 26 px under the top, 1.44), so the highest artery the engine gives (94) clears the IAP line.
  - Where the gap between the vessels is too small to hold "Renal perfusion" over its number, the name stands beside the number (the two crossfade).
  - On the iPhone 18 Pro the sheet's one Half (509, set by IR) holds the pane only at its step with the line aside, as before: there the views are 304 tall (padding 8, Blood's foot 40,
    Renin's row 32), so the sheet does not move. The Pro Max and larger show the full 316.
  - Sodium's block keeps a line under the urine sodium for the foot, so the bar does not move when the foot changes line (it centres a few px higher than the mock's).
  - A phone on its side shows the upright screen at half its size (the column is 176 to 195 px wide).

## SODIUM: round 18 mock C2, kept by round 19 A at the new sizes (Mohammad, 8 Dec 2026, 8:16 AM ET: "C2 do it")
Reference picture beside this sheet: `kidney-card-r18-sodium.png` (row C2). Mocks and scripts: `/mnt/project-files/mocks/kidney-test-card/round-15/` to `round-18/` (build15 to build18.mjs).
Replaces the round 14 jugs (mock 3) below; Blood and Fluid are unchanged.
- The screen opens with the balance in words: "Sodium balance is even" / "Positive sodium balance" (caution ink) / "Negative sodium balance", and one sentence: "Urine sodium meets its target;
  the diuretic adds 67 of it." / "Urine sodium 11 against a target of 78: 67 retained." The target is the patient's own (intake less non-urinary).
- One bar, "Sodium intake 88 mmol a day", cut by where it goes: non-urinary, kidney, diuretic, retained (hatched). A part wide enough names itself inside (name over number); a narrow
  part carries its number and is named under the bar. "Urine sodium 78" is bracketed under kidney + diuretic; the foot at the right: "Ascites 2.7 L, steady" or "+0.5 L a day into ascites".
- His words (8 Dec 2026, 8:07 AM ET): "i don't care for your "MUST LEAVE" the naming sucks. needs to be factual, physician-oriented, and humanized". No "Must leave", no "kept", no
  "the belly is filling".
- Rejected on the way (8 Dec): body in the middle (round 15, "still not intuitive"); the sink (round 16); two bars, target line, three big numbers (round 17 A, B, D); C1, C3 ledger, C4 split bands.
- Differences from the mock: the bar is HTML (it spans the screen's width on every device, so its words never scale); the parts' words are the card's sizes (12 and 14, the mock drew 11
  and 13); the bar block sits centred in the view's height, which the Blood picture sets; a negative balance (urine sodium above target) has its own headline and foot. The line drops
  "Dashed: normal." (the dashed line went with the jugs).

## Round 14 picks 1, 3 and 4 (Blood and Fluid superseded by round 19 B; their words, normals and sources still hold) (Mohammad, 7 Dec 2026, 9:54 PM ET: "134")
Reference pictures beside this sheet: `kidney-card-r14-blood.png` (Blood, mock 1), `kidney-card-r14-sodium.png` (Sodium, mock 3), `kidney-card-r14-fluid.png` (Fluid, mock 4).
Mocks and their scripts: `/mnt/project-files/mocks/kidney-test-card/round-14/` (build14.mjs; rounds 8 to 13 beside it).

### Traits (his words where he gave them)
- Three views, Blood | Sodium | Fluid, in the one instrument layout: head (the views, the one raised control), the screen on the card's inner panel, figure rows, the Diuretics row, one line.
- Every number: the value, its unit, then its normal "(lo–hi)" in grey. Outside it: caution ink and a chevron up or down. No word "healthy" anywhere ("instead of saying healthy blabla anywhere,
  just (x-y) in parenthesis perhaps; and if it's higher or lower it changes color with a chevron up or down", 7 Dec round 12).
- Normals (his card "Drop the perfusion cut", 7 Dec 2026, 10:02 PM ET): renal artery (the MAP the kidney reads) (≥65), Baveno VIII 4.6; renal vein (3–8), Bradley & Bradley JCI 1947
  Table I (nine healthy men, 2.9–7.9, mean 5.8 mmHg); IAP (<12), WSACS 2013 (Kirkpatrick, Intensive Care Med 2013, Table 1: normal about 5–7, IAH ≥12); renal perfusion: its number
  only, no range and no colour (one retrospective ICU study only; kidney-cuts.js keeps perfusion numbers uncut). Urine sodium, renin, above dry weight and net take the patient's own
  target: balance (intake less sweat and stool), 1, 0, 0; the chevron shows once the number is off it by the card's own steps (3 mmol/day, 0.1, 0.1 L, 10 mL).
- **Blood** (mock 1): the left kidney's coronal cut, large at the right, its renal artery and vein entering the hilum from the midline (fading to nothing), branching between the pyramids;
  the ureter leaving below; the dashed ring of the belly's pressure round it. Words at the left: Renal artery over the artery, Renal vein under the vein, Perfusion between them with its arrow,
  IAP at the top. Header: Renal perfusion. Row: Renal blood flow. ("need to show the renal artery and veins on the kidney picture and move it in a better placement on the card")
- **Sodium** (mock 3): the In jug (diet), an arrow up and over into the kidney's hilum (sweat and stool leave on the way, 10), the ureter filling the Out jug (the kidney's own, ink; the
  diuretic's, light tone); both jugs on one 0–100 mmol/day scale; the dashed line "Must leave 78" between them; off the diuretic, the dashed caution rest "Retained 67". Under the jugs:
  "In 88 / diet (2.0 g)" and "Out / urine". Header: Urine sodium. Row: Renin. ("it's not obvious what's intake and output; maybe add a diagram with kidney")
- **Fluid** (mock 4): the EMR's intake and output flowsheet in mL, last 24 hours: grey bands Intake and Output, Diet as isotonic fluid; Urine, Sweat and stool, Total output; Net; then
  "Where the extra sits" (Plasma, Interstitial, Ascites, L, a bar each). Header: Above dry weight. No rows. ("ins and outs on EMR looks better")
- Line: "Isotonic: 140 mmol of sodium is 1 L. Dashed: normal." (8 Dec 2026: "Dashed: normal." dropped with the jugs)
- GFR, FENa, creatinine, filtration fraction and HRS are out of the card (his ruling 7 Dec 2026, 9:24 PM ET: "outside the scope of the portal pressure simulator").

### Differences from the mocks (told in the push report)
- Built in two pushes: Sodium and Fluid first (engine main has their numbers); Blood when the engine's kidney perfusion and renal blood flow (kidneyRead perf, perfMap, perfVein, rbf)
  reach the app's pin.
- The flowsheet drops the mock's "Total intake" row (one intake line, the same number) so the card holds at Half on the iPhone 18 Pro; its bands and rows are 20 and 22 px (the mock drew
  24 and 26).
- The Sodium picture is drawn at the iPhone 18 Pro's screen width (320 x 216) and kept in proportion, centred, on a wider screen.

### His rulings after the build
- 9 Dec 2026, 12:06 PM ET: "smoothen the transition between the main veins/artery and branches; also the dotted line around the kidney should not overlap it; make it better".
  Built: each main vessel runs on into the sinus as a trunk tapering to its branches' width, the branches leave along it with no corner; the artery's branches go to the columns
  above the middle and the vein's below, so none crosses (they alternated before). The ring follows the kidney's outline 14 px out, open at the hilum where the vessels and ureter pass;
  its arrows press in from it and always stop 4 px short of the capsule (kidney-figure.ts RING; tests/kidney-figure.test.ts).
- 7 Dec 2026, 10:25 PM ET: "the chevrons look so bad ... the test card fonts and graphics could look better; tbh the sodium one still doesn't make a lot of sense for now but make it better
  looking then we can make it make sense". The drawn chevrons are gone: outside its normal a number takes an arrow (↑ or ↓) in its own face and weight, in the caution ink. The Sodium
  picture: a larger kidney and taller jugs, filled arrowheads, a tick at 50 and 100 in each jug, each label's number set strong. Its meaning is still open (his words).
- Blood is the first view and stands as soon as the engine gives the kidney's perfusion (kidneyRead perf); until the app's engine pin carries it, the card shows Sodium and Fluid.

### Rejected on the way (rounds 4 to 13)
- Heavy dark blocks and columns; flow bands (round 4, round 13 mock 3, round 14 mock 2 style ledgers were not picked); dense lab tables (round 10 H1 to H3, "overwhelming"); four meters and
  paragraphs (round 11 W2, W3); the glomerulus Filter view and every GFR number (scope); "healthy" words and dashed-healthy keys (round 12).

## Earlier spec (superseded by round 14, kept for the record)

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
