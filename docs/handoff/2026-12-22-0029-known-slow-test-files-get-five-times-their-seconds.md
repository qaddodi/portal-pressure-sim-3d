# known slow test files get five times their seconds

Logged: 22 Dec 2026 12:29 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** 9b79c45a gave a known-slow test file three times its seconds on the server gate: 270 s for `shader-bindings.test.ts`, which had printed nothing at 240 s there (it takes 17 s alone on a warm container, beside three other files on the runner far longer).
**Fix:** five times (`fileLimit`, `scripts/gate-lib.mjs`): 450 s for it. If it still does not end there, the next step is to read what it waits for on the runner.
**To test:** `node --test tests/pre-push-gate.test.ts`; the gate/quality status on this commit.
