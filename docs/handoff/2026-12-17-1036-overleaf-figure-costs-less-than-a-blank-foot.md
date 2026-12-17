# overleaf figure costs less than a blank foot

Logged: 17 Dec 2026 10:36 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** Ascites p10 ended 73 mm over the foot because the next block (a plate with its figure) did not fit and the run-on version of the sheet lost the judge's vote.
**Fix:** `sheetScore` charged a figure that heads the next sheet (`OVERLEAF`) 0.1 a piece: 0.23 for the run-on page against 0.21 of blank it saved (0.850 against 0.829), so the blank foot won.
It is 0.03 now, so a block's heading and words fill the foot and its figure opens the next sheet (the design lead's float rule). Real pages (letter, layout run): ascites voids 534 to 410 (p10 128 to 0),
hvpg 622 to 189 and 14 pages to 12, carvedilol and tips-complete unchanged, variceal-bleed last page now half empty (the notes' last sheet is not judged), page counts otherwise unchanged.
Still open: next-bleed p3 and p6, ascites p5, p14, p15 (the blank is beside or under a figure, not a foot).
**To test:** `node --test tests/notes-wrap.test.ts` (the new case in the overleaf test), or `npm run notes-pages -- --talks ascites --pages 10 --device letter`: p10 is full.
