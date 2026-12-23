# walk opens a late talk

Logged: 22 Dec 2026 9:32 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the first walk on the free machines read every iPhone slide (1,021 steps, under 2 minutes). Walked alone, the HVPG talk failed as "0 of 18 reached".
Three warnings read a hidden 00.0 as a second pressure.
**Fix:** the walk's waits counted page time, so 25 s was 1.25 s at speed 20: they now count real time. The zeros behind a rolling number are not read as words.
**To test:** `node --test tests/layout-check.test.ts tests/review-pack.test.ts`, then `npm run layout-check -- --sizes iphone --talks hvpg`.
