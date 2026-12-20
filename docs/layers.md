# Layers: who may import whom

Written 13 Dec 2026 (review recs section 8). The review found 64 `scene/` files importing `ui/`. A view of the figure should not depend on the page around it.

## The order

```
shared   (pure leaves: numbers, tokens, small stores both sides read)
  ^
scene    (the 3D figure, its labels and camera)       clock   engine   state   looks
  ^
ui       (the page: cards, menus, sheets, charts, decks' cards)
```

An arrow means "may import". `ui` may import `scene`. `scene` may import `shared`, never `ui`.

## `src/shared/`

A file lives here when both `scene/` and `ui/` read it and it needs nothing from either: motion scale (`motion.ts`, `a11y/motion.ts`), type roles, gesture words, pressure cuts, the foot note store, the figure image and pending flags, the wait cue, the layout rules (`layout/column.ts`, `card-rules.ts`, `device.ts`), the debug gate and flags.

Lint rule `shared-imports-up` (strict): a file in `src/shared` may not import `ui`, `scene`, `decks` or `debug`. The old address of each moved file is a one-line re-export (`export * from '../shared/...'`), so a UI file that imports the old path keeps working; new code imports the shared path.

## `scene/` importing `ui/`

Lint rule `scene-imports-ui`: an old import stands until its line is touched; a line that adds or changes one fails. The count was 125 import lines in about 56 files; after the first move it is 85 in 42 files.

What is left, and why it does not move yet:

| Target | Lines | What it needs before it can move |
|---|---|---|
| `ui/tests/kit`, `ui/charts/kit` (copied `.js`) | 20 | Byte copies with their own baselines; they do not move by hand. |
| `ui/ui-store.ts`, `ui/shell/store.ts`, `ui/action/selection.ts`, `ui/tests/room.ts`, `ui/case/room.ts`, `ui/shell/room.ts`, `ui/tests/store.ts`, `ui/compare/store.ts` | 27 | Stores the scene reads (what is selected, which sheet is up). Each splits in two: the fact (to `shared`) and the page's actions (stay in `ui`). One store per push. |
| `ui/layout/figure-top.ts`, `ui/layout/plan.ts`, `ui/deck/figure-plan.ts`, `ui/tests/place.ts` | 12 | Layout that both sides use; needs its page-only half cut away first. |
| `ui/charts/colour.ts`, `fmt.ts`, `palette.ts`, `fluid`, `stent`, `criteria`; `ui/text/line.ts`; `ui/action/read.ts`; `ui/surface/Button.tsx` | 14 | Small and movable; next batch. |
| Components (`Stage`, `LabelLayer`, captions) and the rest | 12 | The scene mounting UI. Moves to a `ui` slot the scene is handed, not an import. |

Rule for new work: if `scene/` needs something in `ui/`, move the thing to `src/shared/` (or hand it in as a prop or a store the scene may read), never add the import.

## `debug/` stays out of the build's own chunks (20 Dec 2026)

`src/debug/` and `src/ui/debug/` hold the tools a flag or a tap fetches (the self-test, the snapshot host, the bug packet, the inspector). Outside them a file names them only with a dynamic `import()` or `import type`, never a static import (lint rule `debug-import`, strict). The boot entry holds no file of either (`tests/boot-entry.test.ts`, no stubs).

What every page runs lives elsewhere: the shader guard, the renderer handle and the look board's draw hook in `src/scene/gl/`, the caught-error count in `src/shared/caught.ts`, the share link's state in `src/ui/shell/share-state.ts`, the mail-size cap in `src/ui/shell/feedback-short.js`, a slide's procedure plan in `src/ui/deck/proc-of-stop.ts`, the gate and flags in `src/shared/debug/`. Print notes, Capture this deck and Send feedback still fetch the audit's capture code and the bug packet when tapped: their own chunks, never the boot.

## No import cycles (20 Dec 2026)

No two modules under `src/` (engine aside) import each other's values, directly or round a loop (lint, `importCycles` in `scripts/lint-rules.mjs`; `import type` and `import()` close no loop). Five stood on 20 Dec and each was broken by moving what both sides read into a leaf: `vessels/skin/permanent.ts` and the sewn ends into `vessels/shape.ts` (shape ↔ shunt-ends ↔ skin inventory), `circuit/inventory.ts` (circuit skins ↔ map-sewn), `copiedSlideOf` into `decks/hp/copied-of.ts` (cards/keep ↔ labels/deck-link), `deck/figures/shows-figure.ts` (notes figure blocks ↔ states, timeline, proc-steps), and `endo/jet.ts` reading `ribbon.ts` itself (bleed ↔ jet). The old addresses re-export, so callers did not change.
