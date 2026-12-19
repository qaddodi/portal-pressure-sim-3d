# Full notes on paper: the two-column journal page (approved by Mohammad, 1 Dec 2026)

Reference: `notes-pdf-layout.png` (this folder), page 2 of the Collaterals and varices full notes as built. In project files: `reviews/2026-12-01-notes-pdf/RECS.md`
(rec 1, the top pick, with recs 2 to 6), the mock PDFs `mocks/*-option1-two-columns.pdf` and the side by sides `*-today-vs-option1.png`.

Code: `src/ui/deck/handout.ts` (`blockHTML`, `picturesHTML`, `paper()` and the sheet rules), `src/ui/deck/notes-pages.ts` (the sheets: `pack`, `paginate`),
`src/ui/charts/ladder/LaddersCard.tsx` (on paper, no phone strip and no stations line).
Tests: `tests/notes-print.test.ts` (the print rules), `tests/notes-pages.test.ts` (the filling rule, the sheet against Letter) and `tests/notes-charts.test.ts` (every
block of every talk: its top, the order, each patient once).

## His words
- 1 Dec 9:30 AM ET: "i'm sure those can be better in terms of making them use the space better and not 10000 pages per deck; even the distribution of the figures can be better
  somehow ... need to rethink it to be so much better. have him give us recs"
- 1 Dec 9:57 AM ET, on the decision card "Which full notes layout should we build?": "Two columns, recs 2 to 6". The option read: "Journal page: 580 to 260 pages, charts at
  today's size, Say under the title, each patient once."
- 1 Dec 10:34 AM ET, on a8b1a930: "hmmm i don't think it worked 2 columns". Cause: Safari prints CSS columns as one column (WebKit bugs 122214, 156300, 187610). Since then the
  notes tab lays the two columns out itself, as sheets.
- 1 Dec 10:52 AM ET, on 1a0b1119: "when i try to print the notes, they don't really appear exactly like the preview in the website? you know?" (his Safari print preview: 12 pages for
  6 sheets). Cause: Safari, with its headers and footers on, keeps about 18 mm above and below the page margins for them, so a Letter page holds 216 mm, and a 250 mm sheet ran
  onto a second page; page 1 also kept the screen's 56 px between the run sheet and the full notes. 14c7f3eb made a sheet 210 mm; since the follow-up a sheet is the whole page
  (the page asks for its paper and no margin, so no browser prints a header or footer of its own) and carries its own margins, head and foot.
- 1 Dec 10:53 AM ET: "the slide print outs should have my copyright", "and me as author", "Mohammad Almeqdadi, MD".
- 1 Dec 11:55 AM ET: "for algorithms from Baveno, we should be able to include the FULL algorithm not abbreviated one in the notes. do it right". 11:57 AM, his Carvedilol
  print (9 pages): page 1 was the cover alone, the algorithms printed as the small map. 11:59 AM: "for the print notes; forget about the run sheet; who cares". 11:59 AM: "honestly;
  those PDF notes are NOT presenter facing, but they're LEARNER facing", "change the wording as such". 12:00 PM: "and forget about 0 min and before and DO case first etc etc",
  "and whatever cards we can add to the notes would be perfect to follow along".

## Traits (the spec)
- The full notes print in **two columns** (13 mm margins, 7 mm between them) on US Letter only (owner, 16 Dec 2026; see "One paper" below). Until 16 Dec the sheet followed the reader's language (Letter or A4); that is history.
- **The notes tab lays the columns out itself**, never with CSS columns: it fills two fixed columns on a sheet that **is the page**: the page asks for its paper and no margin
  (`@page { size; margin: 0 }`), so no browser has room for a header or a footer of its own, and the sheet draws its margins, a running head from page 2 (the talk's title and
  "Speaker notes") and its foot itself. Chrome, Safari on a Mac and a saved PDF fill the page the same way. iPhone and iPad ignore page rules; the saved PDF is Letter on every device (until 16 Dec an iOS sheet was a smaller 186 x 212 mm box; that is history). On paper nothing sits above a sheet
  and nothing scales it. On screen, Full notes shows the same sheets, so what the tab shows is what prints (scaled to fit on a phone: `--sheet-fit` on the notes section, whose zoom reads it, `handout.ts` sheetFit; until 1 Dec the zoom read it on the page body, where it was never set, so an iPhone showed the sheet at full size, cut off at its right edge). A saved file, which runs no script, falls back to CSS
  columns.
- A paragraph of background breaks between sentences at a column foot; the rest starts the next column.
- **A chart fills its column**, at the width it always printed (82 mm is a column). No chart is shrunk and nothing stands empty beside one.
- The cover is a band across both columns at the top of page 1. Slide 1 starts under it. Under the title, the author: **Mohammad Almeqdadi, MD** (words.ts AUTHOR, the
  name the menu credits), then the kind of talk, the slides and the minutes.
- **Every sheet ends with his copyright line**, "© 2026 Mohammad Almeqdadi, MD" (words.ts CREDIT, the app's own credit), with the page number ("2 of 5") on the right, in small soft type at its foot, on screen and on
  every printed page (inside the sheet, since Safari prints no page-margin text of ours).
- **The notes are the learner's** ("Lecture notes", not speaker notes): the cover, the running head, the page title and the saved file say Lecture notes. Each block: a small
  line with the slide's part of the talk ("Varices"), **no minute**; the title in the serif with the **slide number in the title line**, in the soft ink ("3 Esophageal varices
  drain to the azygos vein"); the slide's key line right under the title (10 pt), which is **the card's own line** with its readings (since 1 Dec, "NO repetitions. At all.": the speaker's say line, which retold the card, stays in the Presenter view); then the rest of what is on the slide (the case, the caveat, any reading the words do not already print) and the chart; then the background (8.3 pt), the picked questions
  under "Question" with their answers, and the sources. **No Do line** and no sentence telling the speaker what to press ("Step through it with Next" is left off the page).
- **The top of a block stays whole** (small line, title, key line, what is on the slide, chart). Only a top too tall for its empty column breaks, between its parts: its words
  end the column and its chart heads the next, rather than run off the page or leave a column empty (his Carvedilol print: page 1 was the cover alone, slide 1 too tall for the
  room under it).
- **Every Baveno algorithm prints whole**, never the small map: on paper a tree is laid out with 84 px a branch (the screen's 104 px is for a screen) and a score, grid or ladder
  card at its wide 420 px, then drawn at the column's width; the smallest word is about 7.5 pt (`model.ts` paperWidthOf, `frame.ts` pathFrame `paper`; `tests/path-paper.test.ts`).
- A slide of **more than two pictures** (the six-patient ladders: Sites 10, Where is the resistance 7, Same gradient 6) lets them flow one by one after its top, each whole.
  **Each patient prints once**: the profile only, without the phone's one-line ladder and without the bare stations line.
- No "Say" and no "Background" label on paper (the type tells them apart). A picked question carries the label "Question".
- "More questions" (headed "Check yourself", every other slide's question with its answer and slide number) and "Check what you remember" run on in the same
  columns, with no forced new page.
- Type: title 11.5 pt serif, key line 10 pt, what is on the slide 8.2 pt, background 8.3 pt, small line 7.5 pt.
- Page counts as built (WeasyPrint, which gave today's code 13 and 16 pages where Safari gave 15 and 16): all 42 talks 580 to 260 pages; Collaterals 13 to 6, Sites 16 to 7,
  HVPG 13 to 6, TIPS complete 25 to 12. All 42 talks render the same as the mock.
- No run sheet and no Run sheet / Full notes control since 1 Dec ("forget about the run sheet"; `print-notes.md`): Print notes opens straight on these notes.

- **No repetitions** (owner, 1 Dec 2026, 1:56 PM ET, on slide 1 of The portal circulation: "The pDF notes have repetitions? Why? NO repetitions. At all."). Each slide says each
  thing once: the background carries only what the card does not say (the Background trim, question 4, answered by this), and a reading printed in the words is not printed again
  as a tile. `tests/notes-no-repeats.test.ts` reads every block of every talk with the build's numbers (`tests/notes-repeats.ts`; `node tests/notes-repeats.ts <talk> --blocks`).

## Rejected
- B, the chart beside the words in one column (lines about 130 characters; Sites 13 pages).
- C, today's one column with the waste trimmed (Sites 16 to 15 pages).
- The old page (1 Dec, 3d1557a5 to e3d829ee): one 164 mm column, a 13 mm number gutter, the chart alone in the left half, a block never split, so a page foot went blank,
  and the quick check on a page of its own.

## Differences from the mock
- a8b1a930 rendered the same as the mock on all 42 talks in WeasyPrint, but Safari printed it as one column. The sheets print the mock's columns, type and order; a column
  breaks a paragraph between sentences, not between lines, so a talk can take one page more than the mock (Collaterals 7 against 6).
- In the mock the strip and the stations line were taken out of the page afterwards; in the build the ladder card does not draw them on paper.

## Update, 13 Dec 2026
A block with a figure opens with a plate across both columns, the figure melted into the paper and the words round it, and goes on in the two columns under it (`notes-wrap.md`); every other block is laid as above.

## Not built


## One paper (16 Dec 2026)
Owner: "notes should be standardized pdf letter size ONLY". The notes print on US Letter, 215.9 x 279.4 mm, 15/15/17 mm margins, and nowhere else: no A4 chosen from the reader's language, no smaller 186 x 212 mm sheet for the iOS print dialog (the PDF is made by the app, `notes-pdf.ts`, and is Letter on every device). `tests/notes-sizes.test.ts` pins it.
