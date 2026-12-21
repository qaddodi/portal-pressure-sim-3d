# Two reds in the server gate's last complete run: the patient-switch end to end and the histories file

Logged: 21 Dec 2026 12:00 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the server gate's last complete run (7654a002) had two reds and hit its 25 minute cap. (1) `engine-client-watch`, "a switch to B that the stall gave up on": the page said "crashed" instead of putting patient A back. The test's worker runs on the test's own thread behind a 150 ms stall, and a load that outlasts 150 ms let the silence timer fire before the answer, queued a timer turn later, was read (reproduced here under CPU load, 3 of 3). (2) `histories.test.ts` timed out at 240 s: the pinned engine plays the refractory ascites course 2.6 times slower (20 s to 52 s), and the file played all 12 courses one after another, plus a 52 s replay (239 s of play, 5 min cold).
**Fix:** (1) the test's core now answers in the turn it makes the answer, as a worker on its own thread can never be overtaken by the page's timer. (2) The test plays the courses at once on up to four threads, as `scripts/gen-histories.mjs` does (cold 71 s, warm 6 s), and its determinism replay uses the first-bleed course (7 s) in place of the ascites one. No assertion was loosened or quarantined. The engine's slower ascites steps are not touched here.
**To test:** `node --test --test-force-exit tests/engine-client-watch.test.ts tests/histories.test.ts` (add `PPS_NO_MEMO=1` to histories for the cold run).
