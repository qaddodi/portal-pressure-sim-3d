# typecheck js and tests read behaviour

Logged: 20 Dec 2026 7:29 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** his audit (M2, M5): `typecheck: 0 errors` skipped 207 `.js` files under `src/` (checkJs off, 85 files `@ts-nocheck`, incl. import-safety.js and share-link.js); 399 tests read code as text, `dive-blur-anatomy` was quarantined for it.
**Fix:** `npm run typecheck` is one tsc run that judges the `.js` too (`scripts/typecheck.mjs`; untyped-parameter errors only for files without `// @ts-check`), all `@ts-nocheck` gone and ~770 errors fixed (no bug found), the two security files typed strict, `@types/node` 22. dive-blur test now flies the real scene; lint gains a source-read ratchet; rule in `docs/tests-check-behaviour.md`. 399 test files still read code (the ratchet lists them; none may read more); 178 `.js` files are not yet strict.
**To test:** `npm run typecheck`, `node --test tests/typecheck-coverage.test.ts tests/dive-blur-anatomy.test.ts tests/source-grep-ratchet.test.ts`. No visible change on a device.
