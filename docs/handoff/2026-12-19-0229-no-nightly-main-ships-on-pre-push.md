# no-nightly-main-ships-on-pre-push

Logged: 19 Dec 2026 2:29 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** Mohammad: "Forget about nightly runs." The scheduled task "Nightly node-only release check" is switched off (it was due 2:37 AM Eastern). But main's release gate (`scripts/release-gate.mjs`) still needed a green full-suite record (`tests-status.json`, written by the nightly), so main could never ship without one; the pre-push gate printed the record's age as an alarm; AGENTS.md told agents to watch for it.
**Fix:** The gate now asks one thing: did main's files come through the integration branch, where every push passes `npm run pre-push`? HEAD must be on `claude/project-thread-ge1swr`, or its tree must equal a commit's tree that was (a squash). Removed: the nightly scripts and their tests, `release:check`, `tests-record.json`, `docs/nightly-record.md`, the record-age alarm in pre-push and new-failures, the `tests-record.json` paths-ignore entries. Kept for a hand run on a Mac: `scripts/tests-daily.mjs`, `tests-status.json`, `scripts/core-checks.mjs`. AGENTS.md and `docs/release.md` say there is no nightly.
**To test:** `node --test tests/release-gate.test.ts tests/pages-workflow.test.ts tests/bake-workflow.test.ts tests/pre-push-gate.test.ts`.
