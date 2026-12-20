# gate first run fixes docs exist ignored paths status retry

Logged: 20 Dec 2026 8:17 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the first Gate run (e8400b0e4) did its job and showed two faults. `tests/docs-exist.test.ts` failed on a fresh clone because AGENTS.md names `public/baked`, a gitignored bake output that exists only after a bake (it passed on every machine that had baked). And the run could not post its result: the 5-minute-old connection was dead (EPIPE), so no `gate/quality` status was written.
**Fix:** a gitignored path named in AGENTS.md or interfaces.md counts as existing (a generated output is no stale reference; one more case in the existing test). `scripts/ci-gate.mjs` makes a failed GitHub request again on a fresh connection, up to 4 times. The `clinical-facts` quarantine entry is deleted: the Gate run showed it passing.
**To test:** `node --test tests/docs-exist.test.ts`; Actions > Gate on this push: the run's summary page says complete or PARTIAL (chart numbers still baking) and the commit carries a `gate/quality` status.
