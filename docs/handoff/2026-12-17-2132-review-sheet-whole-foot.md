# review-sheet-whole-foot

Logged: 18 Dec 2026. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** Ascites p19 (review questions) ended its left column 33 mm short while question 9, 24 mm tall, stood at the head of the right column. Cause: a sheet holding only review questions was laid from the start with room kept in its foot for the colophon (`endOnly` in `laySheet`), the colophon is given back when the sheet does not end the notes, and nothing is laid again, so the columns were filled against a foot 7 mm shorter than the one printed (question 9 missed by 0.8 mm).
**Fix:** `laySheet` no longer keeps the room from the start; the sheet that ends the notes is already laid again with the room kept when the colophon runs it over (`pass`, "close"). Test in `tests/notes-end.test.ts` (30 stand-in questions, three lengths: no column ends with room for the next question; fails on the old code).
**Real pages** (`npm run notes-pages`, Letter, merged with c1d6d69d2; blank runs of 15 mm or more per column, summed): Ascites 715 to 665 (p19 now full), Hvpg 185 to 164 (12 pages both; p12 gains, p10 foot gains one 15 mm run), Ten years 394 (same as c1d6d69d2; on 673d9ca0e alone this change took it 411 to 327, the other push's wide-algorithm fix reaches the same pages), Variceal bleed 338, Encephalopathy 137, Carvedilol 520, Next-bleed 410, Tips-complete 405, Where-resistance 119: identical.
**Not fixed:** Ascites p4 right foot 41 mm: the next block (8-9) opens with a heading (3 lines) and two key paragraphs, about 59 mm before its figure, so nothing smaller fits; it needs a ruling on splitting that lead.
**To test:** `npm run notes-pages -- --talks ascites,ten-years --pages all --device letter` and look at the last review sheets.
