# server quality gate workflow main refuses without green

Logged: 20 Dec 2026 8:02 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** audit H1: nothing on the server judged a push; `--no-verify` or a missing `npm run hooks` skipped the only gate, and main's release gate checked only where a commit came from.
**Fix:** `gate.yml` runs `npm run pre-push` plus the four core walks on every non-notes push to the integration branch, judged against the newest earlier commit with a complete green status, and writes the commit status `gate/quality` (green `complete`, amber PARTIAL when chart-data tests could not run, red `FAILED`). Main's build (`scripts/build.mjs`, `scripts/gate-record.mjs`) refuses code with no complete green status on it or on an integration commit with the same code; no token or an unreadable answer is a refusal. The Bake workflow starts the gate again when it saves new chart numbers. The preview deploy is not held by the gate (owner's pick). Owner allowed this on 20 Dec; it replaces the "no tests on Actions" rule for this one workflow (`docs/decisions.md`, `docs/ci-gate.md`).
**To test:** `node --test tests/ci-gate-workflow.test.ts tests/ci-gate-record.test.ts tests/ci-gate.test.ts`; after the push, Actions > Gate shows a run and the commit shows a `gate/quality` status; `/` (main) refuses a commit without one.
