# the server check compares with the newest green commit

Logged: 22 Dec 2026 1:15 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the server check still took long: at e05f5409 it planned 1,275 test files for 647 changed files, though the preview had been green at 8c59033f, 88 files back.
**Fix:** root cause: it looked for the last green commit down first parents only, and the merge thread's merges put the preview's own green commits on the other side. It now looks through every parent (`ancestorsOf`, `scripts/gate-result.mjs`).
**To test:** `node --test tests/ci-gate.test.ts`; on a server run, the plan job's "judging ... against" line names the newest green commit.
