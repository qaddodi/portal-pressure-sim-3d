# Ascites, second view: Abdomen | Fluid balance (Tests > Ascites, 10 Dec 2026)

His ask, 10 Dec 2026: "Can we add this as a test card tab under ascites?" (the Fluid balance card, the slides' day card with the Starling forces across the sinusoid). Mocks first ("yeah let's do mocks"), then his pick: "option 3, however; change Belly to something else?", and his pick of the name, "2": the head reads **Abdomen | Fluid balance**.

Mock files (pictures only, not code): `/mnt/project-files/fluid-balance-tests-tab-10dec/` (opt1.png, opt2.png, opt3.png, opt1-patients.png, with the scripts that drew them). Option 3 is the one built.

Traits (keep every one):
- A head, the one `Seg` every instrument pane uses (`ui-seg`, `inst-seg`), first in the Ascites pane: **Abdomen | Fluid balance**. Not a tenth tab in the Tests strip (the strip holds nine, and a label does not fit a tenth on a phone).
- Abdomen is the pane as approved in `ascites-card.md` and `instrument-layout.md`, unchanged but for the head above it.
- Fluid balance is one view: the slides' Fluid balance card as approved in `fluid-balance-card.md` (day card, the sinusoid with its four named arrows and values, the equation in STIX, lymph formed against capacity), drawn with no title line (the head names it), in the screen's inset panel (`--surface-2`, `--r-inner`, 12 and 16 px of padding). It follows the live engine frames; its numbers are the patient's.
- The screen stands at the top, as tall as the card, with no empty bands over and under it (his words, 10 Dec 2026, on a Mac: "too much wasted space on top and bottom"); the card below it is the pane's own. The card's size is still by the width alone (`fluid-balance-card.md`), so on a Mac, where the side card is as tall as the Abdomen view, the room under the screen stays the card's.
- Live numbers (`FluidLive.tsx`), in real time (his words, 10 Dec 2026: "why can't it update like in real time"): the card reads the model on every engine frame while its view is on, eases the forces (3 s: the breath's middle), and is built and its numbers written only on the frame where a number it prints changes (`settledKey`). The figures are tabular (`tab`, FluidOpts `live`), written in place with no roll and no blend between builds, so nothing reflows and nothing restarts. Out of sight nothing runs. Built on every frame with rolling numbers, the words cost 5 to 10 ms a frame, the glide restarted each time (the numbers flickered) and the clock was held (his ?perf readout). The Ascites dial's knob is set, not eased, while the view is out of sight.
- The two views stand in one place and crossfade (`--d-small`): the card is laid over the Abdomen view's parts, so the pane keeps one height and nothing resizes on a tap.
- The sheet is sized for the taller view (`pane-need.ts abFluidH`, held at or over the card's own height by `tests/ascites-fluid-view.test.ts`).

What the head costs (the numbers he did not have when he picked; reported with the push):
- The head takes 58 px of the pane (its Seg and a gap; 50 at the sheet's last step, the lines aside). The sheet has one Half for every tab, so the iPhone 18 Pro's Half goes 509 to 532 and a 390 px phone's 509 to 534, for every tab. An iPad's Half goes a few px (1024x1366: 704 to 710).
- The belly gives the room first: Pro Max at Half 166 to 119 (its floor is 96), Pro at Full 148 to 137.
- The iPhone 18 Pro with a case's bar up scrolls Ascites 23 px at Half (Half 509, the pane's least 532); it holds at Full (533). The older 390 and 393 px phones scroll Ascites at Half in the same case.
- A phone on its side: the head stands across the top of the left column and the pane runs 57 px over the card (the 18 Pro), so it scrolls in the card; the Fluid balance card (about 345 px) scrolls in its screen. Superseded by the 3A pick below.
- On an iPad the card is laid in the tablet's larger type (446 px on a mini and an Air, 546 on a 13 inch Pro): the pane is sized for 446, so the larger one scrolls in its screen at Half.

Rejected: option 1 (the card as approved, with its title line, under a head named Belly) and option 2 (the card split into Forces | Lymph views), his pick being option 3; the names Belly, Volume and Paracentesis for the first view.

Built: `src/ui/tests/abdomen/` (AbdomenPane.tsx, model.ts, abdomen.css), `src/ui/tests/pane-need.ts` (`abFluidH`, `abdomenView`, `abdomenBody`, `abSide`), `tests/fixtures/tests-sheet-stops.json` re-recorded.
Tests: `tests/ascites-pane-mounts.test.ts` (the pane rendered for real, on both views), `tests/ascites-fluid-view.test.ts` (the builds per minute), `tests/abdomen-own-look.test.ts`, `tests/sheet-content-fits.test.ts`, `tests/sheet-one-half.test.ts`, `tests/sheet-detents.test.ts`, `tests/tests-full-fill.test.ts`.

## A phone on its side (Mohammad's pick 3A, 10 Dec 2026, re-audit B3f)
Mocks: `/mnt/project-files/look-fixes-reaudit-10dec/3-ascites-sideways.png` (pictures only; option A built). His pick: "A. Head across top, one scroll".
- The head (Abdomen | Fluid balance) stands across both columns. In the left column alone its Seg (its words' width, about 212 px at the phone's 14 px) ran past the 177 px column, over the right column's first row. Under the head the right column is 297 px, under the left's 302, so the pane keeps its height (57 px over the Pro's card, 19 over the Max's, as before).
- The Fluid balance view's screen is the card's own height (349 px on the Pro): nothing scrolls inside it. It runs past the pane's foot and the pane scrolls, once: 154 px on the Pro, 116 on the Max. Out of view it is held to the pane's height again only after its fade, so the Abdomen view never scrolls into an empty strip.
- Not met, by the numbers: "nothing scrolls inside a card". The card is 325 px of content at its 13 px rows and the side card has 245 px under its tabs; two columns would need type under the floor or a wide card over the figure (ruled out, landscape-phone.md).
- Tests: `tests/ascites-sideways-head.test.ts`, `tests/ascites-pane-mounts.test.ts` (the pane rendered on its side in both views).
