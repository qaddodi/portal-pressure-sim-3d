# revert organ keep

Logged: 25 Dec 2026 1:17 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** Server check on 251005e2: the speed guard found body-view drawing passes a frame 3.02 before, 5.97 now.
**Fix:** reverted the merge of 5717c9b3 (organ picture kept while bleeding or running). It goes back to its thread to be made cheaper or to have the cost accepted by Mohammad.
**To test:** `node scripts/speed-guard.mjs --base b6d3e202`.
