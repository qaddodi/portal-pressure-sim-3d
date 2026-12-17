# mac-table-and-zoom-left

Logged: 17 Dec 2026 1:50 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the per-screen cut table's Mac data-card heights were stale (ascites/lvp 354 vs 416 on the page, albumin/tap, gastric-varices/bleed, encephalopathy/menu), so those slides were cut for a card shorter than the page draws and the last-resort zoom still fired.
**Fix:** `tests/fixtures/screen-cut-inputs.json` now holds the walked Mac heights (max with the old value) and `screen-cuts.generated.ts` is remade (0 slides "cannot fit" in every class). Root cause: table inputs are walked heights, so they go stale when a card changes.
**To test:** `node scripts/gen-screen-cuts.mjs --check` (current), `node --test tests/screen-cuts.test.ts`.

## What is left (handed to the next agent)
- **Zoom removal is NOT pushed.** It is commit e3e1c7cd2 on branch `claude/project-thread-ukoprp` (CardLayer fitK/wfitK/holdMap removed, `dataFitOf`/`wordsFitOf` gone, tests updated; tsc, lint and its tests pass). Push it only when a walk of both iPhones and both Macs shows no card overflowing without zoom.
- **Walk of the removal build on ascites** (`scripts/card-drift-probe.mjs mac|mac-short ascites`, in a frozen worktree with node_modules and public/baked symlinked; run in a live turn, background runs die when a session idles) still overflows three words cards: Mac ascites/lvp part 0 (inH 446 in 387), Mac-short (1180x780) ascites/saag (444 in 371) and lvp (401 in 327). The page's lvp title sets at the big size in part 0 but the model's title is the small `long` one, so check `markLong`/`fitTitles` against the model's title height for part 0 of a `cardFirst` cut.
- Albumin tap, albumin trials-2 (data card), landmark-trials earlytips-2 on Mac were zoomed in the last 7-deck walk (before the table fix, not re-walked on the removal build).
- Then the full Mac and Mac-short walks (43 decks each), foreground, in pieces; regenerate the table from them.
- iPhones (402x874, 440x736): clean on the 18 decks re-walked after bb0e265d2; the full walk was last run at 0580ccf0f.
