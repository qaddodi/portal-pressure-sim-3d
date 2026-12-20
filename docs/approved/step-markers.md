# Approved: step markers (the numbers 1, 2 on the figure and in the words)

**Reference:** option 4, "Words only", of the step-disc mocks (`/mnt/project-files/step-disc-mocks/step-disc-options.png`, `option-D.png`, `zoom-step-1.png`). Mohammad, 23 Nov 2026: "honestly, go with 4".

## Traits
- No disc, no glass, no face. The number is a bold numeral (Inter 700) in the text colour with the names' halo (`--lb-halo`), centred in the box the old disc had.
- On the figure: 1.75 x the names' size (21 px at 12). The leader (about 1.4 px, ink) and its dot are unchanged; a group's number keeps one leader to each vessel.
- In the words (`.pz-step`): the numeral alone, bold, text colour, on the words' baseline, .9em, no disc.
- Centred: `.cl[data-fig="step"]` has `align-items: center` (Inter's digits are centred on a line box at line-height 1).

- The talk-so-far chart's numbered stops (Pressure over the talk: 1 to 7 over the plot, the latest beside its year) follow the same rule (23 Nov, review bbe955e5 item 7): bold numeral with the card's halo, the latest in the full text colour, no ring.

- In the words the numeral sits against the stop that follows it ("1," and "2."): proportional digits, no margin or padding at its end (25 Nov, capture f23a4c59: tabular digits left a blank before the comma).

## Rejected / replaced
- The white frosted disc with a dark numeral (the 19-23 Nov look). Replaced by his choice, not a bug.
- Not chosen: 1 plain centred disc, 2 ring-end leader, 3 gradient disc with a tapered leader.

## Never
- A glow, a pill, a chip or a dot-and-pill; a box behind the numeral.


**Anatomy cut-over (25 Nov 2026):** approved on the old flat figure's placement; its last default commit is f17b151a. Since the cut-over the app draws the approved placement (docs/approved/anatomy-placement.md).

## Fixes, not new looks (3 Dec 2026, Sites 2 on an iPhone Pro Max)
- A number never stands under a card: when its eight places are covered it takes the nearest clear place within 140 px (`stepSpot`), never "the one that covers least".
- A number and its leaders point only at what is seen: a point under a card or past the view's edge slides along its vessel into view; a group member with nothing in view has no leader.
- A leader to a vessel the figure does not draw (the sinusoid beds, which the liver's tissue stands for) ends in the leader's dot, as one to an organ does. The trait "one leader to each vessel" holds.
- No name is struck through by a number's or mark's leader (the solver's `leads`). Pinned by `tests/figure-leads-sweep.test.ts` (every talk, iPhone Pro, Pro Max, iPad, Mac).
