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
  - (3 Dec 2026, his ruling Q11 A: the 12 is the post-TIPS target, never a cut-off before a stent. It stands only when a treatment on the chart puts a stent in, and only a stent's dot is red at 12 or over; a dot with no stent is never red.)
- **The shaded panel holds the plot, the axis, its numbers and its name.**

## The root causes it fixed, for every chart
1. Words planned with a guessed width (`String(t).length × f × 0.56`) in the curve, course and menu layouts: every chart word is planned with `measure()` now (lint rule `guessed-text-width`).
2. A numbered key flowed to a guessed width: `src/ui/charts/key-grid.ts` lays every numbered key (the curve cards' too) on measured columns, numbers right-aligned, names on one edge.
3. Two results on one spot drawn as two words fighting for it: `groupMarks`.
4. The panel shortened twice by the key's height (menu only; gone with the key).
5. The expandable card's head padded 28 px on its left after it turned left-aligned for readings (`src/ui/deck-ui.css`): it pads the button's side only.

Tests: `tests/menu-frame.test.ts` (every width and look), `tests/key-grid.test.ts`, `tests/card-head-edge.test.ts`, `tests/lint-rules.test.ts`.

## The curve cards (built on claude/project-thread-mjm59m, waiting on the owner's pick)
The recommended option, "names only, keep the tags": each curve card that names its dots names each place once, in a column one gap off its dot (on the side away
from the plot's middle, its edge aligned to the column), slid up or down only to clear the lines, the other words and the dots, with a straight leader to the dot's rim
(`sideLabels` in src/ui/charts/dot-labels.ts, used by src/ui/charts/curve/frame.ts). A name stands nearer its own dot than any other (give or take a line), its leader
is at most six lines of type (ten only when no shorter way exists), never crosses a drawn line, a walk or another name. Over or under the dot is the fallback for a dot
hemmed in at both sides. The cut-off tags (CSPH ≥10, the kPa cut-offs) are unchanged: they carry clinical words.

Numbers and a key below stay as the last resort, only where no clear place exists: outflow up to 370 px (four dots in a strip one line tall), next-bleed on phones,
and three cards on the narrowest phone (300 px). `tests/curve-dot-names.test.ts` walks every curve slide of every talk that names its dots at 300, 350, 370, 532
and 790 px in every look, and pins that list (it only goes down).

**4 Dec 2026, Mohammad's pick on the card "Curve card names: with no clean spot, show numbers and a key?": "Numbers and key there".** The engine's 1f9d207 numbers
crowded the dots of next-bleed, recompensation and cause-treated. A crowded chart first takes the last tries (curve/frame.ts LAST_TRIES: a three-tick x axis so its
name keeps the tick row, a little more nearest-dot slack, any open spot in reach), which keep every rule above: no name on a line, no leader across or touching a
curve. Where none is clean, the key: next-bleed at every width, recompensation up to 440 px, cause-treated up to 350 px, outflow at 370 px. Every name the placer
stood before is unchanged (1,120 frames compared; /mnt/project-files/reviews/2026-12-04-curve-names/). Rejected: a leader that crosses a curve (ef2fc8849, replaced by 5b88ce6f5).
