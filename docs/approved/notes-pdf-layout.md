# Full notes on paper: the two-column journal page (approved by Mohammad, 1 Dec 2026)

Reference: `notes-pdf-layout.png` (this folder), page 2 of the Collaterals and varices full notes as built. In project files: `reviews/2026-12-01-notes-pdf/RECS.md`
(rec 1, the top pick, with recs 2 to 6), the mock PDFs `mocks/*-option1-two-columns.pdf` and the side by sides `*-today-vs-option1.png`.

Code: `src/ui/deck/handout.ts` (`blockHTML`, `picturesHTML`, `paper()` and the sheet rules), `src/ui/deck/notes-pages.ts` (the sheets: `pack`, `paginate`),
`src/ui/charts/ladder/LaddersCard.tsx` (on paper, no phone strip and no stations line).
Tests: `tests/notes-print.test.ts` (the print rules), `tests/notes-pages.test.ts` (the filling rule, the sheet against Letter and A4) and `tests/notes-charts.test.ts` (every
block of every talk: its top, the order, each patient once).

## His words
- 1 Dec 9:30 AM ET: "i'm sure those can be better in terms of making them use the space better and not 10000 pages per deck; even the distribution of the figures can be better
  somehow ... need to rethink it to be so much better. have him give us recs"
- 1 Dec 9:57 AM ET, on the decision card "Which full notes layout should we build?": "Two columns, recs 2 to 6". The option read: "Journal page: 580 to 260 pages, charts at
  today's size, Say under the title, each patient once."
- 1 Dec 10:34 AM ET, on a8b1a930: "hmmm i don't think it worked 2 columns". Cause: Safari prints CSS columns as one column (WebKit bugs 122214, 156300, 187610). Since then the
  notes tab lays the two columns out itself, as sheets.

## Traits (the spec)
- The full notes print in **two columns** (13 mm margins, 7 mm between them). The paper is the reader's (Letter or A4); the page sets only its margins.
- **The notes tab lays the columns out itself**, never with CSS columns: it fills two fixed columns on a 182 x 250 mm sheet (inside both Letter and A4) and prints one sheet a
  page. On screen, Full notes shows the same sheets, so what the tab shows is what prints (scaled to fit on a phone). A saved file, which runs no script, falls back to CSS
  columns.
- A paragraph of background breaks between sentences at a column foot; the rest starts the next column.
- **A chart fills its column**, at the width it always printed (82 mm is a column). No chart is shrunk and nothing stands empty beside one.
- The cover is a band across both columns at the top of page 1. Slide 1 starts under it.
- Each block: a small line with the kicker and the minute ("Varices · 2 min"); the title in the serif with the **slide number in the title line**, in the soft ink ("3 Esophageal
  varices drain to the azygos vein"); the Do line; the **line to say right under the title** (10 pt), as on the run sheet; then On screen and the chart; then the background
  (8.3 pt), "Ask the room" on the picked slides, and the sources.
- **The top of a block stays whole** (small line, title, Do, say line, On screen, chart). The background, the question and the sources flow on into the next column. A block is
  a plain block, never a grid with a number gutter.
- A slide of **more than two pictures** (the six-patient ladders: Sites 10, Where is the resistance 7, Same gradient 6) lets them flow one by one after its top, each whole.
  **Each patient prints once**: the profile only, without the phone's one-line ladder and without the bare stations line.
- No "Say" and no "Background" label on paper (the type tells them apart). "Ask the room" keeps its label.
- "Questions you may get" and "Check what you remember" run on in the same columns, with no forced new page.
- Type: title 11.5 pt serif, say line 10 pt, On screen 8.2 pt, background 8.3 pt, Do 7.8 pt, small line 7.5 pt.
- Page counts as built (WeasyPrint, which gave today's code 13 and 16 pages where Safari gave 15 and 16): all 42 talks 580 to 260 pages; Collaterals 13 to 6, Sites 16 to 7,
  HVPG 13 to 6, TIPS complete 25 to 12. All 42 talks render the same as the mock.
- The run sheet is unchanged (`print-notes.md`).

## Rejected
- B, the chart beside the words in one column (lines about 130 characters; Sites 13 pages).
- C, today's one column with the waste trimmed (Sites 16 to 15 pages).
- The old page (1 Dec, 3d1557a5 to e3d829ee): one 164 mm column, a 13 mm number gutter, the chart alone in the left half, a block never split, so a page foot went blank,
  and the quick check on a page of its own.

## Differences from the mock
- a8b1a930 rendered the same as the mock on all 42 talks in WeasyPrint, but Safari printed it as one column. The sheets print the mock's columns, type and order; a column
  breaks a paragraph between sentences, not between lines, so a talk can take one page more than the mock (Collaterals 7 against 6).
- In the mock the strip and the stations line were taken out of the page afterwards; in the build the ladder card does not draw them on paper.

## Not built
- The Background trim (print notes 3A; this review's rec 7, question 4): his call, not yet answered.
