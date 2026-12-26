# audit code faults

Logged: 25 Dec 2026 7:58 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** plain faults from the closing audit that no lecture shows: the app never read the engine's study ledger; a merge to main published nothing; the slide walk started machines on every edit of itself; the "is it live" wait ended early; 26 tests could pass having walked nothing; a few documents and the font licence were wrong or missing.
**Fix:** sync-engine writes src/engine/LEDGER.json and a test holds every binding study row; a main push starts a run on the preview branch; walk.yml skips on push; the wait is 11 minutes; the tests count what they walk; documents corrected and public/fonts/OFL.txt added.
**To test:** `node --test tests/engine-pinned.test.ts tests/bake-workflow.test.ts`. The main handover can only be seen at the next merge to main.
