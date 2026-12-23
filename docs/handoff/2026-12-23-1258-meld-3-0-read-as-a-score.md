# meld 3.0 read as a score

Logged: 23 Dec 2026 12:58 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** `tests/ten-years-scores.test.ts` read "MELD 3.0" (the score's name, in the Day 0 speaker note) as "a MELD of 3" and failed. The slide itself is right.
**Fix:** the test skips a number followed by a decimal point and a digit; the quarantine entry that came in with the engine pin move is removed.
**To test:** `node --test tests/ten-years-scores.test.ts`.
