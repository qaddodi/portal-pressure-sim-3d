# server gate ends inside its time

Logged: 21 Dec 2026 7:15 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the server gate was red on every push since d1a14ad7. `glsl-compile.test.ts` is declared 190 s in `tests/global-slow.json`, but the plan counted it as an unknown 5 s, ran it, and stopped it at 240 s. Each red kept the base at the last green, so the diff grew to 551 test files, more than the runner ends in 1,500 s (07389891: "the gate did not finish").
**Fix:** root cause: the plan's seconds did not read the slow list, and the runner has no memory of test times. The plan now reads the declared seconds (`knownSeconds`), and once a run is late (990 s on the server, `lateFrom`) it starts only tests the change touched or names; the rest are named NOT RUN.
**To test:** `node --test tests/pre-push-gate.test.ts`, then read the gate/quality status on this commit.
