# Printed notes page builder: where it stands (15 Dec 2026, 3:58 AM ET)

> **History, not a to-do list.** A 15 Dec handover, with a 19 Dec status line. Today's printed-notes checks are in `tests/` and `docs/handouts.md`.

Status 19 Dec 2026: the paper is US Letter only (docs/decisions.md, 16 Dec); the gate's blank limit is 12% by the node model (`tests/budgets.json`), the 0 to 5% below is the owner's goal on real pages; the model reads about 10% where real pages read 26 to 33%. `fill.mjs` lives in the project folder only, not in the repo.

Handed from thread "Finish the printed notes to production quality" to the new blank-space thread. Goal (Mohammad): 0 to 5% blank on every printed page.

## Measure (the only number that counts)
- Real pages in headless Chromium, blank "as the eye sees it": type area in 1 mm cells, a cell is ink when any pixel is darker than paper (grown by line leading), mean of all pages but the last.
- Script: `/mnt/project-files/handoffs/notes-blank-15dec/fill.mjs`. Copy to `.scratch/fill.mjs` (git-ignored, never commit). Run:
  `FILLCACHE=/tmp/fc-<label>/ NODE_PATH=$(npm root -g) NOWRITE=1 node .scratch/fill.mjs <talk ids>` (needs `node scripts/bake-cache.mjs restore` and `node scripts/bake-charts.mjs --only <ids>`).
- Use a fresh `FILLCACHE` per commit: the older copy cached figure captures in /tmp by talk id, so earlier rounds re-used stale figures. Run with nothing else heavy on the machine (fonts time out under load and page counts shift).
- `compare.sh` (same folder) interleaves two worktrees talk by talk. Mohammad approved headless measuring "until blank is fixed" (card, 14 Dec 11:49 PM ET).

## Numbers (same script, fresh captures)
Yesterday 4:52 PM (b24ea008c) to 27c89657b: circulation 34 to 27, sites 32 to 26, hvpg 35 to 30, where-resistance 28 to 26, variceal-bleed 34 to 31, gastric-varices 39 to 30.
Log: `/mnt/project-files/handoffs/notes-blank-15dec/compare-b24ea008c-vs-27c89657b.log`.

## Where the blank is (eye measure, per page)
About 3 to 6% outside every box, 7 to 10% white inside figures (a rectangle crop can't remove it: it needs camera framing in scene/camera/notes-frame.ts or words that follow a figure's outline), 5 to 9% beside plates, 9 to 15% short columns.

## Code
- `src/ui/deck/notes-pages.ts`: composer, laySheet, Try versions (runOn, besideMore, headAhead), fitEnd, the L6 review re-lay (no last-page stub).
- `src/ui/deck/notes-blank.ts` `sheetBlank`: one blank measure for the page maker's score and the node model. Counting figure-inner air in the score made real pages worse (circulation 27 to 31), so the page maker passes `inner=false`.
- `src/ui/deck/figures/group-crop.ts`: group panels cut to one shared stage. `notes-wrap.ts` trimEmpty/unionExtent.
- Node model of every talk: `tests/notes-model-dom.ts`, rules `tests/notes-journal-rules.ts`, run by `tests/notes-journal-letter.test.ts` and `notes-journal-iphone.test.ts` (about 70 s each, keep under 150 s).
  L1 to L8 pass. Todo: headWords (4 iPhone faults), noLoneColumn (36), pageBlank 5%. The model reads about 10% where real pages read 26 to 33%; trust real pages.

## Leads not yet built
1. Beside plates: variceal-bleed p9, block 14's words end halfway beside Fig 14 and block 15 does not run on beside it (find why besideMore/headAhead stop).
2. A block's top breaks after its heading and about 3 lines, its figure floating to the next column or page head (noLoneColumn, encephalopathy p8's 59 mm Summary top).
3. headWords: the room check under a heading must look past its waiting figure to the words.
4. Figures grow to absorb a short page's remainder; full-page and full-bleed plates (subject and names inside 6 mm of the trim).
5. Step monitors drawn at their real panel width at pagination time (stepChartW).

## Golden plans and the real-page gate (19 Dec 2026, review items J-3 and J-1)
- **Golden layout plan per talk** (`tests/fixtures/notes-golden/<talk>.txt`, Letter only, from the node model, no browser): every sheet, region, column and box with its place, height and first words. The journal suite
  (`tests/notes-journal-suite.ts`) fails with the first changed line when a talk no longer lays out as recorded. After a deliberate change: `node scripts/notes-golden.mjs <talk>` (or no argument for all) and read the diff; that diff is the review.
- **The hard blank gate reads real pages** (`tests/notes-real-blank.test.ts`, ceilings `tests/notes-hole-ceiling.json`, frozen, only down). The old gate judged the model, which read about 10% where printed pages read 26 to 33%.
  The record `tests/fixtures/notes-real-blank.json` holds, per talk, the holes (a rectangle of paper 45 x 13.2 mm or more with figures painted solid, `scripts/notes-proof/checks.ts` rule 2) on every real Letter page.
  Measure: `node scripts/notes-proof.mjs <talk> --devices letter --out <dir>/` (headless, about 3 minutes a talk, `--figure-s 240` on a slow machine), then `node scripts/notes-real-blank.mjs <dir>/report.json`.
  A record is stamped with its golden plan's fingerprint: when a talk's plan moves, the test says to measure it again.

## Recorded layouts (22 Dec 2026)
- A full search of a talk's layout takes minutes, far past the app's 15 s for tries after the first (`LAY_SPARE_MS`). So it runs ahead of time: `node scripts/notes-recipes.mjs <talk>` (headless, 5 to 40 minutes) writes the versions each sheet took into `src/ui/deck/notes-recipes.json`, and the app lays that record in one pass (`notes-recipe.ts`).
- A record is found by where each sheet starts. After a deck's words change, some sheets miss and the talk is laid the normal way, so run the recorder again for that talk, then measure it (`notes-proof`, `notes-real-blank.mjs`).
- The search starts beside the app's own layout, judges by the blank rectangles (`notes-holes.ts`, the same search the proof uses) and sets no figure under three quarters of the width the app's own layout gives it (the ncph, prehepatic and tips-candidacy records are older than that floor).
- **Whole-talk search (25 Dec):** `node scripts/notes-recipes.mjs <talk> --walk 6 --wide --figures <dir>/` searches all sheets together and writes the record only if it beats the one there. Judge it with `notes-proof.mjs`; run at most 3 at once.
- **Every talk has a record since 22 Dec** (his pick, "speed + screen B; don't change the pages"). `node scripts/notes-recipes.mjs <ids|all> --own [--figures <dir>/]` keeps a record that still fits (seconds), or lays the talk as the app does with time for 8 layings and records that (1 to 7 minutes).
  It also writes `src/ui/deck/first-pages/<talk>.json`: the page count and the page 1 figures' outlines the waiting sheet shows (`figures/first-page.ts`). After a deck's words change run it for that talk; until then the talk is laid the slow way and the sheet shows no page count.
- A sheet's place in the record leaves out letters drawn inside pictures, so a figure's name coming or going no longer loses the record (Varices missed every sheet that way).
- Safari measures text a little differently from the headless browser the records and limits are made in, so an iPhone may miss some sheets; a pass with missed sheets stands when no more of its pages are over the blank aim than in the record (`over`).
  Tried only by nudging letter spacing in Chromium: Safari itself has not been run.
- Searches run at most four at a time on a 16 GB machine.
- Some records (ascites, tips-complete, albumin) were finished by changing one sheet's version and keeping the whole plan; a fresh search may not come out as tight. A record that splices sheets must name every sheet, or the layout after it moves.

## Three page changes (25 Dec, his card "All three")
- Five-panel groups: `notes-side.ts` runs after the sheets are laid and only takes blank, so no record moves. Groups with monitors, bleeds or words beside them keep three to a row.
- Words over a lone picture: `wordsUp` (`notes-lay-sheet.ts`), continuations and their Sources line only, never a new heading; the region is marked `raised`.
- Words beside a lower picture: the lift in `tryPlate` (`notes-lay-plate.ts`), only where nothing but figures stands in the other column; the short column keeps the room (`lift-room`).
- Which laying stands: a widened group counts with the blank it had before; a talk whose last page is under half is also laid with `rule.wait` (no words move), which stands if it ends on half or more.
