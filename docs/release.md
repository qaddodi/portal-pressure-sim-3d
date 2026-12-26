# Release

How a build gets its version, what the live site ships, and the checklist for a release. The merge to `main` is Mohammad's call alone.

## Version and build
- The version is `package.json` `version` (now `1.0.0-beta.1`). `scripts/build.mjs` stamps it as `VITE_RELEASE`; the commit is `VITE_BUILD` (`branch@commit`).
- Settings > Help > About shows "Updated <build date> · Version 1.0.0-beta.1 · build 7e5d6f99". The copied feedback report's `Build:` line is "v1.0.0-beta.1 · PREVIEW · 7e5d6f99" on the preview copy and "v1.0.0-beta.1 · 7e5d6f99" on the live site; the report packet carries it too. `dist/build-info.txt` has it.
- To release: change `version` in `package.json` and `package-lock.json` (both top entries), commit, tag `v<version>` on the merge commit.

## The feedback address
None ships (owner, 20 Dec 2026). The feedback mailto link made the app carry an address, and a static site has no server side to hide one in: a GitHub secret hides a value only from the run's log, and audit C1 found the owner's own Gmail in 10 chunks of the preview. `feedbackEmail()` (`src/ui/shell/words.ts`) returns nothing, so the Send feedback row, the crash note's send button and the About paragraph about the mail draft are absent, and since 22 Dec (his card, "Take it off now") the workflow passes no address to either build: `main`'s 19 Dec code still put it in the live files. `scripts/dist-addresses.mjs` is the guard: `scripts/build.mjs` runs it after the bundle is written and stops the build, on a branch as well as on main, if any text file in `dist/` holds an email address (reserved test names such as `.invalid` aside). `tests/release.test.ts` pins both. Testers send a report by Settings > Copy feedback report (or the crash note's Copy report), which puts it on the clipboard to paste into any message; the guides, the tutorial and About say so.

## What each copy ships
- `/preview/` (integration branch, `VITE_CHANNEL=preview`): everything, with the orange build pill and every debug tool (`?audit`, `?inspect`, `?joins`, `?look`, `?debug`, `?watch` and the rest; the list is `src/shared/debug/flags.ts`).
- `/` (main, `VITE_CHANNEL=live`): no build pill, and no debug tool: `src/main.tsx` `DEBUG` is false at build time, so those chunks are not built, not downloaded, not held offline. Only `?perf`, `?gl` and the links that open a talk, slide, patient or the menu work. `tests/live-no-debug.test.ts`.
- Both: a Content-Security-Policy meta (`scripts/csp.mjs`, written into `index.html` by the build) that allows only this origin and the page's own boot script by hash, and `referrer: strict-origin-when-cross-origin`. Privacy is Help > Privacy.

## Size
`npm run build` prints what a first visit holds ("held at install ... about N kB on the wire": text counted gzipped as the host sends it, data files as they are), and then `scripts/boot-bytes.mjs` prints the same list by kind and checks it against `scripts/boot-budget.json` (25 Nov, review D3 and W2: before this the guard counted source bytes and no geometry, and 80% of the 10,071 kB a first visit downloaded was geometry). The number is in `build-info.txt` (`boot N kB before usable`); over the budget fails the build on `main` and is named on a branch. The budget is `budgetKb` in that file (4,000 kB since 20 Dec, the review's target) and only comes down; `tests/boot-entry.test.ts` also holds the baked geometry alone to `geometryKb` without a build. What is in it: the install list leaves out the Lobule's weld plan (1.7 MB: the quiet ladder reads it in once the cover is up, or the first dive into the Lobule waits for it behind "Preparing the lobule… N%"), its planner worker, the organs file only the fallback path reads (`isFallback`), and the fonts' other alphabets (`scripts/pwa.mjs` `LATE`). The baked files (organs, skins, welds) are packed losslessly (`src/scene/bake-pack.ts`: each array through a reversible delta and byte-plane transform that gzip likes, read back bit for bit, so no picture changes; the raw stomach the scope fits to is the finished stomach's own arrays, stored once). The built stylesheet drops the rules that name a class the app never makes (`scripts/css-unused.mjs`; `PPS_NO_CSS_PRUNE=1` skips it). Two numbers are rounded, on the owner's OK (25 Nov): the organs' octahedral normals are kept to 1/1023 (`SNORM`, `src/scene/organs/baked.ts`; an outline normal moves by under 2.5e-3) and the skins' blend numbers (`ROUNDED_KEYS` in `skin/baked.ts`) lose their 8 lowest mantissa bits (relative step 3e-5; positions are never rounded, so the seams still meet the tubes). Bounded by `tests/organs-baked.test.ts` and `tests/skin-baked.test.ts`; the look compare (`npm run look:diff`) still needs a browser run on the devices. Not done: thinning the organ meshes (it changes vertices).

## The released site stays up (25 Dec)
- `/` is built from `main` only when `main` moves (`live-site-*` cache, keyed on `main`'s commit and `LIVE_RECIPE` in `pages.yml`); every other deploy puts the same files back. Change the way `main` is built (its step's env): bump `LIVE_RECIPE`.
- A refused or failed build of `main` leaves the published release as it is: `scripts/live-site.mjs keep` copies it back from the public address, checked file by file against `live-files.json`. If that cannot be done, the run publishes nothing. The redirect to `/preview/` is written only where no release is published.
- Rollback: revert the merge on `main`; the release before it stays up until the reverted one has built. No release is tagged yet (25 Dec), so the commit to go back to is the last one `/build-info.txt` named (`e216ef40`, 19 Dec).

## What tells the two copies apart (25 Dec)
`scripts/channel.mjs`: every build but `live` is `noindex`, has no link-preview card, and installs as "Portal Preview"; the release carries a canonical link. These reach `/` at the next merge to `main`. `public/404.html` is the page for an address that is not there, at `/` already.

## Old links
`tests/fixtures/links-v1.json` froze every talk id and slide count and one share link per patient (21 Nov 2026). A rename needs an alias in `src/ui/deck/deck-of.ts` `DECK_ALIAS`; the test fails without it. Never edit the fixture to pass.

## The release gate (28 Nov, P-01)
Since 20 Dec main also needs a complete green server gate, `gate/quality`, on the same code (`docs/ci-gate.md`).
`main` ships only what went through the integration branch: `scripts/build.mjs` runs `scripts/release-gate.mjs`, which refuses a commit that is not on `claude/project-thread-ge1swr` (or whose files are not those of a commit that was: a squash of it passes). Every push to that branch passed the short `npm run pre-push` check, and the server gate judges it after (22 Dec; docs/ci-gate.md; no nightly record is read). History alone does not show that the gate ran on these files, so (20 Dec, audit M6):
- Every gate run writes `release-manifest.json` (`scripts/gate-manifest.mjs`): the content tree, the engine pin, the baked chart key, the test files that ran, what failed, the quarantined reds it let through (by test name) and every NOT RUN list, with PARTIAL when any list is not empty and `dirty` when the working tree differed from the commit. It is git-ignored and never part of a push (it would conflict between threads and name a tree it is part of); a **release commit adds it on purpose**: run the gate on the integration tip with `npm run pre-push -- --full`, `git add -f release-manifest.json`, commit. Its tree is the commit's tree without that file, so the release commit still names the integration branch's files.
- On main the build reads it. A manifest for other files, another engine pin or chart key, a dirty working tree or a failed run **fails the build**. A commit with **no manifest ships** (main is merged on the owner's word and the build cannot make the gate run), and `build-info.txt` says `tests not verified: no pre-push manifest for this tree`; the build log warns. `scripts/release-policy.json` `requireManifest: true` makes that a refusal when the owner wants it.
- `build-info.txt` names what was checked: `checks typecheck ok, lint ok, bakes ok` and `tests gate ran N test file(s) on tree <hash> (changed), 0 failed[, PARTIAL: M test file(s) not run]`. The gate runs the tests that touch the change plus the fast tree-wide ones, not the whole suite, and the line says so.
The preview never waits on main.

## Testers
`/preview/` is the testers' and the owner's copy; there is no separate /beta/ (owner, 28 Nov: "preview is essentially beta for me").

## Supported browsers (28 Nov, P-05)
Safari 16.4, Chrome and Edge 110, Firefox 115, or newer. `index.html` (`floorOk()`, in the boot-messages script) tests the features of that generation (no eval: the CSP) and an older browser is told so in one plain sentence on the cover.

## Release checklist
1. The review's P0 items (error boundaries, lazy-load retry, context loss) pushed and seen by Mohammad.
2. Stall work (`rebuild-3d/code-review-21nov.md` items 1 to 5) closed, or listed as known.
3. Version bumped; no email address in the build (`scripts/dist-addresses.mjs`); tester guides updated to the live address (they still say `/preview/` and the PREVIEW tab).
4. Phone pass on the exact commit: the simulated walk (`npm run layout-check`, `npm run browser-check`). He is not the tester: `docs/device-checklist.md` only if he offers.
4b. The integration branch's last push has the server gate's complete green (`gate/quality`).
5. Mohammad says merge: merge the integration branch into `main`; `/` changes when that build has the server gate's green.
6. Tag `v<version>`; the previous tag's commit is the rollback (revert the merge on `main`).
