# layout test follows the walk change

Logged: 22 Dec 2026 10:24 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the server check on 372f9657 failed one test in `tests/audit-card-layout.test.ts` (the walk reading scrolling lists).
**Fix:** the slide walk change wrote the same rule on two lines, and the test matched the old one-line text. The test now matches the new lines; nothing on screen changes.
**To test:** `node --test tests/audit-card-layout.test.ts`.
