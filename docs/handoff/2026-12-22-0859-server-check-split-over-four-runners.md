# server check split over four runners

Logged: 22 Dec 2026 8:59 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the server check ran every test file on one 4-core runner: about 11 minutes for an ordinary run, 43 to 87 after a red streak, so it lagged behind the threads' pushes. Setup is 20 s of that; the rest is test files.
**Fix:** `gate.yml` runs `plan` (one commit and base), four runners that each take a share of the same planned list (`pre-push.mjs --shard i/4`, `scripts/gate-shard.mjs`), then `verdict`, which writes the one `gate/quality` status. Same test selection and budgets as before; a runner that does not report, or shares that do not add up, is red. Runs are queued per branch.
**To test:** `node --test tests/ci-gate.test.ts tests/ci-gate-workflow.test.ts`; then the Gate run's page under Actions (four `gate` jobs and a `verdict`). No change in the app.
