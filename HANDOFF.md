# Handoff: read this first, update it on every push

This file is the running memory of the project for every agent that works here (Claude threads, Codex, anyone else). Read it on arrival. Add a dated line to the log (section 6) with every push. Last full rewrite: 10 Dec 2026, 6:30 AM Eastern. Dates and times below are Eastern unless marked UTC (git shows UTC; Eastern is UTC minus 5 in winter).

Who this is for: Mohammad, a transplant hepatologist who teaches US physicians. On clinical content his word is final, and his newest word beats everything written here. The app is a 3D teaching simulator of portal hypertension: 42 talks (about 500 slides), a figure with four views (Anatomy, Circuit, Lobule, Sinusoid), a Tests card with eight instrument panes, histories, a kidney pane and printed notes.

## 1. Rules that do not bend (short form)

The long form is AGENTS.md (how the code is built and checked) and docs/HUMANIZED-DESIGN.md (how it must look and read). Where this list and those disagree, ask; do not guess.

1. **Branches.** The integration branch is `claude/project-thread-ge1swr`. It deploys the preview at https://qaddodi.github.io/portal-pressure-sim-3d/preview/. Every agent rebases on it and pushes straight to it (his 9 Dec word: "yes always push to preview"; no PR needed unless he asks). Never push `main` and never merge to `main` unless he says so. Fetch and rebase before you start and before every push. Never undo another agent's commit; fix forward, no reverts. If you work on a thread branch of your own, push finished work with `git push origin <hash>:refs/heads/claude/project-thread-ge1swr` after the rebase.
2. **The engine is vendored.** `src/engine/` comes from the separate repo qaddodi/hales-engine through `scripts/sync-engine.mjs`. Never hand-edit `src/engine`. Fix the engine in its own repo, then sync. Engine PRs he has approved merge to the engine's main without asking again ("Just merge it"). The app pins that main. Syncing re-records numbers: `node scripts/sync-engine.mjs --engine ../hales-engine --engine-ref <hash>` (add `--allow-unmerged` only while the engine PR is open), then `npm run gen:departures` (about 4 to 10 minutes) and `node scripts/gen-case-numbers.mjs`.
3. **Root cause, everywhere.** Name the wrong code path, prove it with numbers, list every place that same path runs (every deck, slide, lens, look, Mac, iPad, iPhone) and fix them all in the same push, with a test that covers all of them, not just the case he showed. If the cause cannot be proven from code and node, say so in one line instead of pushing a guess. Fix only the complaint: card height, content, fonts and approved looks never change as a side effect.
4. **Never say "fixed".** Until he has seen it fixed, the word is "pushed, not yet seen". This applies to every entry in the log below.
5. **Humanized, always.** Design: docs/HUMANIZED-DESIGN.md and the approved sheets in docs/approved/<feature>.md (read the sheet before touching a feature, update it in the same push whenever he rules on something). Hard bans: no pill with a dot, no chips or badges, no speech bubbles or tails, no underlined tabs or words, no serif on cards, no calculators, no glow unless he asks. Words: plain, physician voice (US), factual; Baveno VIII is the only guideline named on screen. Rejected looks never return (tests fail if they do).
6. **He is not the tester.** Never ask him to look, test, screenshot or tell you what he sees. No browsers and no headless runs unless he approves each one with a numbered card saying why and how many runs (node tests and `npm run layout-check` rules are in AGENTS.md). GitHub Actions minutes are out until 1 Jan: run checks locally. Since 10 Dec no tests run on Actions at all; pages.yml only builds and deploys.
7. **Never cite physiology from memory.** Look it up in the session and say whether each number was read from the repo, read from the paper, or not verifiable.
8. **Directive versus mock.** A directive ("fix", "build", "do it", a picked number) means build. "Mock", "options", "ideas", "show me" means pictures only: build nothing until he picks. "Investigate" or "why" means report the cause, build nothing. Ask only in numbered multiple-choice cards with one recommendation.
9. **iPhone means 18 Pro and Pro Max only** (about 402 x 874 and 440 x 956 pt). A Safari window can be shorter (his self-test was 440 x 736), so nothing may clip there.
10. **Privacy.** His email is the FEEDBACK_EMAIL secret. Keep it out of the repo, logs and mocks.

### Push report format (his words, 9 Dec)

One report per push, as it lands, under 80 words. It gives: the hash; what was wrong; how it was fixed; and briefly how to test. Say "pushed, not yet seen" once. End with a "To test:" line. Open with anything still open that needs him. Attach a before and after picture for any look change.

## 2. Getting started in a fresh container

- `main` holds only a README. Check out `claude/project-thread-ge1swr`, then `npm ci --ignore-scripts` (no node_modules in a fresh container).
- `npm run pre-push` hangs in the container. Run `npx tsc` (must print 0 errors), `node scripts/lint.mjs`, and the test files for what you touched (`node --test tests/<file>.test.ts`). Say in your report what you ran and what you did not. Never run the whole suite or `npm run build` in a thread.
- Boot timing tests need `node scripts/ensure-baked.mjs` first. The boot entry has a file-count and size ceiling (tests/boot-entry.test.ts): put new code in existing files or load it lazily.
- Tests may not regex raw source (source-grep ratchet): read shader text through tests/shader-text.ts. Every ShaderMaterial needs a name; `half` is reserved in GLSL ES.
- Pictures without a browser: build the frame with `courseFrame` / `curveFrame` (tests/charts-helpers.ts), turn it into SVG with `frameSvg` (src/ui/charts/svg.ts), rasterize with cairosvg.
- Project files (mocks, reviews, earlier handoffs) live outside the repo in the project's shared folder (`/mnt/project-files/` in Claude threads). Codex and other agents without it: ask Mohammad.

## 3. Where things stand (10 Dec 2026, 6:30 AM)

Integration branch head when this file was written: 624ab7889 (before this file's own push). Nothing below has been seen on a device by him unless it says "seen".

**Engine pin:** hales-engine commit 7e5808b (PR 74, merged to engine main as 4db53a9 on 9 Dec; same files). The app's PINNED.json still names 7e5808b, which is on engine main, so a plain sync works now.

**Recently built (all pushed, not yet seen):**
- From readings has a Doppler step after Fluid: splenic vein, hepatic artery, a TIPS as a known fact with stent diameter and three stent velocities (594e69a57, engine 7e5808b). Sheet docs/approved/from-readings-doppler.md. Not browser-tested; the step was read-checked only.
- Copy link is one form everywhere: the page address plus `#s=<code>`; the code holds only what differs from the preset (a healthy patient with a TIPS went from 1647 characters to 144); the long form still opens (7c73ccc4a, 5cc9f7f5f).
- Liver shape is each figure's own, so a schistosomiasis liver beside a cirrhotic one no longer draws the cirrhotic nodular edge (9b16a3a24). The split orbit's two figures had shared one baked mesh.
- Liver wears no pinned or tapped outline and no organ halos anywhere; he kept the lymph dew's green edge glow on the liver (cd723c968, bcffa80cc, 9878349dc).
- Kidney card: round 19 picks (Blood B, Sodium A, Fluid B), smooth vessel-to-branch junctions and a ring that never touches the kidney (e6371341f, bf77276b3). Ascites 7 carries the fluid balance card, one size on every slide (59ad521ec, 5200528e9).
- Lymph dew: clear drops with a hint of straw, trails in straw, drops blur as they fade, drops seep outward from the lobule's centre (319cb37cb, ea1ec2ae3, a55b3d97a and others). Sheet docs/approved/lymph-dew.md.

**SVC hole at the right atrium (thread "Fix hole in SVC at right atrium", finished):** he saw a hole in the SVC where it crosses the right atrium, seen from the LEFT side on his devices. Three pushes, in order: 3f3db782f (dithered hole where the epigastric vein lands) and ce7a954e6 (round hole at the epigastric vein's stub) both missed on his devices; 624ab7889 is the third. Real cause found 10 Dec: the skin mesh keeps an opening at the mouth of the absent epigastric vein, and the cava tube is cut under the skin, so from the left you look through it onto the atrium. 624ab7889 makes that vein a growing arm where two other arms stay, so the wall runs on whole; a render at his phone framing (six angles from the left) showed no hole (/mnt/project-files/svc-hole-10dec/). Status: pushed, not yet seen. If he still sees it, reproduce at his exact framing first (inspect camera, 402 x 874 at 2x, yaw -1.4 to 0) with the tube "why" overlay; node `rasterLive` does NOT model the mesh opening and missed it twice.

## 4. Open problems and questions waiting for him

1. GPU cost on iPhone (median about 27 fps, GPU or compositor bound): drop MSAA 4x to 2x or phone scale 1.5x to 1.25x? Changes edge look, so it needs his word. The cause was never measured per pass.
2. Treatment 16 wording: commit 605fbe15a changed "carvedilol cuts inflow furthest" to "lowest" citing Banares 1999 and Hobolth 2012. Whether he ruled on the clinical card is not recorded here. Baveno VIII 4.8 prefers carvedilol; that guideline fact is a different claim from the "furthest" comparison.
3. Untreated tense ascites: the engine's renal blood flow rises to 1.5 and renin falls to 2.3 by 60 days. Clinical item, left on hold.
4. TIPS at the cava: the engine ends the stent at the hepatic vein's junction (PR 68); the app still draws the old end through src/scene/drawn-junctions.ts. Drawing it to end at the cava is a new drawing job (the weld failed at 0.85 and 0.95).
5. Preset switch slowness (settleQuick in the ascites fluid sub-steps, cirr-decomp 1.1 s to 8 s): bake at build, cheaper sub-step, or idle prewarm. Partly done (baked patients load).
6. Main-branch merge of the integration branch: only when he says. Not requested.
7. Model limits found while building the Doppler fit: a stent with a waist lifts the middle velocity only, so a middle reading below the ends is not reachable; the hepatic artery reads about 270/120 where a real patient reads 79/30 unless the fit sets `habr`.
8. Small known leftovers: Carvedilol slide 5 close-up (HVPG label crossed by the FHVP leader); Balance slide 6 of the ascites talk still glows the liver. None asked for.

**Parked on purpose:** GFR, FF, FENa, creatinine, HRS (branch e4fa65b on the engine, dropped 7 Dec); engine audit items on hold per him (37/37 overstated, renin direction, terlipressin urine Na, Banares timing, albumin 1.88); NSBB set-point engine branch. **Rejected, must never return:** Wedge routes, sharp neighbour lobule copies and "Detailed neighbours", dye, Lite figure, card flip/settings side, editor mode, large cel dew beads, drops that bend what is under them.

## 5. Where to look

- In the repo: AGENTS.md and CLAUDE.md (instructions), docs/HUMANIZED-DESIGN.md, docs/approved/ (one sheet per approved look), docs/decisions.md (one-line why's), docs/release.md.
- Project shared folder (Claude threads only): HANDOFF.md, MEMORIES.md and PROJECT-INSTRUCTIONS.md (the 8 Dec handoff, his standing words, the full instructions); capture-review/ and reviews/; mock folders such as fluid-balance-mocks-9dec, kidney-card-mocks-9dec, lobule-dew-interportal-9dec, tips-ultrasound-patient-9dec.

## 6. Log (newest first, append at the top)

Each push adds one line: date and time (Eastern), hash, who (thread or agent), what was wrong, how it was fixed, how to test, and "pushed, not yet seen". Commit your work first, then add the line with that commit's hash and push both commits together. Keep each line under about 60 words.

- 10 Dec 10:50 AM, 762b6d6d2, fluid-tests-tab thread. Wrong: the Ascites head and Fluid balance view (reverted at ac87bb529) read `tab` above its useState, so the pane threw on every open. Fixed: the state is declared first; the view is back, with tests/ascites-pane-mounts.test.ts rendering the pane (every step and the Fluid balance view) in node, which fails on that bug. To test: Tests > Ascites opens; tap Fluid balance and back; sheet docs/approved/ascites-fluid-view.md. Pushed, not yet seen.
- 10 Dec 10:25 AM, ac87bb529, fluid-tests-tab thread. Wrong: 963d25dcb read `tab` above its useState in AbdomenPane, so the Ascites pane threw on every open ("This pane stopped"); no test rendered the pane. Fixed: that commit is reverted, Ascites is as before; the view returns only with a test that renders the pane and a render of both views. To test: Tests > Ascites opens. Pushed, not yet seen.
- 10 Dec 3:40 PM, 963d25dcb, fluid-tests-tab thread. Wrong: the Fluid balance card had no place in the Tests card (he asked for it under Ascites). Fixed: Ascites has a head, Abdomen | Fluid balance (his picks, option 3 and name 2), and the card is its second view, crossfading over the Abdomen parts with no title line; the head costs the sheet (18 Pro Half 509 to 532, belly smaller, 18 Pro scrolls Ascites at Half with a case bar up and sideways), sheet docs/approved/ascites-fluid-view.md. To test: Tests > Ascites, tap Fluid balance and back, on an iPhone 18 Pro and Pro Max. Pushed, not yet seen.
- 10 Dec 9:46 AM, cc9719222, speed thread. Wrong: the liver weep glow measured all 63 edge segments for every pixel it covers. Fixed: the edge is cut in 8 boxed runs and only runs that can be nearer are measured (about 11 of 63); old and new programs rendered bit-identical on 4 edges. To test: a weeping liver (Budd-Chiari, RHF) glows as before. Pushed, not yet seen.
- 10 Dec 9:40 AM, e7ad2eecb, speed thread. Wrong: the label layer and three caption layers made every caption ease redraw the whole 3D; the glow sequence held the clock between steps; liver nodule texture RGBA with one varying byte. Fixed: page-only holds (sinusoid end arrows ask the figure themselves), glow steps on clock.after, R8 texture with constants in the shader. To test: captions and glows look as before; ?perf shows fewer figure draws. Pushed, not yet seen.
- 10 Dec 9:15 AM, be9b21b58, audit-verify thread. His rulings: the path charts and talks said a preemptive TIPS has no age limit; Baveno VIII Fig. 3 footnote says age <75, so they say that now and the 79-year-old (TIPS candidacy) has carvedilol and banding (reverses W-26). MASLD rule-out patient had platelets 147K: cirrhosis 0.42 to 0.40, now 155K, LSM 12.4. To test: Bleeding path chart, TIPS candidacy slide of the 79-year-old, MASLD talk slide 6. Pushed, not yet seen.
- 10 Dec 8:35 AM, 21a6b0d46, speed thread. Wrong: pages.yml ran the whole suite on Actions daily (up to 3 h, result only in the log) with an apt glslang install, and main's first build had no cache in a 10-min job. Fixed: tests job removed (nightly runs off Actions), live build caches its node_modules and bakes, timeout 20. To test: next push deploys as before. Pushed, not yet seen.
- 10 Dec 8:20 AM, d5bfdb1d3 to cc98ab47b, audit-verify thread. Crossing shadows drew on the organs pass (layer 0) and mostly not at all: moved to the vessels pass. Spleen ring lost INK_EDGE; organ art sampled after discard (Apple GPU garbage); offline error page and launch pictures; From readings key words and stale TIPS readings; Baveno VIII copy fixes (pTIPS HVPG >=20, recompensation >6 months, pregnancy note, NSBB response fact); ncph LSM 5.3 re-recorded; tutorial regenerated. To test: vessel crossings show their shadows; Tests > From readings key. Pushed, not yet seen.
- 10 Dec 6:30 AM, 72ab38ffa, handoff thread. This file created and AGENTS.md points at it (docs-only, no code). Seeded from the 8 Dec handoff, his memories and instructions, and the git log to 624ab7889. To test: nothing to run; read it.
- 9 Dec 9:46 PM, 624ab7889, SVC thread. Wrong: the skin kept an opening at the mouth of the absent epigastric vein, so from the left you looked through the SVC onto the atrium. Fixed: that vein is a growing arm where two arms stay, wall runs on whole; render at his framing shows no hole. To test: Healthy, Anatomy, zoom on the SVC, orbit left. Pushed, not yet seen.
- 9 Dec 8:00 PM, ce7a954e6, SVC thread. Wrong: round hole at the epigastric vein's stub (pixels with no weight dropped whole). Fixed: shader shares such pixels among kept arms. Missed on his device; the real cause is the entry above. Pushed, not yet seen.
- 9 Dec 4:13 PM, 3f3db782f, SVC thread. Wrong: skin SVC_E kept the weight of an arm drawn only with the paraumbilical collateral, so dithering made holes. Fixed: route arms keep their host (arm-keep.ts). Missed on his device. Pushed, not yet seen.
- 9 Dec 1:42 PM, 594e69a57, From readings thread. Doppler step, TIPS as a known fact, stent velocities, splenic vein, hepatic artery (engine 7e5808b). To test: From readings, Doppler step, enter a TIPS. Pushed, not yet seen.
- 9 Dec 12:42 PM, 5cc9f7f5f, Copy link thread. Wrong: long links. Fixed: short code with only what differs from the preset. To test: Copy link on a healthy patient with a TIPS and open it. Pushed, not yet seen.
- 9 Dec 12:34 PM, 9b16a3a24, schisto liver thread. Wrong: two figures shared one baked liver buffer, so a smooth liver drew a cirrhotic edge. Fixed: each layer owns its liver positions. To test: split orbit, schistosomiasis beside cirrhosis. Pushed, not yet seen.
- 9 Dec 12:28 PM, 7c73ccc4a, Copy link thread. One link everywhere: page address plus #s=<code>, a talk's slide inside the code. Pushed, not yet seen.
- 9 Dec 12:12 PM, 9878349dc, liver outline thread. Organ glow sheet: he kept the lymph dew's green edge glow on the liver. Pushed, not yet seen.
- 9 Dec 12:11 PM, cd723c968, liver outline thread. Wrong: pinned or tapped outline on the liver. Fixed: OrganPins asks one gate; the liver's ink line stays its own. Pushed, not yet seen.
- 9 Dec 12:09 PM, bf77276b3, kidney thread. Kidney Blood picture: smooth vessel-to-branch junctions, a ring that never touches the kidney. Pushed, not yet seen.
- 9 Dec 10:02 AM to 11:13 AM: be0cf2e98 (kidney words stay inside their bars), a58937be2 (Ascites 7 caveat line gone), 40576d461 and b8b3eb5d6 (engine PR 73: Kidney Blood tab there from the first frame), 5200528e9 (fluid balance card one size on every slide). Pushed, not yet seen.
- 9 Dec 8:43 AM to 9:51 AM: d734e78da (fluid balance equation first), e6371341f (kidney round 19 picks), bbc8e653d and a55b3d97a (lobule dew leaves the interportal lymphatics and seeps outward), 59ad521ec (Ascites 7 carries the fluid balance card). Pushed, not yet seen.
- 9 Dec 6:30 AM to 8:09 AM: d89fa6b07 and 3f2cd4f58 (iPhone perf: faster liver normals, no vessel lines when no name is placed), 2cbdb6c93 (nightly red fixed), b9e7a9004 (lobule drops at least 2 pt), f25b2db6d (dew drops appear colourless), fb0aaf44e (ascites after LVP chart: no green wash with no zones). Pushed, not yet seen.
- 8 Dec 10:39 PM to 11:58 PM: 319cb37cb, ea1ec2ae3, 817342fa2 (dew drops clear, trails in straw, blur as they fade); 812c3e8d7 (capture 6466cbe6: units under slanted heads, fewer organ names on Where resistance 10); a6d9956dd (stronger card frost over lobule and sinusoid); 13b68c034 (readings ease to their own width); 605fbe15a (Treatment 16 carvedilol wording); bcffa80cc (no organ halos); 81e7106eb (nightly red fixed). Pushed, not yet seen.
- Before 8 Dec 10:39 PM: see the 8 Dec handoff in the project folder (section 3 there lists every hash from the lymph dew, perf, self-test, lobule, ascites talk and kidney work). All pushed, not yet seen.

## 7. How to update this file

1. **On arrival:** read sections 1 to 4, run `git log --oneline -20` on the integration branch, and compare it with the newest log line. Anything pushed since that is not in the log is missing: add it when you can tell what it was.
2. **On every push:** add one log line at the top of section 6 in the format above. Hash first, then what was wrong, how it was fixed, how to test, and "pushed, not yet seen". Do not write "fixed" for anything he has not seen.
3. **When something changes status:** edit section 3 or 4 in place (a question answered, a problem found, an engine pin moved). When he says he saw something fixed, say so with the date and his words; only then may the word "seen" appear.
4. **Keep it short.** When the log passes about 40 lines, move the oldest lines into docs/handoff-archive.md (create it) and leave a one-line pointer. Rules live in section 1; do not copy the whole of AGENTS.md here.
5. **No secrets.** No email addresses, tokens or keys. No private details of his life.
6. **Conflicts:** another agent may also push this file. Fetch and rebase first; keep both agents' lines; never delete a line you did not write unless you are archiving it.
