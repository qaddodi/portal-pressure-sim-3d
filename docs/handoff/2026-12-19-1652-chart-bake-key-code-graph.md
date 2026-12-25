# chart-bake-key-code-graph

Logged: 19 Dec 2026 4:58 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the key of the baked chart files was the pinned engine's files, the deck's words and a hand-bumped `BAKE_VERSION`, so a change to a curve, ladder or table function that nobody bumped served the old numbers (19 Dec review R7, D-1, D-12).
**Fix:** the key now also holds a signature of the bake's own import graph (`scripts/chart-code-sig.mjs`, walked as the skin, weld and patient bakes are), cut at named stops: the clock, looks, boot, the engine's page plumbing, React and CSS, the app's chrome, the scene's drawing and the decks' words (deckSig covers them; the engine's files are in the key by hash). The page gets it from the build (`define` in vite.config.ts), node works it out from the same graph. `tests/chart-code-sig.test.ts` runs the real bake on the smallest deck with a loader hook and fails when a file read from inside the key is neither in the key nor a named stop.
**Cost to know:** this push changes every chart file's name, so all 49 decks bake once (10 to 20 minutes, the Bake workflow); until then the preview says `charts_left N` and charts work out live. After that a chart-code edit re-bakes every deck (the code is one key), and an edit to the clock, the UI shell, the scene or a deck's words does not.
**To test:** `node --test tests/chart-code-sig.test.ts tests/bake-budget.test.ts`.
