# the print log says why a figure was missed

Logged: 29 Dec 2026 6:22 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the runner prints Decompensation and recompensation without `csph`; here it prints, also slowed and crowded. The run's log gave no reason.
**Fix:** none yet. `scripts/notes-pdf.mjs` now prints the walk's own `[notes]` messages when a talk misses a figure.

**Test:** read the next Notes run's log for that talk.
