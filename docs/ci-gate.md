# The server-side quality gate

Owner's audit, finding H1 (20 Dec 2026): the only gate was the local pre-push hook, which needs `npm run hooks` and can be skipped with `--no-verify`, and the release gate only checked where a commit came from.

## What runs

`.github/workflows/gate.yml` runs on every non-notes push to `claude/project-thread-ge1swr` (and by hand: Actions > Gate > Run workflow). `scripts/ci-gate.mjs`:

1. picks the base: the newest earlier commit with a complete green `gate/quality` status, else the commit the push replaced, else the parent;
2. runs `node scripts/pre-push.mjs --base <it> --core --json <file>`: the typecheck, the lint, the tests that import what changed, the area sweeps, every fast tree-wide test, and the four core walks always;
3. writes the result on the commit as the status `gate/quality` and in the run's summary page.

The chart numbers and baked files are restored from the Actions caches (the Bake workflow's `enginebakes-`). The tests that read them run only when that data is current.

## Three outcomes, never a silent PARTIAL

| Status | Meaning | Main may ship it |
|---|---|---|
| green `complete: N test file(s)…` | everything the gate selects ran and passed | yes |
| amber (pending) `PARTIAL: N chart-data test file(s) not run…` | the baked numbers were stale (a re-pin, other threads' wording), so the tests that read them did not run | no |
| red `FAILED: …` | typecheck, lint or a test failed (a quarantined test does not fail it) | no |

The Bake workflow starts the gate again when it saves new chart numbers, so an amber commit turns green (or red) by itself. The run's summary and an `::warning::` annotation say PARTIAL in words.
The gate ends itself: at most 90 minutes (`CAP_SECONDS`, `scripts/gate-result.mjs`; the workflow's own limit is 105; 22 Dec: about 900 test files named a changed file and 50 minutes ended at 746 of them), and once it is late it starts only tests the change touched or names (`lateFrom`, `scripts/gate-lib.mjs`). An ordinary push takes about five minutes; the long run is for the first push after a red streak, when the diff against the last green is large (21 Dec: 634 files, no run could end in 25 minutes, so none could turn green).
Left out by design (named in the summary, not PARTIAL): tests that reach the change deeper than the depth budget, files over 45 s, files past the time budget, and the slow tree-wide tests in `tests/global-slow.json`.

## Main

`scripts/build.mjs` on `main` (the Pages workflow's live build) requires, besides the existing release gate (HEAD is on the integration history or has its files), a complete green `gate/quality` on HEAD or on an integration commit with the same code (`codeTree`: every tracked file except notes, `tests-status.json` included in notes). No token or an unreadable answer is a refusal. A refused main ships nothing and `/` keeps redirecting to `/preview/`; the preview still deploys. When the gate finishes green on code main already holds, it starts the Pages deploy again.

The preview is not held back by the gate (fast previews, owner 23 Nov); its commit shows the status on GitHub.

## One list of known red

`tests/quarantine.json` (owner, reason, expiry within 14 days) is the one list of known-red tests. `tests-status.json` is the last by-hand full run: each failing file in it is either quarantined, re-run green since (`rechecked.results` in the record), or unaccounted, and every gate summary says which. The full suite still runs only by hand (`scripts/tests-daily.mjs`).

## What this does not do

It cannot make branch protection: for the gate to block a merge in GitHub itself, the owner turns on a ruleset requiring the `gate/quality` status. It does not run the whole suite (98 minutes).
