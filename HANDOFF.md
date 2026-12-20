# Handoff: read this first, update it on every push

This file is the running memory of the project for every agent that works here (Claude threads, Codex, anyone else). Read it on arrival. Add one file to docs/handoff/ (section 6) with every push. Last full rewrite: 13 Dec 2026 (log and old state moved to docs/handoff-archive.md). Dates and times below are Eastern unless marked UTC (git shows UTC; Eastern is UTC minus 5 in winter).

Who this is for: Mohammad, a transplant hepatologist who teaches US physicians. On clinical content his word is final, and his newest word beats everything written here. The app is a 3D teaching simulator of portal hypertension: 42 talks (about 500 slides), a figure with four views (Anatomy, Circuit, Lobule, Sinusoid), a Tests card with eight instrument panes, histories, a kidney pane and printed notes.

## 1. Rules that do not bend (short form)

The long form is AGENTS.md (how the code is built and checked) and docs/HUMANIZED-DESIGN.md (how it must look and read). Where this list and those disagree, ask; do not guess.

1. **Branches.** The integration branch is `claude/project-thread-ge1swr`. It deploys the preview at https://qaddodi.github.io/portal-pressure-sim-3d/preview/. Every agent rebases on it and pushes straight to it (his 9 Dec word: "yes always push to preview"; no PR needed unless he asks). Never push `main` and never merge to `main` unless he says so. Fetch and rebase before you start and before every push. Never undo another agent's commit; fix forward, no reverts. If you work on a thread branch of your own, push finished work with `git push origin <hash>:refs/heads/claude/project-thread-ge1swr` after the rebase.
2. **The engine is vendored.** `src/engine/` comes from the separate repo qaddodi/hales-engine through `scripts/sync-engine.mjs`. Never hand-edit `src/engine`. Fix the engine in its own repo, then sync. Engine PRs he has approved merge to the engine's main without asking again ("Just merge it"). The app pins that main. A pin move is one command, `npm run repin -- --engine-ref <hash> [--allow-unmerged]` (about 15 minutes, the departures are most of it): it syncs, makes again every file the pin feeds (list: `scripts/pin-derived.mjs`), and prints the engine commits and the golden readings the move changed. `npm run repin -- --check` lists what is stale; each generator stamps its output with the engine commit and `tests/pin-stamps.test.ts` fails while any stamp is not the pin, or a new `gen-*.mjs` is in neither list.
3. **Root cause, everywhere.** Name the wrong code path, prove it with numbers, list every place that same path runs (every deck, slide, lens, look, Mac, iPad, iPhone) and fix them all in the same push, with a test that covers all of them, not just the case he showed. If the cause cannot be proven from code and node, say so in one line instead of pushing a guess. Fix only the complaint: card height, content, fonts and approved looks never change as a side effect.
4. **Never say "fixed".** Until he has seen it fixed, the word is "pushed, not yet seen". This applies to every file in docs/handoff/.
5. **Humanized, always.** Design: docs/HUMANIZED-DESIGN.md and the approved sheets in docs/approved/<feature>.md (read the sheet before touching a feature, update it in the same push whenever he rules on something). Hard bans: no pill with a dot, no chips or badges, no speech bubbles or tails, no underlined tabs or words, no serif on cards, no calculators, no glow unless he asks. Words: plain, physician voice (US), factual; Baveno VIII is the only guideline named on screen. Rejected looks never return (tests fail if they do).
6. **He is not the tester.** Never ask him to look, test, screenshot or tell you what he sees. No browsers and no headless runs unless he approves each one with a numbered card saying why and how many runs (node tests and `npm run layout-check` rules are in AGENTS.md). GitHub Actions minutes are out until 1 Jan: run checks locally. Since 10 Dec no tests run on Actions at all: pages.yml builds and deploys, and bake.yml bakes the chart numbers on each push to the integration branch (AGENTS.md, Preview).
7. **Never cite physiology from memory.** Look it up in the session and say whether each number was read from the repo, read from the paper, or not verifiable.
8. **Directive versus mock.** A directive ("fix", "build", "do it", a picked number) means build. "Mock", "options", "ideas", "show me" means pictures only: build nothing until he picks. "Investigate" or "why" means report the cause, build nothing. Ask only in numbered multiple-choice cards with one recommendation.
9. **iPhone means 18 Pro and Pro Max only** (about 402 x 874 and 440 x 956 pt). A Safari window can be shorter (his self-test was 440 x 736), so nothing may clip there.
10. **Privacy.** No email address ships. A static site publishes every string in its bundle, so a GitHub secret hid his Gmail only from the run's log and it was in 10 chunks of the preview (20 Dec audit C1). The app reads no address, and `scripts/dist-addresses.mjs` fails the build on any address in `dist/`. Feedback is Settings > Copy feedback report (and the crash note's Copy report): it copies the report and sends nothing (owner, 20 Dec); the tester guides, tutorial and About say so. Keep his address out of the repo, logs, guides and mocks.

### Push report format (his words, 9 Dec)

One report per push, as it lands, under 80 words. It gives: the hash; what was wrong; how it was fixed; and briefly how to test. Say "pushed, not yet seen" once. End with a "To test:" line. Open with anything still open that needs him. Attach a before and after picture for any look change.

## 2. Getting started in a fresh container

- `main` holds the app too (origin/main is a merge of the integration branch, e216ef40, 19 Dec; the live site `/` is built from it). It ships the live site and is only ever moved on his word (the 19 Dec merge was intended, he confirmed 20 Dec). Check out `claude/project-thread-ge1swr`, then `npm ci --ignore-scripts` (no node_modules in a fresh container).
- Run `npm run pre-push` before every push (13 Dec: it prints progress, always ends, aims for under 5 minutes; the old hang was 37 test files each starting a cold chart bake at once). Install the git hook once with `npm run hooks`. If it says chart-data tests were NOT RUN, say so in your report. Known-red tests live in `tests/quarantine.json` (owner, reason, expiry); never `--no-verify`. Never run the whole suite or `npm run build` in a thread.
- Boot timing tests need `node scripts/ensure-baked.mjs` first. The boot entry has a wire-byte budget (scripts/boot-budget.json, tests/boot-entry.test.ts; no file-count ceiling since 13 Dec): load code the first picture does not draw lazily.
- A test may not add a regex or `includes` over raw source (source-grep ratchet, judged against the fork point: old greps stand, none may be added): read shader text through tests/shader-text.ts. Every ShaderMaterial needs a name; `half` is reserved in GLSL ES.
- Pictures without a browser: build the frame with `courseFrame` / `curveFrame` (tests/charts-helpers.ts), turn it into SVG with `frameSvg` (src/ui/charts/svg.ts), rasterize with cairosvg.
- Project files (mocks, reviews, earlier handoffs) live outside the repo in the project's shared folder (`/mnt/project-files/` in Claude threads). Codex and other agents without it: ask Mohammad.

## 3. Where things stand (19 Dec 2026)

- **Branch:** `claude/project-thread-ge1swr` is the integration branch and deploys the preview. `main` holds the app (a merge of the integration branch, e216ef40, 19 Dec), moved only on his word. Nothing here has been seen on his devices unless a line says "seen".
- **Engine pin:** `src/engine/PINNED.json` names the hales-engine commit the app is built on (read it there, not here; this line goes stale on every sync).
- **What was built and when:** the log in docs/handoff/ (`npm run handoff -- list`) and `git log`. Older entries and the 10 Dec state: `docs/handoff-archive.md`.
- **Work in flight:** read the newest `docs/handoff/` files (`npm run handoff -- list`); each thread logs its own push there. The 19 Dec whole-codebase review is in the project files (`codebase-review-19dec/`).

## 4. Open problems and questions waiting for him

1. GPU cost on iPhone (median about 24 fps, GPU or compositor bound; fence median 42 ms at d4cac9db). Node count of the draws at 660 x 1341 (12 Dec, .scratch raster of the real scene): organs pass 1.08M triangles, 1.4M shaded fragments (1.5x the screen); vessels 0.47M triangles, 0.45M fragments; veil map (redrawn only while the camera moves) 0.5M triangles at half size; about 2.3M fragments a frame, an estimate of a few ms of arithmetic, not 42. The glass blur was measured before as about half the slow frames (2cb2d38a: p95 25 ms with it, 13 without). The new ?perf split (ec40c7c4e) says whether the 42 ms is a pass or a wait before the frame's first command; read it before changing MSAA, scale or glass (all change the look: MSAA 2x or scale 1.25x need his word, GPU glass was rejected 3 Dec, docs/approved/glass.md).
2. Treatment 16 wording: commit 605fbe15a changed "carvedilol cuts inflow furthest" to "lowest" citing Banares 1999 and Hobolth 2012. Whether he ruled on the clinical card is not recorded here. Baveno VIII 4.8 prefers carvedilol; that guideline fact is a different claim from the "furthest" comparison.
3. Untreated tense ascites: the engine's renal blood flow rises to 1.5 and renin falls to 2.3 by 60 days. Clinical item, left on hold.
4. TIPS at the cava: DONE for the stent device (16 Dec, MESH-06, see the log): the device runs on along the right hepatic vein to the engine's RHV_T. The drawn vein junction stays at 0.529 (the weld failed at 0.85 and 0.95); the waist, end stenosis and Doppler sites stay on the shunt tube.
5. Preset switch slowness (settleQuick in the ascites fluid sub-steps, cirr-decomp 1.1 s to 8 s): bake at build, cheaper sub-step, or idle prewarm. Partly done (baked patients load).
6. Main-branch merge of the integration branch: only when he says. main already holds one (e216ef40, 19 Dec), which he confirmed was intended (20 Dec).
7. Model limits found while building the Doppler fit: a stent with a waist lifts the middle velocity only, so a middle reading below the ends is not reachable. (The hepatic artery's 270/120 is answered: engine PR 79, his pick A on 10 Dec. The artery's own Doppler factor and a smaller buffer at full portal loss give healthy 62/20 and 138 after TIPS; sources in /mnt/project-files/ha-doppler-fit-10dec/proposal.md. A real 79/30 after TIPS is still below every cohort, so the fit still lowers `habr` for that patient.) Next on the artery, picked: a separate thread to make it narrow after a meal (Fisher 1998, Joynt 1995, Numata 1998).
8. Untreated cirrhosis at 100% stepped by weeks reaches RA 10 to 13 (CO ~11): the kidney balances only once the atrium is stretched. Kept by his ruling (10 Dec, "Keep it, document why"); why, the arithmetic and the laws tried are in the engine's literature/notes/untreated-ra-overflow.md (hales-engine PR 76, merged 10 Dec at 11aa72e; app pin unchanged, no numbers moved). Known off: CO above cohorts, atrium filled from inside.
9. Engine reds, 13 Dec: none left. Engine PR 99 fixed four; PR 100 (a31c1be, no engine number moved) ruled on the other seven by his three cards: the ramp kept with sourced bars (TIPS clears a 7 L belly in about 2 weeks, faster than Quiroga's month; untreated plateau 6.1 L, 12.7 mmHg), the kidney's narrowing kept in a severe caval block (route opens 7.7 % of its range), and Budd-Chiari day-14 protein 2.29 g/dL noted as a limit. Five concessions in the engine's validation/concessions.json carry each ruling and what closes it. The app pin stays at 9331192 (PR 100 changed no src).
10. Small known leftovers: Carvedilol slide 5 close-up (HVPG label crossed by the FHVP leader); Balance slide 6 of the ascites talk still glows the liver. None asked for.

**Parked on purpose:** GFR, FF, FENa, creatinine, HRS (branch e4fa65b on the engine, dropped 7 Dec); engine audit items on hold per him (37/37 overstated, renin direction, terlipressin urine Na, Banares timing, albumin 1.88); NSBB set-point engine branch. **Rejected, must never return:** Wedge routes, sharp neighbour lobule copies and "Detailed neighbours", dye, Lite figure, card flip/settings side, editor mode, large cel dew beads, drops that bend what is under them.

## 5. Where to look

- In the repo: AGENTS.md and CLAUDE.md (instructions), docs/HUMANIZED-DESIGN.md, docs/approved/ (one sheet per approved look), docs/decisions.md (one-line why's), docs/release.md.
- `npm run notes-pages -- --talks <ids|all|random:N> --pages <all|first|last|middle|1,3,5-7|random:N> --device <letter|iphone|both> --out <dir>` (14 Dec): real printed-notes pages of chosen talks as a PDF plus 200 dpi JPEGs cut from it and a contact sheet; prints every path. `-- --list` names the talks; `--random-pages N` draws N pages across the talks; `--seed S` repeats a draw. It does npm ci and the bakes itself, draws the real figures, one talk at a time, and fails a talk rather than print a stand-in. Faults checker: `node scripts/notes-proof.mjs`.
- `npm run spoiler-check` (11 Dec): the editorial list of slide titles that give away their own answer, for a human pass; `-- --deck <ids>`, `--band strong`, `--out <dir>`. Report from 11 Dec: /mnt/project-files/spoiler-check-11dec/.
- Project shared folder (Claude threads only): HANDOFF.md, MEMORIES.md and PROJECT-INSTRUCTIONS.md (the 8 Dec handoff, his standing words, the full instructions); capture-review/ and reviews/; mock folders such as fluid-balance-mocks-9dec, kidney-card-mocks-9dec, lobule-dew-interportal-9dec, tips-ultrasound-patient-9dec.

## 6. The log: one file per push (docs/handoff/)

The log is a folder, not a list in this file (17 Dec 2026). This file used to take a line from every push and changed in 866 of a week's 1,728 commits, so every thread conflicted on it. Now each push adds its own file and nobody edits anyone else's.

- **Read the newest pushes:** `npm run handoff -- list 20` (name, the commit that added each, title), then open the files in `docs/handoff/`. Before the folder existed (17 Dec 2026): `docs/handoff-archive.md`.
- **Log a push:** `npm run handoff -- new <a few words>` makes `docs/handoff/<YYYY-MM-DD>-<HHMM Eastern>-<slug>.md` with the three headings. Fill in **Problem**, **Fix** and **To test** (hash: not written, `list` finds it from git; status line "pushed, not yet seen"). Under about 120 words, 6,000 bytes at most. Commit it in the same commit as the work.
- **Rules** (pinned by `tests/docs-exist.test.ts`): the file name has that shape, the first line is a `# title`, it says how to test, and it is small. Never edit or delete another push's file; fix forward with a new one. Add nothing to this file for a push.


## 7. How to update this file

1. **On arrival:** read sections 1 to 4, then `npm run handoff -- list 20` and `git log --oneline -20` on the integration branch. Log any push the folder is missing when you can tell what it was.
2. **On every push:** one new file in docs/handoff/ (section 6), in the same commit as the work. Never write "fixed" for anything he has not seen.
3. **When a status changes:** edit section 3 or 4 in place (a question answered, a problem found). Say "seen" only with his date and words. This is the only editing this file takes, so it rarely conflicts.
4. **Keep it small:** this file holds rules, the current state and open questions. Do not copy AGENTS.md here, and do not paste long reports: link a file in `/mnt/project-files/`.
5. **No secrets.** No email addresses, tokens or keys, no private details of his life.
6. **Conflicts:** two agents editing section 3 or 4 together: fetch and rebase first and keep both agents' words. Pushes never conflict in the log, each is its own file.
