# gate prints a known red where it ran

Logged: 22 Dec 2026 10:12 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** a quarantined test that fails is printed by the gate as one line (`KNOWN file (seconds)`), without its failure text. The frame cost walk's numbers differ by machine, so its red on the server gate's runner could not be read: after the endoscope change the server ran it (302 s), the walk with the background not run passes there now, the walk with the background made first is still over somewhere, and the log does not say where.
**Fix:** for a known-red file the gate prints the last 40 lines of its output, as it prints 60 for a new failure (`scripts/pre-push.mjs`, `report`). Nothing about what fails a push changes. Also here: the walk's own case in `tests/frame-cost-walk.test.ts` holds that the step tag (", a device of the step before still leaving") reaches the failure line whole.
**To test:** `node --test tests/pre-push-gate.test.ts tests/global-checks.test.ts tests/test-runners-exit.test.ts`; on the server, a Gate run whose diff holds `tests/frame-cost-walk.test.ts` shows the walk's lines under its KNOWN line.
