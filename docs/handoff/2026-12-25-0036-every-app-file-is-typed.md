# Every `.js` file under src/ is typed (25 Dec review, F2, second batch)

**Problem.** 83 files under `src/scene`, `src/ui/tests`, `src/ui/debug` and the menus and talk tools skipped the untyped-parameter checks.

**Fix.** `// @ts-check` and JSDoc types on all of them; the ceiling of untyped `.js` files is now 0. Comments and types only
(syntax-tree comparison: no runtime change). Build scripts in `scripts/` are judged except for untyped parameters.

**To test.** Nothing to see in the app. `npm run typecheck`. Pushed, not yet seen.
