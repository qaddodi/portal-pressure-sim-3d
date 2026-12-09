# Ascites after LVP (the course chart for the ascites reading)

**Approved 3 Dec 2026: mock B, "Quiet bands"** (Mohammad: "B"). Reference pictures: `ascites-course-mocks-mac.png`, `ascites-course-mocks-iphone-440.png` (the B cell). Built in `src/ui/charts/curve/course-frame.ts` (`graded`), pinned by `tests/course-zone-bands.test.ts`.

Traits:
- No red, no amber, no green: the Small / Moderate / Large bands are one neutral grey (the text colour at 0, 4.5 and 9 percent) that deepens with the grade. The grades are volumes, not ratings.
- Hairlines at the cut-offs (1.5 L and 5 L), the numbers on the lines (`text-2`), the 0 in `text-3`.
- Each grade named in the left margin, inside its own band, in the middle of the band (`text-3`, left aligned). Never floating on the plot.
- "Tense ascites" stands above its dot; "Refills" under the rising line. The header repeat (ASCITES L, PPG) is not part of this chart: it belongs to the data card header, which other threads own.
- Only the ascites reading is graded. Every other course reading keeps its rating colours.

Rejected: A (Ruler, no tint) and C (End reading, values at the line ends): not chosen. The red wash itself was a defect (a null "deep" state read as present, so every band took the Large red), fixed 4f494c14 for all course charts.

## The slide's own chart has no bands (9 Dec 2026)

The Ascites after LVP slide on the summary card is told `zones: false` (the grades are not volumes), so it draws no grade bands and no grade words. Its plot is the panel and nothing else. It was painted one green wash: with no cut-offs the layout still returned one band from 0 to the top of the scale rated "ok", and `courseFrame` painted it. Fixed in `course-frame.ts` for every course; pinned by `tests/course-zone-bands.test.ts` (every reading, four widths, every course in the decks). The series colours (grey refill, pink diuretics, blue diuretics with TIPS), gridlines and words are unchanged. Pictures: `ascites-lvp-no-bands-before-after-mac.png` and `-iphone-392.png` (before left, after right; rendered in node from the app's own frame code, not a browser).
