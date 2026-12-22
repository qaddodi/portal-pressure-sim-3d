# frame cost walk leaves the set-aside list

Logged: 22 Dec 2026 11:06 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the frame cost walk (`tests/frame-cost-walk.test.ts`) was the last entry in `tests/quarantine.json`, set aside 20 Dec and due 27 Dec. Its causes are cured (the camera's floor 7cb9f323, the Sinusoid's cheaper builds 05fe5c79, ceilings held at the machine's measured speed 2e3b8efa, the endoscope's shaft written once per path bada8a75 and made ahead 260d8c92), but it had still failed on the server gate's runner, so the entry stayed until the runner passed it three times.
**Fix:** the entry is removed, so the walk fails a push again like any other test and the list is empty. The server gate's runner passed it three times running on 72869d60 (22 Dec, 10:12, 10:24 and 10:47 AM Eastern: 139 s, 248 s with one re-walk, 144 s); the one failure before those (10:01 AM, 6266288b) had no text printed. Here, on the preview tip 6ea0b33a, the whole file passed at its first try (372 s). No ceiling in `tests/budgets.json` changed.
**To test:** `node --test tests/frame-cost-walk.test.ts` (3 to 6 minutes); `node --test tests/pre-push-gate.test.ts`. If the walk goes red on the server, its failure line names the part, the step and the machine's speed: that is a slow frame to find, not an entry to put back. Could still be wrong: a first-run frame on a slower runner (the Doppler's first place search is cold in some walks).
