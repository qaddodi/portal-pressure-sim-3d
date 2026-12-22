# server gate ninety minutes and slow files get their time

Logged: 22 Dec 2026 12:11 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the server gate's runs on b6411f0e and 9db41115 did not finish: "still running after 3000 s", 746 of 899 test files done. The base is still the last green commit (eea639f7) and about 900 test files now name a changed file, at about 15 files a minute on the runner. `shader-bindings.test.ts`, declared 90 s in `tests/global-slow.json` and run because the diff touches it, was stopped at 240 s both times.
**Fix:** the server's cap is 90 minutes (`CAP_SECONDS`, `scripts/gate-result.mjs`) and the workflow's limit 105. A file known to take S seconds gets a limit of five times S (`fileLimit`, `scripts/gate-lib.mjs`; on the runner, beside three other files, shader-bindings had printed nothing at 240 s and takes 17 s alone on a warm container), so a declared-slow file the change touches can end. A timeout is reported with the file's own seconds. Root cause of the red streak: each red keeps the base where it is, so the diff and the run grow with every push; one complete green moves the base and runs are five minutes again. Open: if the diff keeps growing while red, the run has to be split across runners.
**To test:** `node --test tests/pre-push-gate.test.ts tests/ci-gate-workflow.test.ts`, then the gate/quality status on this commit (up to 90 minutes).
