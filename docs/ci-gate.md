# Quality gate: what is checked, what is NOT RUN, and where the red is owned

Owner's audit, finding H1 (20 Dec 2026): the only gate is the local pre-push hook (needs `npm run hooks`, can be skipped with `--no-verify`), the release gate checks only where a commit came from, and the failure record and the quarantine list disagreed.

## In the repo now (no GitHub Actions)

- **PARTIAL is loud.** A `npm run pre-push` run that could not run the tests that read the baked chart data ends with a banner (`PARTIAL, NOT FULLY CHECKED: N test file(s) ... did NOT RUN`). `--strict` makes PARTIAL a failure. `--json <file>` writes what ran, what failed and every NOT RUN list (charts, depth budget, slow, time budget, sweeps, slow tree-wide) as data; `--core` always runs the four core walks.
- **One list of known red.** `tests/quarantine.json` (owner, reason, expiry within 14 days) owns every known-red test file. `tests-status.json` is the last by-hand full run (18 Dec); its `rechecked` block says which of its failing files were run again alone on 20 Dec at `ddd2dda` (pass, `removed` when the file is gone, or still red and quarantined). Each pre-push run prints where that stands (`known red, one list`), and `scripts/gate-result.mjs` `reconcileRecord` is the rule: a recorded failure is quarantined, re-run green, or unaccounted.
- The record is a snapshot, never a gate (owner, 19 Dec): nothing reads it to refuse a push.

## Ready as a patch, not applied (owner, 20 Dec: leave GitHub Actions alone for now)

`/mnt/project-files/gate-patch-20dec/gate-workflow-and-main-enforcement.patch` adds the server side: `gate.yml` (the pre-push gate plus the core walks on a runner, writing the commit status `gate/quality`: green `complete`, amber PARTIAL, red `FAILED`), `scripts/ci-gate.mjs`, `scripts/gate-record.mjs`, a `bake.yml` step that runs the gate again when new chart numbers land, `statuses: read` in `pages.yml`, and main's build refusing code without a complete green status. Nothing in it touches the preview deploy.
