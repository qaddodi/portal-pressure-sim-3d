# The server-side quality gate

Owner's audit, finding H1 (20 Dec 2026): the only gate was the local pre-push hook, which needs `npm run hooks` and can be skipped with `--no-verify`, and the release gate only checked where a commit came from.

## Check once (owner, 22 Dec, card "All four")

A push runs the short check (`npm run pre-push`: typecheck, lint, the content check, the test files it changed, the quickest tests that name a changed file within 90 s, a trial build). Everything else runs here, once, after the push. So a fault can sit on the preview until the gate reports it: whoever pushed there reads `gate/quality` and fixes or reverts a red. `npm run pre-push -- --full` runs a local push the way a runner does.

## What runs

`.github/workflows/gate.yml` runs on every non-notes push to `claude/project-thread-ge1swr` (and by hand: Actions > Gate > Run workflow), as `scripts/ci-gate.mjs` in three steps:

1. `plan` first waits for the commit's own chart bake (at most `BAKE_WAIT_SECONDS`, `scripts/gate-result.mjs`; a push the bake ignores is not waited for), then picks the commit and the base once: the newest earlier commit with a complete green `gate/quality` status (looked for through every parent, so a merge does not hide it), else the commit the push replaced, else the parent;
2. eight runners each run `node scripts/pre-push.mjs --shard i/8 --base <it> --core --json <file>`: the typecheck, the lint and the content check (runner 1), and a share of the tests that import what changed, the area sweeps, every fast tree-wide test and the four core walks always;
3. beside them, `browser` builds the app and walks it in Chromium and in WebKit with the figure drawn (`docs/browser-check.md`); anything but success from it turns the status red;
4. `verdict` joins the eight results and writes the one status `gate/quality` and the run's summary page.

Every runner works out the same list from the same commit and takes its own share (`scripts/gate-shard.mjs`, balanced by `tests/shard-seconds.json`, which never chooses what runs). The verdict is red if a runner did not report, planned a different list, or the shares do not add up to the list. A file in `tests/serial-lane.json` still runs alone, after the other files on its runner. Standard runners are free and unlimited on a public repository.

The chart numbers and baked files are restored from the Actions caches (the Bake workflow's `enginebakes-`). The tests that read them run only when that data is current. On a runner the tests that read every talk's chain results (`tests/chain-results.ts`) wait too (`chartRoots`, `scripts/gate-shard.mjs`): run live they time out.

## Three outcomes, never a silent PARTIAL

| Status | Meaning | Main may ship it |
|---|---|---|
| green `complete: N test file(s)…` | everything the gate selects ran and passed | yes |
| amber (pending) `PARTIAL: …` | the baked numbers were stale (a re-pin, other threads' wording) so the tests that read them did not run, or a late run never started some files | no |
| red `FAILED: …` | typecheck, lint or a test failed (a quarantined test does not fail it) | no |

The gate waits for the bake, so this is rare; the Bake workflow starts it again only for a commit left amber (or one no gate run is judging), and that commit turns green (or red) by itself. The run's summary and an `::warning::` annotation say PARTIAL in words.
The gate ends itself: at most 90 minutes (`CAP_SECONDS`, `scripts/gate-result.mjs`; the workflow's own limit is 105; 22 Dec: about 900 test files named a changed file and 50 minutes ended at 746 of them), and once it is late it starts only tests the change touched or names (`lateFrom`, `scripts/gate-lib.mjs`). The long run is for the first push after a red streak, when the diff against the last green is large (21 Dec: 634 files, no run could end in 25 minutes, so none could turn green).
A runner also runs what a local push leaves out for time: the slow tree-wide tests in `tests/global-slow.json` (the shader compile among them), files over 45 s, slow sweeps, everything past the time budget, and always the printed notes' chart and name tests (`alwaysOnServer`, `scripts/gate-shard.mjs`). A file over `GIANT_SECONDS` on a runner runs only when the change touches it.
A timing miss in a stopwatch test (`stopwatch`, `tests/timing.ts`) is a warning here (`PPS_STOPWATCH=warn`), listed in the run's summary and as `::warning::` lines: a shared runner is slower some minutes than others, and the speed guard still blocks a real slowdown. The printed notes' journal layout (`notes-journal-letter`, every talk, about 5 minutes on 4 cores) runs when the change touches the decks, the page maker or its own tests (`serverFor`, `scripts/gate-shard.mjs`).
Left out by design (named in the summary, not PARTIAL): tests that reach the change deeper than the depth budget. Running those too would be the whole suite, which stays by hand.

## Main

`scripts/build.mjs` on `main` (the Pages workflow's live build) requires, besides the existing release gate (HEAD is on the integration history or has its files), a complete green `gate/quality` on HEAD or on an integration commit with the same code (`codeTree`: every tracked file except notes, `tests-status.json` included in notes). No token or an unreadable answer is a refusal. A refused main ships nothing and `/` keeps redirecting to `/preview/`; the preview still deploys. When the gate finishes green on code main already holds, it starts the Pages deploy again.

The preview is not held back by the gate (fast previews, owner 23 Nov); its commit shows the status on GitHub.

## One list of known red

`tests/quarantine.json` (owner, reason, expiry within 14 days) is the one list of known-red tests. `tests-status.json` is the last by-hand full run: each failing file in it is either quarantined, re-run green since (`rechecked.results` in the record), or unaccounted, and an unaccounted file fails the gate (25 Dec). The full suite still runs only by hand (`scripts/tests-daily.mjs`).

## What this does not do

It cannot make branch protection: for the gate to block a merge in GitHub itself, the owner turns on a ruleset requiring the `gate/quality` status. It does not run the whole suite (98 minutes).
