# the push gate keeps every test result

Logged: 22 Dec 2026 2:50 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** `skin-mesh.test.ts` has 60 tests and the gate's way of running it reported 27 to 44 of them (seen by the test-quality thread). A second new failure in a known-red file, or a skip, could go unnamed and pass.
**Fix:** root cause: under `node --test` with `--test-force-exit` the child process is ended before its report has reached the runner. A single file now runs as `node --test-force-exit <file>` (`runnerArgs`), and a crash exit beside a named red is its own failure (`failuresOf`, `scripts/gate-lib.mjs`).
**To test:** `node --test tests/pre-push-gate.test.ts`.
**Left:** `npm test` and the by-hand full run still use both flags (their pass or fail is right; a name can be lost). A shared sweep run swallows a throw at the top of a file after its first test (node's one-process mode).
