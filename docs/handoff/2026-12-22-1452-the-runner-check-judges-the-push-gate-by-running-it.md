# the runner check judges the push gate by running it

Logged: 22 Dec 2026 2:55 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** `test-runners-exit.test.ts` looked for the text `--test-force-exit` in `scripts/pre-push.mjs`, and the gate now builds its arguments in `gate-lib.mjs`.
**Fix:** for the push gate the test now runs a file that never ends with the gate's own arguments and expects it to end. The flag was never dropped.
**To test:** `node --test tests/test-runners-exit.test.ts`.
