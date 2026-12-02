# Approved: the treatment options card, names on the chart (Mohammad, 2 Dec 2026: pick B)

**Mocks:** project files `mocks/treatment-menu-card/` (four directions on Mac, iPad and iPhone, drawn from the app's tokens and Inter's measured widths; the page also lists the root causes).
Mohammad's ask: "I love this card but can we mock a better way to present this data that isn't this crowded? also some stuff aren't aligned well". He picked **B, names on the chart**,
whose card said the iPhone reads "Embolization · DSRS" for the pair at 57%.

## The card (`src/ui/charts/menu/frame.ts`)
- Same data: PPG up, liver blood flow across, dot colour by the PPG's rating, dot size by the portosystemic shunt fraction, the ring as the patient stands.
- **No numbers and no key.** Each name stands in the empty side of the plot beside its cluster, with a straight leader to its dot (`src/ui/charts/dot-labels.ts` columnLabels).
- **Two results on one spot are one place, named once** ("TIPS, 10 mm · Mesocaval shunt"; groupMarks).
- **Full names when they all stand clear, else the short ones** (Embolization, Mesocaval, Portocaval, DSRS); a card too narrow even for those grows the chart a little (up to 30%), never shrinking a word.
- **Cut-offs on their own axes:** the PPG's 12 among the PPG's numbers and the liver's 55 among the liver's, in the warning colour; a grey number they would crowd steps aside. No tag over the plot.
- **The shaded panel holds the plot, the axis, its numbers and its name.**

## The root causes it fixed, for every chart
1. Words planned with a guessed width (`String(t).length × f × 0.56`) in the curve, course and menu layouts: every chart word is planned with `measure()` now (lint rule `guessed-text-width`).
2. A numbered key flowed to a guessed width: `src/ui/charts/key-grid.ts` lays every numbered key (the curve cards' too) on measured columns, numbers right-aligned, names on one edge.
3. Two results on one spot drawn as two words fighting for it: `groupMarks`.
4. The panel shortened twice by the key's height (menu only; gone with the key).
5. The expandable card's head padded 28 px on its left after it turned left-aligned for readings (`src/ui/deck-ui.css`): it pads the button's side only.

Tests: `tests/menu-frame.test.ts` (every width and look), `tests/key-grid.test.ts`, `tests/card-head-edge.test.ts`, `tests/lint-rules.test.ts`.

## Not yet (owner's call)
The curve cards still name their dots with the older placement (a ring of spots, numbers and a key when crowded) and their cut-off tags over the plot. Moving them to names in columns and
cut-offs on the axes is a look change across many slides, to be asked first.
