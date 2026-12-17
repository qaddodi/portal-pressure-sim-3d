# chart-words-test-tidy

Logged: 17 Dec 2026 10:59 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the push before this one (`chart-words-off-lines`) left six SAAG map pictures in `OPEN_TALL`, "Peritoneal carcinomatosis" over the plot's axis in the narrower alternates.
**Fix:** those alternates no longer exist (the chart-type-scale change drew alternates taller at one width), so no printed SAAG map has the fault; checked on all 1977 drawings, and a wall on the axis in `saag/model.ts` was not needed (the try that moved other names off their dots stays reverted). `OPEN_TALL` removed: the all-chart test now has no exceptions. On the current tip the pass changes 8 drawings in 5 charts by a few px (Next bleed, Treatment, Two inflows, Varices x2); real Next bleed pages with and without it are pixel-identical, since the page picks the base drawing. Pictures: /mnt/project-files/chart-words-off-lines-17dec/.
**To test:** `node --test tests/notes-chart-labels.test.ts`.
