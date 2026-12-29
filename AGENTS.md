# Working instructions for all coding agents (portal-pressure-sim-3d)

**The copy that counts is on the integration branch.** `main` and older thread branches hold old rules: run `git fetch origin claude/project-thread-ge1swr && git show origin/claude/project-thread-ge1swr:AGENTS.md` first.

**First, read `HANDOFF.md` at the repo root.** It is the running handoff for every agent (Claude, Codex, anyone): the rules in short form, where things stand,
what is open, and the newest pushes. **Every push adds one file to `docs/handoff/`** (`npm run handoff -- new <words>`; never edit HANDOFF.md for a push): what was wrong, how it was fixed,
how to test, "pushed, not yet seen"; the commit that adds it is the push, so no hash is written and no second commit is needed. `npm run handoff -- list` shows the newest.

The 3D cel-shaded rebuild of the portal pressure simulator. The owner is a hepatologist teaching US physicians and sees the work on iPhone, iPad and Mac; he is not the tester.
Read `docs/HUMANIZED-DESIGN.md` (his design rules: no pill with a dot, everything eases, plain words), and `docs/look-and-feel.md` first;
`docs/interfaces.md` says who owns which folder and how the pieces plug together.

## The bible (judge every change against all six before calling it done)
1. production level 2. intuitive 3. elegant 4. beautiful 5. humanized 6. performant.
- Nothing pops in or out. Cards never show before their content and fonts are ready. Text never shrinks to fit. Nothing scrolls inside a card.
- The one exception (owner, 26 Nov): a Tests pane whose declared minimum (`src/ui/tests/pane-need.ts` NEEDS) cannot fit the sheet even with Half grown to its cap
  (a 375 x 667 phone while a case's bar is up) keeps that minimum and scrolls in the card (`fitPlace` scrollMin, `--pane-min`; `tests/sheet-content-fits.test.ts`).
  Every Tests pane declares a minimum or that it scrolls; a new pane adds its entry.
- Clinical text is for US physicians. Baveno VIII (never VII) is the only guideline named on screen; other sources (AASLD, EASL) are named in the speaker notes only
  (the deck files in `src/decks/`, `tests/guideline-names.test.ts`).

## Rules that do not bend
- **One clock.** `requestAnimationFrame` is called in `src/clock/frame.ts` and nowhere else (lint rule `raf-outside-clock`, `scripts/lint-rules.mjs`).
  Ask for frames with `clock.hold(tag)` / `clock.invalidate(tag)`; draw through the R3F canvas with `frameloop="never"` and `<ClockBridge/>`. Nothing is drawn when nothing moves.
- **The figure is redrawn only when it changes (2 Dec).** An ask is for the 3D by default. A card glide, menu, sheet, chart or instrument asks with `clock.hold(tag, DOM)` /
  `clock.invalidate(tag, DOM)` and its frames leave the canvas's last picture up (`clock.figureFrame`, clock/r3f.tsx; `tests/figure-dirty.test.ts`: a file that asks with DOM may not touch the scene).
  A stalled frame counts at most `MOTION_HITCH_MS` of motion, read as `f.motionDt`, never an animator's own clamp.
- **One source of time (21 Nov).** Read time with `clock.now()`, wait with `clock.after(fn, ms, tag)` (page time, scaled, cancellable, counted in `clock.stats().timers`),
  poll with `clock.every`, cancel with `clock.cancel(id)`. `performance.now`, `setTimeout` and `setInterval` live only in `src/clock/` (`tests/one-time.test.ts`).
  The byte-copied `.js` files take injected timers; the lint's `raw-time` rule holds each to the hits it has at the fork point. The audit's speed mode is `clock.setScale(n)`.
- **Per-frame DOM writes are `transform` and `opacity` only**, written by a clock system, never through React state.
- **No card pages (owner, 28 Nov).** A slide's words, a case or a summary table's rows that do not fit their card are never paged ("1 of 2") and never scroll:
  the slide is cut into more slides, each with its own card (`SPLIT_PAGES` in `src/decks/overlay.ts`, laid on when the deck loads; the new slides are `<id>-2`, `<id>-3`; `tests/no-card-pages.test.ts`).
  `node scripts/paging-probe.mjs <size>` (a no-GPU headless walk) lists the slides that still page or scroll on a screen size; add each to the table.
- **The engine copy is never edited.** `src/engine/hales/` (core, portal and the host with its typed protocol) comes from the engine repo (pinned commit in `src/engine/PINNED.json`).
  Fix the engine in `qaddodi/hales-engine`, then move the pin with ONE command: `npm run repin -- --engine-ref <commit>` (`--allow-unmerged` while a fix is in flight, merged before the work is called done;
  `scripts/sync-engine.mjs` refuses a pin that is not on the engine's `origin/main`). It syncs, makes again every file the pin feeds, and prints the engine commits and golden readings the move changed.
- **Everything the pin feeds is listed and stamped (13 Dec).** `scripts/pin-derived.mjs` lists each family (departures `*-3d.json`, csph fingerprint, case numbers, histories, tutorial, action fresh frames);
  each generator writes the engine commit it was made at (`tests/fixtures/pin-stamps.json`, or its own stamp), `npm run repin -- --check` lists the stale ones, and `tests/pin-stamps.test.ts` fails while one is stale.
  A new `scripts/gen-*.mjs` must go in `DERIVED` (and stamp itself) or in `NOT_PIN_DERIVED` with the reason. Never edit a stamp.
- **Numbers have not moved since the last reviewed diff.** The recorded numbers (`tests/fixtures/*-numbers*.json`, `tests/engine-numbers.test.ts`) are this app's own baseline: they catch a change, not a wrong value.
  Whether the model agrees with published studies is judged by the validation ledger in the engine repository `hales-engine`; the pin move records its verdicts in `src/engine/LEDGER.json` and `tests/engine-pinned.test.ts` holds the binding rows.
  When the engine deliberately moves on they are recorded from the engine by `repin` (every deck, every slide; `tests/engine-departures.ts`), never by hand; `tests/engine-departures.test.ts` fails until they are.
- **A clinical number is typed once (`docs/clinical-facts.md`).** Every dose, duration, threshold and definition lives in `src/clinical/facts.ts` with its source statement
  and is read with `{fact:key}` in a deck's words, say lines and About, or `factText('key')` in code. `tests/clinical-facts.test.ts` fails when a fact's typed form appears outside the table,
  or when any other clinical quantity (a trial result, a case value, a model output) is typed on a surface that carries clinical words without being in the pinned
  `tests/clinical-figures-inventory.json` (`node scripts/clinical-guard.mjs --inventory` rewrites it; the diff is the review). `tests/clinical-typed-allow.json` only goes down.
  Changing a value is the owner's ruling, never a side effect.
- **Nothing restyles the whole page (13 Dec, audit-to-app item 1).** No `:has()` anchored on `html`, `body` or `:root` (lint `root-has`: mark the element and select on the mark),
  and no custom property written on `<html>` except by the looks, the boot and `src/ui/shell/viewport-watch.ts` (lint `root-custom-property`): a custom property is inherited,
  so one on the root restyles every element (97 to 143 ms a time on SwiftShader). The same holds for a `:has()` on a whole layer (`#app`, `.app`, `.sh-root`, `.deck-ui`) and any `:has()` that asks about a fade (`[hidden]`, `data-fade`):
  the component writes a mark with `useMark` (`src/ui/shell/marks.ts`) and the sheet selects on it (lint `wide-has`, strict, every line). A value that follows content is published with `publishReaderVar` (`src/ui/shell/foot-note.ts`);
  each element that reads it wears it with `useReaderVars`.
- **Live data cards build their layout once and update only numbers every frame** (owner, 10 Dec): tabular figures, fixed slots, no reflow. Never hide a cost by polling slower.
- **Root cause, everywhere, every time (rule #1, owner, 20 Nov).** Fix every bug at its root cause in the shared place, not the symptom; then check every view, vessel and card
  for the same cause, fix those too, and add a test that pins it. Name the root cause in the report.

## How to work (the owner's standing rules)
- **Branches.** Work on your own branch `claude/<name>` and merge into the integration branch `claude/project-thread-ge1swr` (it publishes the site).
  Claude project threads since 22 Dec push only their own branch; one merge thread puts it on the integration branch (HANDOFF.md section 1).
  Never push `main` directly; merge to `main` only when the owner says so. `main` holds the app and ships the live site; the live site's `/build-info.txt` names the release (25 Dec: fdd41c86, on his "Merge to main").
- **One server gate; two more checks run on Actions only when someone starts them.** The workflows are `pages.yml` (build and publish), `bake.yml` (bakes the chart numbers, see Preview), `notes.yml` (prints the notes PDFs for the plain download page, `<site>/notes/`, where `?notes` leads; docs/notes-download.md) and `gate.yml` (the server-side quality gate, `docs/ci-gate.md`: `npm run pre-push` plus the four core walks on runners, the result written on the commit as the gate/quality status; owner's audit H1, 20 Dec).
  By hand (his "All six", 22 Dec; docs/audit.md): `walk.yml` walks every slide of the preview on eight machines, and `engine.yml` runs the engine repository's checks for its merge proof. Neither gates a push. Nothing else runs tests there. Batch pushes: each deploy costs storage.
- **Tests are fast and targeted.** While iterating run the one test file you change (`node --test tests/talk-state.test.ts`, seconds). Never the whole suite in the cloud.
  A chart or notes test on a fresh checkout or after a re-pin bakes about 8 minutes of chart data by itself: run `node scripts/ensure-baked.mjs` once first.
  `npm run typecheck`, `npm run lint` and `npm test` are node only.
  **A test checks behaviour, not source text** (owner's audit, 20 Dec; `docs/tests-check-behaviour.md`): import the function and call it, fly the real scene (`tests/helpers/dive-fly.ts`), read shaders as the driver sees them (`tests/shader-text.ts`).
  The lint's source-read ratchet fails a test file that reads more code files from `src/` than at its fork point. `npm run typecheck` judges `.js` too: a new `.js` file starts with `// @ts-check`, and `@ts-nocheck` is not used (`tests/typecheck-coverage.test.ts`).
- **Check once: a short check before a push, the rest on the server** (owner, 22 Dec, card "All four"; docs/ci-gate.md). `npm run pre-push` (`scripts/pre-push.mjs`, the git hook) blocks on the typecheck, the lint,
  the content check, the test files you changed, the quickest tests that name a changed file (90 s of them, 25 Dec) and a trial build, a few minutes: never `--no-verify`. It judges the push against `origin/claude/project-thread-ge1swr` (fetched if missing; it stops with a message rather than fall back to `main`).
  Everything else runs once, on the server gate, after the push lands on the integration branch: the tests that import what changed, the sweeps (`tests/area-sweeps.json`), the fast tree-wide tests, the core walks and the speed guard
  (`scripts/speed-guard.mjs`, docs/speed-guard.md; a cost he accepts is a `Speed-Raise:` trailer).
  The built app is also opened in a real browser with the figure drawn (`npm run browser-check`, docs/browser-check.md): a short walk in Chromium before the push when the change can reach the screen, a longer one in Chromium and WebKit on the server. The server gate took 5 to 22 minutes (median 14, 25 Dec), so a fault can sit on the preview that long or longer: whoever pushed there reads the gate/quality status and fixes or reverts a red.
  `--full` runs what the server runs, here (`--deep` adds the slow ones in `tests/global-slow.json`). A stopwatch miss (`stopwatch` in `tests/timing.ts`) warns in both gates and fails only a run by hand.
  A red that is not yours and cannot be fixed now goes in `tests/quarantine.json` with an owner, a reason, an expiry within 14 days and the exact NAMES of the red tests (`tests`, each with optional `expect` failure text; `(file)` for a file that times out):
  the gate still runs the file and prints it, and does not fail on those tests; any other failure in the file, or the named one failing with other text, fails the gate; an expired entry is an ordinary test again. Never quarantine what your own change broke. `npm run hooks` installs the gate as the git hook.
  A test over 30 s is named: fix that test (build once, share the scene, lay in the baked plan). `npm run test:time tests/x.test.ts` records a file's seconds in `tests/timings.json`.
  `npm run new-failures` (`scripts/new-failures.mjs`) lists only the failures that are new since the last full run by hand (`scripts/tests-daily.mjs`).
- **From code to his phone is fast** (owner, 23 Nov). Push as soon as the gate is green, then run `node scripts/preview-live.mjs`: it polls `/preview/build-info.txt` until it names your commit
  (or a later one that contains it), up to 11 minutes. Say "live" only when it prints `live: <commit>`; on `NOT LIVE` report that and what the preview serves.
  A host that cannot reach `qaddodi.github.io` cannot say "live": say "pushed, not yet seen". Never run `npm run build` in a thread for the bakes: they are the deploy's job (the one build check is in HANDOFF.md section 2).
- **Every push is reported** to the owner: the hash, what was wrong, how it was fixed, how to test it, what could still be wrong.
- **Layout checks.** For card sizes, placement, clipping, overlap, covered text, labels and menus, node layout tests (`planLayout`, `tests/audit-card-layout.test.ts`, about 1 s) come first.
  After that `npm run layout-check` (`scripts/layout-check.mjs`, `?layout&audit=here`, `src/boot/layout-only.ts`): the page boots with no WebGL, a headless Chromium walks the self-test at speed 20 and
  only layout findings print. One size at a time, one walk a machine (`--sizes mac`), bounded with `--cap <seconds>`. `--changed` walks only the talks the branch changed, `--talks a,b` the named ones.
  `slide-unseen` means a slide was read with no card up: it was not checked. `npm run tap-hunt` plays seeded random taps through the talks and replays a fault tap for tap. Full GPU runs are for how the figure looks (colour, shape, shaders).
  Runs the work needs, headless included, happen without asking the owner (21 Dec).
- **Audits are one request and one zip** (`docs/audit.md`). `npm run audit -- "feature:junctions"` (also `deck:`, `slide:`, `random:12@4471`, `app checks=numbers,perf`) runs what node can judge
  with no browser and writes the one zip every runner writes; findings have stable ids (F-xxxxxx). A feature is a row of `src/ui/debug/request/features.ts`.
- **Lecture export** (`docs/lecture-export.md`). `npm run export:lectures -- all` (or `tips-complete,ascites`, or the audit's `deck:` / `slide:` / `random:`) writes one zip:
  a Markdown outline per talk and a flat SVG wireframe per slide, no browser, no GPU. The wireframe is a plan of intent, not a rendered frame.
- **Lint** (`scripts/lint.mjs`, rules in `scripts/lint-rules.mjs`, one syntax-tree pass, about a second; it also runs the source-grep ratchet and the frozen-allowance check).
  Rules: one clock, no `a() || step()`, no raw time calls, layout reads, `as unknown as`, `as never`, `as any` or `type X = any`, and no line over 200 characters (rule `long-line`).
  **A line you add or change must pass** (13 Dec): no counter files are kept. A rule in `TOUCHED_RULES` (the few that still have old hits) and `long-line` fail only on lines your branch adds or changes
  against its fork point (`scripts/touched-lines.mjs`); the old hits stand until someone touches that line. Every other rule fails on any hit. A line with a good reason says `lint-ok <rule>: <why>` itself,
  on the line or the line above. Put a long comment on its own line above the code and split a long expression. Every code file under src/ is linted, the `.js`/`.mjs`, `.generated.` and held files (`tests/held-files.json`, from before the cut) too
  (each file is held to the hits it had at the fork point). Each rule has a passing and a failing source in `tests/lint-rules.test.ts`.
  A check the lint cannot run (no git, no base branch) is a problem, never a quiet pass; `PPS_SKIP_GIT=1` skips the git checks on purpose. Prefer a lint rule to a test that greps source text.
- **Content check** (`scripts/content-check.mjs`, 25 Dec reviews): the lint of the teaching words. It fails a push on a finding the branch added against its fork point: a closing question the room already answered,
  two talks sharing a patient, a printed block that drops what the card names, too few seconds a slide for the stated minutes, and "tachycardic", "hypotensive" or "in shock" where the recorded readings are not.
  `--all` lists every finding, the old ones too.
- **The boot entry is held to wire bytes, not to a file count** (`scripts/boot-budget.json`, `tests/boot-entry.test.ts`): `budgetKb` only comes down. `node scripts/boot-graph.mjs` lists what could leave the boot entry.
- **Ratchets keep no number in a file** (13 Dec). A stylesheet may not gain a raw px corner or typed shadow, an off-scale space, a px size or off-ladder weight, an instrument class outside its folder or a Reduce Motion jump;
  a `.js`, `.generated.` or held file may not gain a rule hit; a test file may not gain a raw-source grep; a file may not gain a raw width/height/orientation media query, an `!important`, an off-ladder weight or em size in code, or a chosen-state paint rule outside `src/ui/surface/`. Each is judged against the file's own version at the fork point with the integration branch
  (`scripts/fork-counts.mjs`, run by the lint): nothing is stored, nothing to lower, nothing to conflict on. A new file starts clean.
- **Two rules that slow the growth** (17 Dec, his pick; both judged against the fork point, so old excess stands and only new growth fails):
  a new guard for a bug is **one more `test(...)` case in the feature's existing test file**; a new `tests/**/*.test.ts` is for a new feature and starts with `// new-feature: <its folder or docs/approved sheet>` (`scripts/test-growth.mjs`, run by the lint).
  A **comment says why in two lines**: a file may not have more comment lines past the second of a run than at the fork point (rule `comment-lines`, `scripts/comment-lines.mjs`, src/, tests/ and scripts/). The story of a fix goes in the commit message
  and the push's `docs/handoff/` file; his ruling goes in `docs/decisions.md` (one line, dated) or the feature's sheet under `docs/approved/`, and the code keeps a one-clause why that names it. Shorten a long comment while you are in the file; do not purge old ones in a sweep.
- **Duplicate code blocks** are judged the same way (`scripts/dup-blocks.mjs`: a file may not have more lines in copied blocks than at the fork point).
- **Frozen allowances** (named exceptions and ceilings that are left in files): `tests/pop-allow.json`, `tests/snap-allow.json`, `tests/unreachable-allow.json`, `tests/contrast-baseline.json`, `tests/global-slow.json`, `tests/may-skip.json`, `tests/tap-size-baseline.json` and `tests/budgets.json`
  (every ceiling a test tolerates: read with `budgets(import.meta.url)` from `tests/budgets.ts`, never declared inline; `tests/budgets-not-inline.test.ts` fails on a `MAX`/`CEILING`/`CAP`/`BUDGET`/`LIMIT`/`PER_SLIDE`/`BASELINE`
  constant in a test file) may only go DOWN. `scripts/frozen.mjs` (run by the lint) compares each with the branch this one forks from and fails any number that rose or entry that was added. Fix the cause instead
  (read assembled shader text through `tests/shader-text.ts`, check behaviour, add a lint rule, ease the node). A raise the owner has decided is one commit with the trailer
  `Allowance-Raise: <file> <who decided, why>`. An entry that no longer applies is harmless and does not fail a test: delete it when you are in the file anyway.
- **No test needs another repository.** A test reads this repo and nothing beside it (`tests/no-sibling-checkout.test.ts`). A skip is a recorded event: `scripts/tests-daily.mjs` writes `skipped`
  and the names into `tests-status.json`; a skip that `tests/may-skip.json` does not allow turns a full run red. `npm ci` is all a machine needs.
- **There is no nightly run (owner, 19 Dec: "Forget about nightly runs").** The scheduled task is off and no agent waits on a record. `tests-status.json` is only the last by-hand run's snapshot (18 Dec), not the current state; do not read it as one. A push answers to the blocking `npm run pre-push` gate above; `main` also needs the server gate's complete green (below).
  The full suite never runs on Actions or in a push thread: `scripts/tests-daily.mjs` (every test file, up to 3 hours; `node scripts/tests-daily.mjs --push` commits `tests-status.json`) is for a Mac, by hand, when the owner asks.
  The four core checks (`tests/card-box-sequences.test.ts`, `tests/key-fits-card.test.ts`, `tests/catheter-ring-turns.test.ts`, `tests/core-asks-nothing.test.ts`; the walk is `tests/core-walk.ts`) are ordinary tests the pre-push gate selects like any other.
  A new rule from a finding goes into these walks across every slide of every talk before the one case is fixed.
- **The build checks itself** (`scripts/build.mjs`): typecheck and lint, the result in the build log and `dist/build-info.txt`. A branch preview still ships; on `main` a failed typecheck,
  lint or skin/weld bake fails the build, and so does a commit that never went through the integration branch (`scripts/release-gate.mjs`: HEAD is on `claude/project-thread-ge1swr`, or its files are those of a commit that was, a fast-forward or a squash), because every push there passed the pre-push gate, and so does a commit whose code has no complete green gate/quality status from the server gate (`scripts/gate-record.mjs`; a PARTIAL run is amber and does not count). The full-suite record `tests-status.json` is still not read. Every gate run also writes the release manifest (a git-ignored file at the repo root: tree, engine pin, chart key, test files run, failures, quarantined reds, NOT RUN lists; `scripts/gate-manifest.mjs`).
  A release commit adds it with `git add -f` (docs/release.md); the release gate blocks a manifest for other files, a dirty or failed run, and reports a commit with none as "tests: not verified" in `build-info.txt` (`scripts/release-policy.json` can make that a refusal). `build-info.txt` names what was checked (`checks typecheck ok, lint ok, bakes ok`, `tests ...`), never a bare "ok".
  The preview pill is orange with the commit, or green when a newer build is out, and nothing else (`src/ui/shell/build-pill.ts`).

## Preview
The integration branch publishes at https://qaddodi.github.io/portal-pressure-sim-3d/preview/ (`/preview/build-info.txt` says which branch and commit); `main` is at the root address.
`?perf` on the address shows the clock's frame times, the slowest frames and who asked for them, with Copy.
**Chart numbers are baked by their own workflow (13 Dec 2026).** `pages.yml` no longer bakes the decks' chart numbers or the question patients (`public/baked`): a push cancels the deploy behind it, and a bake inside
the deploy never finished a deck (five deploys in a row, `charts_left 40`, every slide's chart worked out live on the page, 10 to 25 s). `.github/workflows/bake.yml` runs on every non-notes push to the integration branch,
is never cancelled by a push (one runs, the newest waits), saves the files to the Actions cache (`enginebakes-`, newest two kept, no artifact) and then starts a deploy; the deploy only restores them (`PPS_BAKES_ELSEWHERE`,
`scripts/bake-budget.mjs`). An engine re-pin makes every deck stale, so right after one `/preview/build-info.txt` says `charts_left N` until the bake lands (10 to 20 minutes). Ask for a run with
`gh api -X POST repos/qaddodi/portal-pressure-sim-3d/actions/workflows/bake.yml/dispatches -f ref=claude/project-thread-ge1swr`. A local `npm run build` on a branch still bakes for its own budget.
Pages setup (the owner, once, in repo Settings): Pages > Source **GitHub Actions**; Environments > github-pages > Deployment branches and tags: allow `main` and `claude/*`.

## Tester guides
`public/guides/beta-start-guide.pdf` (Letter) and `beta-start-guide-iphone.pdf` are the beta testers' start guides, served at `/guides/` and `/preview/guides/` under stable names testers get as links
(`docs/retired-copy-scripts.md`: the copy script is retired). The words they must carry are in `tests/fixtures/guides-edits.json` (`tests/guides.test.ts`; notes `docs/guides.md`);
`python3 scripts/guides-words.py` re-says a changed paragraph in both PDFs, in place, with no browser.
The tutorial (`public/guides/tutorial.pdf` and `tutorial-iphone.pdf`, Settings › Help › Tutorial) is built from `tutorial/content.json` by `npm run tutorial` (docs/tutorial.md);
`tests/tutorial.test.ts` fails when a control it names is renamed or the model's numbers move.
When a change alters anything a guide shows or says (buttons, Settings rows, Copy feedback report, the first steps), update both PDFs in the same push and keep the file names.
The pictures are the 3D app's own (`scripts/capture-guide-shots.mjs`): retake them when one of the five screens they show changes. No email address goes in the guides or any build (docs/release.md).
