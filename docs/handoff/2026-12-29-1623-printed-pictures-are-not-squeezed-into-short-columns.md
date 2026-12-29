# printed pictures are not squeezed into short columns

Logged: 29 Dec 2026 4:23 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** five printed talks had a picture about 33 mm wide in an 89 mm column (day p5, tips-doppler p3, treatment p6, masld p3, ncph p10).
Balancing columns lays them again at a set height; a figure too tall for that height was squeezed (lone, down to 0.36) as if the column were a full page, and shrink compounded from one laying to the next.
**Fix:** a column laid at a set height is not "whole" (`notes-lay-core.ts`), and shrink stops at 5/6 of the column (`notes-lay-fit.ts`). lobule and same-gradient layouts recorded again.

**Test:** `node --test tests/notes-pages.test.ts`. The five talks printed here: none under 48 mm, and without the change all five come back. The model plans did not move. The real-page blank record was not re-measured.
