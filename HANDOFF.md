# Handoff: read this first

This file is the running memory of the project for every agent that works here (Claude threads, Codex, anyone else). Read it on arrival. Add one file to docs/handoff/ (section 6) with every push. State checked against the repo: 22 Dec 2026, 4 PM. Older log and state: docs/handoff-archive.md. Dates and times are Eastern unless marked UTC.

What this is: an interactive 3D medical teaching simulator of portal hypertension and liver haemodynamics, for Mohammad, a transplant hepatologist who teaches US physicians. The physiology engine is a mathematical model of the human circulation fitted to published human studies. On clinical content his word is final, and his newest word beats everything written here. The app has 44 talks, a figure with four views (Anatomy, Circuit, Lobule, Sinusoid), a Tests card with nine tabs (Pressure, IR, Doppler, Endoscopy, Ascites, Kidney, FibroScan, Readouts, Trials), histories and printed notes.

## 1. Rules that do not bend (short form)

The long form is AGENTS.md (how the code is built and checked) and docs/HUMANIZED-DESIGN.md (how it must look and read). Where this list and those disagree, ask; do not guess.

1. **Branches.** The integration branch is `claude/project-thread-ge1swr`. It deploys the preview at https://qaddodi.github.io/portal-pressure-sim-3d/preview/. Pushes to it need no approval from him (9 Dec: "yes always push to preview"). Never push `main` and never merge to `main` unless he says so. Fetch before you start and before every push. Never undo another agent's commit. If your own push breaks something, revert it first, then debug.
   - Claude project threads, since 22 Dec (he approved one merge thread): they do not push the integration branch themselves. Each pushes its own branch and hands it to the merge thread ("Coordinate merges to the preview"). Any other agent still pushes straight to it after merging the current tip.
2. **The engine is vendored.** `src/engine/` comes from the separate repo qaddodi/hales-engine through `scripts/sync-engine.mjs`. Never hand-edit `src/engine`. Fix the engine in its own repo, then sync. Engine PRs merge to the engine's main without asking. The engine's own GitHub checks cannot start (billing), so the proof is `npm run merge-proof` in that repo: here, or with `--server` on this repository's free machines (`.github/workflows/engine.yml`). The app pins an engine main commit. A pin move is one command, `npm run repin -- --engine-ref <hash> [--allow-unmerged]`: it syncs, makes again every file the pin feeds (list: `scripts/pin-derived.mjs`), and prints the engine commits and golden readings that changed. `npm run repin -- --check` lists what is stale.
3. **Root cause, everywhere.** Name the wrong code path, prove it with numbers, list every place that path runs (every deck, slide, lens, look, Mac, iPad, iPhone) and fix them all in the same push, with a test that covers them all. If the cause cannot be proven, say so in one line instead of pushing a guess. Fix only the complaint: card height, content, fonts and approved looks never change as a side effect.
4. **Never say "fixed".** Until he has seen it, the word is "pushed, not yet seen".
5. **Humanized, always.** Design: docs/HUMANIZED-DESIGN.md and the approved sheets in docs/approved/<feature>.md (read the sheet before touching a feature, update it in the same push when he rules). Hard bans: no pill with a dot, no chips or badges, no speech bubbles or tails, no underlined tabs or words, no serif on cards, no calculators, no glow unless he asks, no sharp-cornered rectangles in figures or charts (chart zone background bands are square). Print never looks worse than the app. Words: plain, US physician voice; Baveno VIII is the only guideline named on screen.
6. **He is not the tester.** Never ask him to look, test or screenshot. Runs the work needs, headless ones included, happen without asking him (21 Dec). Prove the feature you touched runs before pushing.
7. **Never cite physiology from memory.** Look it up and say whether each number was read from the repo, read from the paper, or not verifiable.
8. **Directive versus mock.** "Fix", "build", "do it" or a picked number means build. "Mock", "options", "ideas", "show me" means pictures only until he picks. "Investigate" or "why" means report the cause and build nothing. A build from a mock applies app-wide. View every design page yourself before sharing it.
9. **Asking him.** Nothing major changes without a numbered multiple-choice card with one recommendation. Decide small things yourself. Once decided, stick to it.
10. **Money.** Never spend his money or suggest paying, budgeting or buying anything.
11. **iPhone means 18 Pro and Pro Max only** (about 402 x 874 and 440 x 956 pt). A Safari window can be shorter (his self-test was 440 x 736), so nothing may clip there.
12. **Privacy.** A static site publishes every string in its bundle, so no email address ships and `scripts/dist-addresses.mjs` fails a build that holds one. Feedback is Settings > Copy feedback report, which sends nothing. Keep his address out of the repo, logs, guides and mocks.

### Push report format (his words, 9 Dec)

One report per push, under 80 words: the hash; what was wrong; how it was fixed; how to test (a "To test:" line). Say "pushed, not yet seen" once. Open with anything still open that needs him. Attach a before and after picture for any look change.

## 2. Getting started in a fresh container

- Check out `claude/project-thread-ge1swr`, then `npm ci --ignore-scripts`.
- Run `npm run pre-push` before every push: the short check (typecheck, lint, your changed tests, the quickest tests that name a changed file, a trial build), a few minutes. The server gate runs everything else after the push reaches the preview branch: read `gate/quality` and fix or revert a red. `--full` runs it all here (`-- --bake` bakes stale chart numbers first). Install the git hook once with `npm run hooks`. Known-red tests live in `tests/quarantine.json`; never `--no-verify`. Never run the whole suite in a thread.
- The server runs the same gate (`.github/workflows/gate.yml`, status `gate/quality` on the commit; docs/ci-gate.md), split over eight runners: green is complete, amber is PARTIAL (chart numbers not baked yet, or files a late run never started), red failed. The other workflows are pages.yml (builds and deploys), bake.yml (chart numbers), and two started by hand: engine.yml (the engine's proof) and walk.yml (the slide walk).
- The server gate ends with a speed guard (docs/speed-guard.md; `--full` runs it locally, the short check does not): a push that downloads more, loads slower or draws more fails there. A cost he accepts carries a `Speed-Raise:` trailer.
- The gate does not run the deploy's own build (on 22 Dec an address inside a library stopped every deploy). After adding a library or changing the build, run it once:
  `PPS_BAKES_ELSEWHERE=1 VITE_CHANNEL=preview VITE_BUILD=local@check npm run build` (about 1 minute). Otherwise never run `npm run build` in a thread.
- Boot timing tests need `node scripts/ensure-baked.mjs` first. The boot entry has a wire-byte budget (scripts/boot-budget.json, tests/boot-entry.test.ts).
- A test may not add a regex or `includes` over raw source: read shader text through tests/shader-text.ts. Every ShaderMaterial needs a name; `half` is reserved in GLSL ES.
- Pictures without a browser: build the frame with `courseFrame` / `curveFrame` (tests/charts-helpers.ts), turn it into SVG with `frameSvg` (src/ui/charts/svg.ts), rasterize with cairosvg.
- Project files (mocks, reviews, ledger) live outside the repo in the project's shared folder (`/mnt/project-files/` in Claude threads). Other agents without it: ask Mohammad.

## 3. Where things stand (22 Dec 2026)

- **Preview and main.** The preview follows the integration branch (`/preview/build-info.txt` names the commit). `main`, the live site `/`, is fdd41c86 since 25 Dec (preview a8dfee35, on his "Merge to main", that release only); before it, the 19 Dec merge e216ef40, and reverting fdd41c86 on `main` is the way back. He merges "After I've looked at it" (22 Dec). `main`'s build also refuses code without a complete green `gate/quality`.
- **Engine pin:** read `src/engine/PINNED.json`. The engine's main can be ahead by validation-only commits.
- **The 21 Dec release block (volume response) is lifted** by his card; the albumin "Model limit" line came off on 22 Dec (docs/decisions.md).
- **Reached the preview on 22 Dec** (he has not confirmed most of it): an iPhone remote for talks (docs/approved/lecture-remote.md), a new loading screen, heavier icons, larger flow darts, bigger slide titles,
  a shorter card move between slides, two cleaner line charts, a dark endoscopy screen, printed notes laid from a recorded layout, plain-words search, share links that keep a patient's history, faster model steps.
- **Still landing at 4 PM on 22 Dec:** the citation wording fixes (his "Apply A, B and C"), follow-ups to the iPhone remote and test repairs. Pull often.
- **Before and after page:** `npm run before-after` shows him which slides a push made look different (docs/before-after.md). No push waits for it.
- **Ideas he declined** (22 Dec): release hardening, a "treat the patient" case, two patients side by side, procedure films, a battery test, one-tap problem report, camera moves, preparing the next talk in the background; and "no for now" to a glossary, a talk builder and a guideline-update list.
- **What was built and when:** docs/handoff/ (`npm run handoff -- list`) and `git log`.

## 4. Open problems

1. **iPhone figure frame rate.** On 22 Dec his `?perf` read 15 fps on a cool phone, and later 20 moving frames a second with little processor work. One counting fault in `?perf` was fixed after that; his next reading is awaited. The figure never steps its own detail down (19 Dec), and a change that alters the look needs his word.
2. **iPhone remote on hospital Wi-Fi.** Networks that keep devices apart block it. He chose the iPhone's hotspot and no relay (22 Dec).
3. **Treatment talk wording:** the spoken line says the model has carvedilol lowering the HVPG furthest of the drugs, and that trials find it at least equal to propranolol (`src/decks/rw/kit/treatment.ts`). Whether he ruled on it is not recorded.
4. **Model limits.** A stent with a waist lifts the middle Doppler velocity only. A fluid load held for hours in health raises the right atrium more in the model than in studies, and a drug or TIPS started while a load is still in the vessels is read as part of the load. Untreated cirrhosis at 100% reaches a right atrial pressure of 10 to 13 mmHg, kept by his ruling (engine `literature/notes/untreated-ra-overflow.md`; its numbers predate the 21 Dec venous refit).
5. **Study misses.** The engine's `validation/concessions.json` lists the accepted exceptions (25 open on 22 Dec), some with review dates; an overdue one turns `concession-review` red. The ledger of the morning of 22 Dec (project files, `validation-ledger/`) shows 26 study rows outside and 8 in the wrong direction. He approved work on them; not started.
6. **Older items not rechecked:** untreated tense ascites raises renal blood flow and lowers renin by 60 days (left on hold by him); Carvedilol slide 5 close-up (HVPG label crossed by the FHVP leader); Balance slide 6 of the ascites talk glows the liver; portal circulation slide 4 label overlaps on Mac and iPhone and iPhone Chart procedure names collapsing to "+4" (both seen 21 Dec).

**Parked on purpose:** GFR, FF, FENa, creatinine, HRS (branch e4fa65b on the engine, dropped 7 Dec); engine audit items on hold per him (37/37 overstated, renin direction, terlipressin urine Na, Banares timing, albumin 1.88); NSBB set-point engine branch.

**Settled, do not reopen or bring back:** Wedge routes, sharp neighbour lobule copies and "Detailed neighbours", dye, the Lite figure as a choice (the fallback on a very slow device stays), card flip/settings side, editor mode, large cel dew beads, drops that bend what is under them. The 11 Dec whole-app atlas redesign was rejected. Vessel colours and the veil stay as they are (21 Dec), and the organ palettes proposed with them were dropped. New vessels join like real branches: same tube, same colour, welded. Nightly runs are off for good. Also turned down on 22 Dec after mocks: a home screen or talk covers, new light and shadow on the figure, a new title page for printed notes, and changes to the Doppler screen or to other charts. `?audit` Capture Random stays a fresh random pick. Constrictive pericarditis is rare, so fits weigh against it.

## 5. Where to look

- In the repo: AGENTS.md (instructions), docs/interfaces.md, docs/HUMANIZED-DESIGN.md, docs/approved/ (one sheet per approved look), docs/decisions.md (one-line why's), docs/ci-gate.md, docs/release.md.
- `npm run notes-pages -- --talks <ids|all|random:N> --pages <all|first|last|middle|1,3,5-7|random:N> --device <letter|iphone|both> --out <dir>`: real printed-notes pages as a PDF, JPEGs and a contact sheet. `-- --list` names the talks. Faults checker: `node scripts/notes-proof.mjs`.
- `npm run spoiler-check`: slide titles that give away their own answer, for a human pass.
- Project shared folder (Claude threads only): `HANDOFF-NEW-PROJECT-21dec.md` (his standing rules as of 21 Dec), `validation-ledger/`, and each thread's mock and review folders.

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
