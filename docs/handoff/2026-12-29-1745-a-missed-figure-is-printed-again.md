# a missed figure is printed again

Logged: 29 Dec 2026 5:45 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the server printed Decompensation and recompensation without its `csph` figure (a slow machine; it prints with it here) and published that copy.
**Fix:** `scripts/notes-pdf.mjs` prints a talk with a missed figure up to three times and keeps the fullest copy; one still missing a figure counts as stale, so the next run prints it again.

**Test:** `node --test tests/notes-list.test.ts`. Why the figure missed is not known.
