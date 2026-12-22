# merge lane pin the two inflows printed figure

Logged: 22 Dec 2026 2:45 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the new printed-notes wording pair types the deck's 40%, a figure the clinical guard had not pinned for that file.
**Fix:** pinned in `tests/clinical-figures-inventory.json` (two lines, the same model output the deck already states).
**To test:** `node --test tests/clinical-facts.test.ts`.
