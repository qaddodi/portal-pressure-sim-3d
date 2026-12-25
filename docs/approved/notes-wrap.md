# Notes wrap: the figure melts into the paper and the words run round it (picked by Mohammad, 13 Dec 2026)

Reference: `notes-wrap-A.png` (this folder), page 2 of direction A, Wrap, of his mock. In project files: `/mnt/project-files/notes-design-13dec/` (`notes-design-mocks.pdf`, `pages/A-wrap-*.png`,
`compare-page2-capillary-beds.png` with today's page beside it, `scripts/mk.py` for the contour method). The mock was made from crops of the figure on the capillary-bed and lobule blocks of The portal circulation.

Code: `src/ui/deck/figures/wrap.ts` (the figure's alpha and its outline), `figures/svg.ts` (the picture; a mask only where an old figure carries one, the cut is baked into the pixels since 14 Dec), `figures/in-app.ts` (the pixel read, once a figure), `src/ui/deck/notes-wrap.ts` (the story and its
plate: geometry, markup, the fill beside the figure), `notes-pages.ts` (regions of columns, balancing, the plate's size), `handout.ts` (the rules). Tests: `tests/notes-wrap.test.ts` (with the stand-in document `tests/notes-wrap-dom.ts`).

## His words
- 13 Dec 9:14 AM ET: "Mock nicer notes that overlay text on the figures without a harsh transition and keeps the other figures you know what I mean? I want some nice design UI for notes. Mock few."
  9:14 AM, in a second message: "Like text moves around figure and no harsh transitions like squares inside it figure."
- 13 Dec 9:29 AM ET, on the decision card with four directions (A Wrap, B Ghost, C Plate, D Bleed): he picked **A, Wrap**.
- 13 Dec 9:04 AM ET, his iPhone print of the first build: "You did the right thing then didn't wrap shit. Also the fade should be more spread out. Design it better." Then: "Has to be like a magazine",
  "Beautiful design", "Science mag is a good example".

## Traits (the spec)
- **The figure has no box.** Its edge melts into the paper: the alpha is 1 on what is drawn and a little round it, and falls to 0 over a wide soft margin; the picture's own edge feathers over a fifth of its shorter
  side, each side on its own so a corner rounds off (`figureAlpha`; widened 13 Dec: "the fade should be more spread out"). The ground of the stage
  is no longer a tinted square on white. No rounded corner, no border, no panel behind it. The picture is still a JPEG at 3x; the alpha is a small PNG the page stretches over it (an SVG mask on the picture only).
- **The names stay real text.** The mask is on the picture alone; every name, leader and ring is SVG text and lines laid over it, so a search in the PDF finds them and they print sharp at any zoom. A name that stands
  out past the figure is part of its outline, so the words keep clear of it.
- **The words follow the figure's outline** (outside reviews 13 Dec, his "build them"; this replaces the one-edge rule of 5ee9e3421, which set every line at one edge and read as a box). The key line is set across under the title. Each 4.41 mm line stops 3.5 mm short of the widest drawing (and names) in its band and the band each side; notches under three lines are bridged, neighbouring lines move at most 4 mm, every edge is on a 1 mm step, and no line beside the figure is shorter than 52 mm. A figure that runs over its column is set smaller, down to 60%, to stay beside its words; a chart already printed is not printed again; balanced columns that end a sheet are laid 1 mm over their least height and the folio stays at the foot; an empty region left under a plate takes the next plate at down to 40% or its words, never stays blank. Safari prints no `shape-outside`, so floats, never `shape-outside` (a test fails on it).
  figure's right, and each line stops where the figure does (`plateOf`: one left float a band of 1.5 mm of its height, each as wide as the figure is there plus 4 mm of air; the lens key under the figure is kept clear
  too). Safari prints no `shape-outside`, so the lines are laid against the outline the notes' own way, like the two columns. A line is never shorter than 56 mm or longer than 112 mm beside the figure. Floats, never `shape-outside` (a test fails on it).
- **Every block with a figure wraps, however long, where its plate fits.** Its plate is only as tall as the figure: kicker and title across, the figure and the words beside it. What does not fit beside the figure goes on in the two columns
  right under the plate. A plate under what a sheet already holds closes those columns balanced, so they end level above it, as in a journal. Page 1 is never the cover alone.
- **No sheet ends a third empty** (notes critique, 13 Dec, rec 1, his "Do it"). When a block's plate cannot fit the room left on a sheet and more than a quarter of the sheet is still free, that block is set in the
  columns there, its figure melted at a column's width with its caption (the plate stays the rule wherever it fits; this is the one change to "every block wraps"). A chart too tall for what is left of a column
  waits for the head of the next column while the words after it fill this one, charts keeping their order. A block's top that runs over a column breaks after its title and key line, its picture heading the next column.
  In the node stand-in (20 made-up talks a paper) nine sheets in ten leave at most 12% of the page empty and none but the last a quarter.
- **The figure is large**: up to two thirds of the text width (about 124 mm on Letter), as tall as half the sheet's room at most, and never so wide that the words beside it run under 52 mm; smaller, down to 60%, when that keeps the whole block (case, chart, questions) on its sheet. While more than a fifth of a sheet's column area is free, a block whose plate does not fit is set in the columns there. A question never breaks from its answer between columns, nor a chart or a figure from its caption.
- **Charts stay as they are.** A chart prints at a column's width, never shrunk and never melted; beside the figure only when a column's width is free there.
  **The ladder at a column's width** (his pick on the ladder mocks, "A Column width", 14 Dec 8:57 AM ET; mocks in `/mnt/project-files/mocks/notes-ladder-14dec/`): only a chart whose x axis is
  time (the pressure trace, the catheter's reading: `TIME_AXIS_KINDS` in notes-charts.ts) may print as a strip across both columns. A chart of fixed categories (the profile, the flows bar) keeps
  the card's own shape at a column's width (`tests/notes-charts.test.ts` fails any other chart that carries a strip).
- **Type, as a journal sets it.** Kicker in small spaced capitals, the plate's title 17 pt drawn in the display face, the key line 10.4 pt, the words beside the figure in the reading face (below); hyphenated; a paragraph told by its indent, not a gap.
- **A block with no figure is unchanged**: the two columns, the key line under the title, the chart in its column.
- It holds on **Letter**, the only paper since 16 Dec 2026 (A4 and the iPhone dialog's 186 x 212 mm sheet are history), from the sheet's own size (`roomOf`).

## The magazine page (13 Dec, 11:05 AM ET: "Make notes better magazine like")
- **The opening** is a feature opener (critique rec 10): a 2.2 pt rule, then one line with "Lecture notes" in spaced capitals at the left and what the talk is ("Core talk · 9 slides · about 8 min") at the right;
  the title 38 pt drawn (26 pt on the iPhone sheet); the summary as a serif standfirst 13/17 pt (10.5/14 on the iPhone sheet), at most 132 mm; the author in spaced capitals after it; then the aims (1.6 parts)
  and the running order (1 part) between an ink rule and a hairline, in the reading face at 9/12 pt.
- **One drop cap**, three lines deep in the display face (45 pt drawn), on the first paragraph of background the notes print (`lead` in `handout.ts`); never on a paragraph that goes on from a column or a plate.
  Beside a figure it is a real initial too (critique rec 7): the first three lines' floats are widened by 9.5 mm and the plate draws the letter at the first line's start (`DC_MM`, `data-dc`).
- **The figure's ground turns to paper** (critique rec 8): in the print copy, pixels within 6 of the stage's ground are white and their own colour is back by 28 (`whitenGround`), so the fade softens only the
  drawing's cut edges, never a beige halo ending in a soft rectangle.
- **Figures are numbered** in the order they print: "Fig. 3" opens each figure's caption, before its lens key. A caption that is the number alone keeps only a narrow band clear (`NUM_W_MM`).
- **Every kicker** is in small spaced capitals (6.4 pt) in the notes' one accent ink, rust #A3412C, as are the opening's and the questions' labels (rec 11); nothing else is coloured. One marker over a title:
  the kicker, then the number in a quiet grey in the title's line (no bar, rec 9). The plate's title 17 pt drawn, a block's title in the columns 13 pt drawn.
- **Two voices** (critique recs 3 and 4; his pick on the font card, 13 Dec: serif). The reading text (the background, the aims and running order) is set in the display face at its text optical size,
  9.2 pt drawn on a 12.5 pt line (`BODY` in `handout.ts`, one place to switch to Inter). Everything else is Inter: the key line 10.4/14, the case 8.4/11.6, the readings 7.4/10 tabular,
  the question 8.6/11.6, captions 7/9.4. Key lines and titles are never hyphenated and are balanced; the reading text breaks with at least 3 letters each side, 2 broken lines in a row at most, ragged right.
- **A figure's numbered marker in the words** ("sinusoids 2") is set as the figure sets it: a 3.6 mm dark disc with its numeral (rec 13).
- **Running head and folio**: one line at the left, "Lecture notes · the talk's title", in spaced capitals over a hairline (rec 9); the page number in the display face over a hairline at the foot, beside the copyright line.
- **A hairline between two columns** that both hold words, down the middle of the gap; the second column's measure is unchanged.
- **Charts are figures too** (12:10 PM ET, "Need to look professional and beautiful"): numbered in one sequence with the figures, the number under the chart (a slide of many pictures keeps it with its last).
- **A chart prints as the card draws it** (owner, 13 Dec 2026, 6:22 PM ET, on the proofs: "Why is the rectangle on the ladder on the resistance not rounded", "wtf is wrong with the
  equation and the arrows ... It like even looks better in the app"): its rounded corners and every word at the card's size in its place. The journal setting of 12:25 PM (square corners, words
  shrunk to 6.1 and 6.5 pt where they stood) pulled an equation's subscripts and a value's unit apart and is gone. Rule from now on: nothing printed may look worse than the same thing in the app.
  Each caption reads "Fig. N." in bold, then the chart's name from its own sentence when that carries no number; a chart with no name of its own takes no number and no caption.
- **A picture of one case among several** (a ladder's six patients) carries the case's name over it, as the card names each cell (his "Why is the ladders not labeled?"; `data-name`).
- **What is on the slide** (the case, its other lines, the readings) is set between a rule and a hairline on the paper, no tinted rounded card; the background prints in full ink at 8.5 pt.
- **No pull quotes**: a pull quote prints the slide's words twice, and the notes say each thing once (1 Dec, "NO repetitions. At all.").
- Proven by node tests (`tests/notes-wrap.test.ts`); not yet laid out in a browser.

## Differences from the mock
- The mock's page held one block, with the figure at 122 mm. Here a plate shares its sheet with the blocks before and after it, so the figure is about 106 mm on Letter (44% of the sheet's room, a 64 mm measure beside it).
- The mock set the chart beside or under the figure; here the case and the chart stand beside the figure when they fit and otherwise go on in the columns under the plate, at a column's width.
- The mock's contour came from a crop of an earlier print; the build draws each figure on the reader's device and reads its outline from that picture (rows of 1/48 of the height).
- Order: key line, background, question, then on screen and the chart, then the sources (the mock's order), beside the figure and then on under it. A block with no figure keeps the order of `notes-pdf-layout.md`.

## Rulings of 14 Dec 2026 (print only; the app is unchanged)
- **Whole numbers for stations** (his pick, 9:01 AM ET, card "Should printed station pressures always be whole numbers?"): a pressure read at one place (PV, sinusoids, WHVP, FHVP, IVC, RA, a
  vessel's label on a figure, its change above healthy) prints whole, as the charts print it; a gradient (HVPG, PPG, EUS-PPG, a drop, across a stent) keeps one decimal. A reading the words call
  approximate ("about") prints whole. `STATION_KEYS` and `paperWhole` in text/tokens.ts, place `'paper'`; figures/svg.ts `stationsWhole`; `tests/paper-stations.test.ts`.
- **The summary table prints** ("Print the tables"), across the measure, the number then its arrow small after it, its first row the **normal ranges** ("normal ranges ... first line",
  "Ranges", "one row"; his pick "Use these, dash WHVP/FHVP": PV 5–10, RA 0–8, HVPG 1–5, PPG ≤5, no ascites; each a sourced fact in src/clinical/facts.ts). `notes-table.ts`, `tests/notes-table.test.ts`.

## Rejected (the directions he did not pick)
- The profile and the flows bar stretched as a strip across both columns (the strip of 14 Dec morning, 880 px wide with its height capped: 3.5 to 1, "the full width ladder looks like shit").
- B, Ghost (the figure fades under the text column), C, Plate (a big figure melting into the lead), D, Bleed (runs off the page edge, the charts' tinted panels melt too). Not built.
- The figure in a tinted rounded box (the first figures, 13 Dec): the box is what he called "squares inside" the figure.

## Not seen yet (13 Dec)
- The first build passed node tests and a WeasyPrint render of two short mock blocks and failed on his iPhone: the plate held the whole block and fell back to plain columns when it did not fit a sheet whole.
- The rebuild was laid out in one approved headless Chromium run (two real talks, Sites and causes and The portal circulation, on Letter and the iPhone sheet, with stand-in pictures from his notes PDF):
  `/mnt/project-files/notes-wrap-redesign-13dec/`. Every figure block wrapped; no figure fell back to a column. Not yet printed from Safari or an iPhone.
- **Second pass on the outside reviews (13 Dec, after his "those still suck" on run10).** The figures' names grow on paper toward 8 pt about their own middle (`figures/grow.ts`; svg.ts keeps a name, its value and unit as one group), never past the figure, the words beside it or another name; the wrap edge steps in 3 mm, so lines no longer jitter by a millimetre; columns above a plate are judged level by what they hold (a column's box read level beside three lines); a block whose plate does not fit goes on in the columns with its figure a whole column wide (at most a sixth smaller), never a thumbnail; page 1 opens with the title, the standfirst and the first figure, the objectives and running order under it (at a column's head when the sheet has no room); titles, heads, standfirst and folios in Inter, Fraunces for the reading text and the initial only (his pick).

## Figure groups (14 Dec 2026)

A block with several figures (a timeline's moments, a slider's steps, a control's states) prints one **figure group**, a textbook figure panel (contract: `src/ui/deck/figures/group.ts`):
- 2 to 6 panels a, b, c in print order, every panel on one stage box at one scale, each a faded-edge figure with no box and a bold letter in its top-left corner (ringed in paper white).
  Two and three stand in a row, four two by two, five and six two rows of three (a short last row is centred).
- One caption under the group: "Fig. N", then what each panel shows ("a Day 0, b Day 90"), then the lens key (each lens once; with two or more lenses each key says which letters it colours).
- The group is one picture the shape of its grid, laid as a hero plate (full width, `figureOf` group branch: all-1 outline, caption height `data-cap-mm`): the words go under it, or beside it where
  a smaller version leaves a measure. A group is set in the columns (two panels a row) only where ending the sheet would leave 30% of it blank; it then counts six spills against the sheet, so a sheet ends before it otherwise.
- The caption: the figure's title and one sentence (figures/legend.ts), then a line of its own for the panels ("a Non-responder b Usual responder"), then each lens key.
- Keys in the figures Map: `<id>`, `<id>#2`, `<id>#3`...; each panel carries `data-panel` (label) and `data-lens` (`tagPanel`). A panel never gets a column of names beside it (`columnAll` skips `.gp`).
Not yet seen on a device; laid in headless Chromium with stand-in pictures.
