# frame cost walk set aside again server runner

Logged: 22 Dec 2026 7:58 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** my push 2e3b8efa took the frame cost walk out of `tests/quarantine.json` after it passed 8 of 8 on a cloud container with ceilings held at the machine's measured speed.
On the server gate's runner it then failed 2 of 3 runs, so the gate went red on 2e3b8efa and af3bcb7f: `scene probes` while the TIPS procedure opens, 8.6 ms of 7.3 at speed 1.04 and
10.2 of 9.2 at speed 1.32 (once `scene shapes` 17.6 of 16.5).
**Fix:** reverted first: the entry is back with its own dates (20 Dec to 27 Dec, not moved) and today's reason. The speed rule (his ruling) stays. Root cause still open: that frame
is the first run of the endoscope's layout (`scope.lay`), new code to the process on that frame, and on the runner it costs more than the calibration kernel's speed accounts for.
The cure the test itself names is to make it ahead in the background (`scene/prepare.ts`); not built yet.
**To test:** `node --test tests/pre-push-gate.test.ts`; the server gate's status on this commit.
