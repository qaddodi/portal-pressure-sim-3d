# printed notes faster and the page one waiting screen

Logged: 22 Dec 2026 12:58 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

His pick, 22 Dec: "for the make printed notes faster/elegent: speed + screen B; don't change the pages".

**Problem:** laying the pages was searched on the device every time, up to 15 s past the first try, and a second Print notes did it all again. The waiting screen was a bar and a percent.
Varices never used the layout recorded for it: an organ's caption took the room of the "Varices" name in three figures, and the record's place counted the letters inside pictures.
**Fix:** every talk has a recorded layout, laid in one pass (`src/ui/deck/notes-recipes.json`, `scripts/notes-recipes.mjs --own`). A second Print notes of the same talk reopens the finished PDF (`pdf-keep.ts` findPdf).
The waiting sheet is his screen B: page 1 with its real words, its figures arriving in place, the page count and "Drawing figure 5 of 20" (`figures/run.ts`, `figures/first-page.ts`), for a talk and for the Complete Book.
On paper the organ captions are drawn last, so "Varices" keeps its name (`scene/labels/notes-names.ts` paperOrder).
**What differs on paper:** the look is the same. Page breaks are now the fuller layout a quick device reached, the same on every device; a slow device used to stop at a looser one.
**To test:** Print notes on Measuring HVPG and PPG, watch page 1 fill in, then print it again: the PDF should open in a second or two. Varices: the figures say "Varices".
**Tests:** `node --test tests/notes-knobs.test.ts tests/notes-cover.test.ts tests/pdf-keep.test.ts tests/organ-caption-paper.test.ts tests/notes-figures-mounts.test.ts`
**Not proven:** Safari has not been run, and no time was taken on a real phone or Mac. After a deck's words change, run `node scripts/notes-recipes.mjs <talk> --own` (docs/notes-layout-handoff.md).
