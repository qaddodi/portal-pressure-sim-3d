# frame cost walk quarantine note names the cause

Logged: 22 Dec 2026 9:26 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the frame cost walk's entry in `tests/quarantine.json` still gave the old reason (the endoscope's first layout costing more on the server gate's runner than the measured speed accounts for). The server run on bada8a75 did not run the walk at all: a push runs it only when the push touches the walk's own files, so the cure had no reading from the runner.
**Fix:** the entry's `why` names the cause found and cured in bada8a75 (the endoscope's shaft written every frame it travelled) and what the entry now waits for: three passes of the walk on the server gate's runner. The dates are not moved (expires 27 Dec). Touching the entry also makes the gate run the walk on this commit, so its runner reading can be read from the gate's log.
**To test:** `node --test tests/pre-push-gate.test.ts` (21 pass).
