# notes-proof-wait-selector

Logged: 17 Dec 2026 10:59 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** `npm run notes-pages` waited for any `.full.paged .sheet`, which also matches the hidden copy the page maker lays sheets in (an aria-hidden probe with the same classes). A laying that takes longer, or a second one, made the harness take the partial sheets (2 pages of an 11-page talk).
**Fix:** `scripts/notes-proof/render.mjs` waits for `.full.paged:not([aria-hidden]) .sheet`, the real notes only. Harness only; no app code changed.
**To test:** `npm run notes-pages -- --talks varices --pages 1 --device letter --out DIR` still reports all 11 pages.
