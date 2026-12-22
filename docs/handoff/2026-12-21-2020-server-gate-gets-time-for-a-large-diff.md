# server gate gets time for a large diff

Logged: 21 Dec 2026 8:20 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** after b89b31ea the server gate still did not finish (f34ae760): no test failed in 528, but the run was stopped at 1,500 s. The base is still the last green commit (eea639f7), 211 changed files back, and 634 tests name a changed file; those always run.
**Fix:** root cause: the cap was sized for an ordinary push, so after a red streak no run could end and none could turn green. The server's cap is now 50 minutes (`CAP_SECONDS`, `scripts/gate-result.mjs`) and the workflow's limit 60. An ordinary push still takes about five. Once one run is green the base moves and runs are short again.
**To test:** `node --test tests/ci-gate-workflow.test.ts`, then read the gate/quality status on this commit (up to 50 minutes).
