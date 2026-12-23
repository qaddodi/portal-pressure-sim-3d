# next bleed names its dots at 790

Logged: 23 Dec 2026 1:27 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** after the engine pin move (b1ae6dea) `tests/curve-dot-names.test.ts` failed: the Next bleed chart at 790 px now names its dots, but was still listed as allowed to use numbers and a key.
**Fix:** 790 is off that list, and so is Recompensation at 300, which names its dots again too (the list only goes down).
**To test:** `node --test tests/curve-dot-names.test.ts`.
