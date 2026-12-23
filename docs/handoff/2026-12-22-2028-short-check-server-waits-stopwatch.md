# short check server waits stopwatch

Logged: 22 Dec 2026 8:28 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the checks took a long time and ran twice (a long check before a push, then nearly the same on the server). Owner's card, 22 Dec: "All four".
**Fix:**
- `npm run pre-push` is now the short check: typecheck, lint, the test files you changed, a trial build. The server gate runs the rest, speed guard included. `--full` runs it all here.
- Whoever puts work on the preview reads the gate/quality status and fixes or reverts a red.
- The server gate waits for the commit's chart bake before judging (`waitForBake`, `scripts/ci-gate.mjs`), and the bake starts it again only for a commit left amber.
- The printed notes journal test lays its talks on every core (`tests/helpers/pool.ts`): 734 s on record, 311 s measured.
- Stopwatch tests warn in both gates and still fail a run by hand (`stopwatch`, `tests/timing.ts`).

**To test:** `npm run pre-push` (finishes in a few minutes and names what it left to the server); `node --test tests/ci-gate.test.ts tests/pre-push-gate.test.ts`.
