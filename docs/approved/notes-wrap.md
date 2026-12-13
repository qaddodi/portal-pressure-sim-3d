# Notes wrap: the figure melts into the paper and the words run round it (picked by Mohammad, 13 Dec 2026)

Reference: `notes-wrap-A.png` (this folder), page 2 of direction A, Wrap, of his mock. In project files: `/mnt/project-files/notes-design-13dec/` (`notes-design-mocks.pdf`, `pages/A-wrap-*.png`,
`compare-page2-capillary-beds.png` with today's page beside it, `scripts/mk.py` for the contour method). The mock was made from crops of the figure on the capillary-bed and lobule blocks of The portal circulation.

Code: `src/ui/deck/figures/wrap.ts` (the figure's alpha and its outline), `figures/svg.ts` (the mask on the picture), `figures/in-app.ts` (the pixel read, once a figure), `src/ui/deck/notes-wrap.ts` (the plate: its
geometry and the markup), `notes-pages.ts` (plates across the head of a sheet), `handout.ts` (the rules). Tests: `tests/notes-wrap.test.ts` (with the stand-in document `tests/notes-wrap-dom.ts`).

## His words
- 13 Dec 9:14 AM ET: "Mock nicer notes that overlay text on the figures without a harsh transition and keeps the other figures you know what I mean? I want some nice design UI for notes. Mock few."
  9:14 AM, in a second message: "Like text moves around figure and no harsh transitions like squares inside it figure."
- 13 Dec 9:29 AM ET, on the decision card with four directions (A Wrap, B Ghost, C Plate, D Bleed): he picked **A, Wrap**.

## Traits (the spec)
- **The figure has no box.** Its edge melts into the paper: the alpha is 1 on what is drawn and a little round it, and falls to 0 over a soft margin; the picture's own edge feathers too (`figureAlpha`). The ground of the stage
  is no longer a tinted square on white. No rounded corner, no border, no panel behind it. The picture is still a JPEG at 3x; the alpha is a small PNG the page stretches over it (an SVG mask on the picture only).
- **The names stay real text.** The mask is on the picture alone; every name, leader and ring is SVG text and lines laid over it, so a search in the PDF finds them and they print sharp at any zoom. A name that stands
  out past the figure is part of its outline, so the words keep clear of it.
- **The words run round the figure, like a magazine.** The block's key line, background and question are set down the figure's right, and each line stops where the figure does (`plateOf`: one left float a band of
  1.5 mm of its height, each as wide as the figure is there plus 3.5 mm of air). Safari prints no `shape-outside`, so the lines are laid against the outline the notes' own way, like the two columns. A line is never
  shorter than 52 mm beside the figure or longer than 132 mm below it. Floats, never `shape-outside` (a test fails on it).
- **A block with a figure is a plate** across both columns, at the head of a sheet, or under the cover, or under another plate when it fits whole; the blocks after it fill the columns under it. Page 1 is never the
  cover alone. The title stands across the plate's top, the figure at the left, then the key line, the background and the question beside it; what is on screen and the chart stand at the right under the words, then the sources.
- **Charts stay as they are.** The chart prints at 82 mm, the width it always did, beside the figure (the figure is made no wider than the page less 82 mm and the air), never shrunk and never melted.
- **A block with no figure is unchanged**: the two columns, the key line under the title, the chart in its column.
- **A plate that does not fit a sheet** (very long words, or a figure and chart taller than the page) prints as before in the columns, with the same melted figure and no wrap. Nothing is dropped.
- It holds on **Letter, A4 and the iPhone print dialog's sheet** (186 x 212 mm), from the sheet's own size (`roomOf`).
- The figure is at most 40% of the sheet's height, and as wide as it can be beside the chart (about 102 mm on Letter).

## Differences from the mock
- The mock's page held one block, with the figure at 122 mm. Here a plate shares its sheet with the blocks after it (and with a second plate when both fit), so the figure is at most 102 mm on Letter, to leave the chart's 82 mm beside it.
- The mock set the chart under the figure on the lobule page; here every chart stands at the right under the words.
- The mock's contour came from a crop of an earlier print; the build draws each figure on the reader's device and reads its outline from that picture (rows of 1/48 of the height).
- Order in a plate: key line, background, question, then on screen and the chart, then the sources (the mock's order). A block in columns keeps the order of `notes-pdf-layout.md`.

## Rejected (the directions he did not pick)
- B, Ghost (the figure fades under the text column), C, Plate (a big figure melting into the lead), D, Bleed (runs off the page edge, the charts' tinted panels melt too). Not built.
- The figure in a tinted rounded box (the first figures, 13 Dec): the box is what he called "squares inside" the figure.

## Not seen yet (13 Dec)
- The build was judged in node: the alpha and the outline over synthetic pictures and over two of his real figures (the capillary beds, the lobule), the geometry on the three sheets, and the sheets from a stand-in
  document. A node render (WeasyPrint, not a browser) of the plate's floats on the three sheets shows the lines following the outline. It has not been printed from Safari, Chrome or an iPhone.
