# Engine imports through one place, an architecture overview, and a smaller colour table

Logged: 24 Dec 2026 11:20 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem.** Code review F1, F9, F12, F13 and F19: the app imported the vendored engine's internal files directly; there was no overview of how the app is put together; the organ colours repeated the same blocks five times; nothing pinned the sentence the printed notes use to tell a study's table from a chart.

**Fix.** `src/engine/model/<name>.ts` names each engine module the app may use, and lint rule `engine-through-facade` holds new and touched lines to it (old imports stand). `docs/architecture.md` is the overview; `docs/layers.md` says the tiers hold per file. `src/looks/organ-tones.ts` is 61 lines with the same values (compared equal before and after). One test in `tests/study-card.test.ts` pins the notes' table wording. Nothing on screen changes.

**To test.** `npm run lint` and `node --test-force-exit tests/study-card.test.ts`.

**Left for when the other threads have finished.** Convert the old engine imports to `model/`; rename `clock/frame.ts`; split `ui/shell`; move `theme-tokens.js` into `looks/`; one store for open panels (F8); fold wording-only overlay entries into their slides (F20).
