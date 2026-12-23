# server check waits for the charts before chain tests

Logged: 22 Dec 2026 11:54 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** a server run that starts before the chart bake lands went red on `slides-rest-with-no-input.test.ts` ("TIMED OUT after 600 s", run 51103028550).
**Fix:** root cause: the gate held back only tests that reach `tests/baked-decks.ts`. Those reading through `tests/chain-results.ts` then ran every talk live. On a runner both now wait for the charts (PARTIAL), and the Bake workflow runs the gate again when they land. A local push is unchanged.
**To test:** `node --test tests/ci-gate.test.ts`.
