# Tests check behaviour, not source text

Decided on the owner's audit of 20 Dec 2026 (finding M5). 399 test files read a code file under `src/` as text and assert on it (`assert.match(src, /.../)`, `src.includes('...')`).
A refactor that keeps the behaviour (code moved to another file, a local renamed, a line reformatted) turns such a test red; the red is quarantined; and trust in the suite erodes.
`tests/dive-blur-anatomy.test.ts` was quarantined for exactly this (it needed one exact line of `scene.ts`, which had moved into `src/scene/parts/dive.ts`).

## The rule

A test imports the function, constant, material or scene and checks what it does or holds: a value, an output, a uniform, the frame the real scene steps to in node.
- Shader text is judged as the driver sees it (`tests/shader-text.ts`: `shaderText`, `driverText`, `block`), or better by the uniform and define values a material carries.
- When the code keeps a decision inside a function, give it a name and an export (a pure helper such as `bandStrength` in `src/scene/post-dof.ts`) and call that.
- To fly the real scene in node: `tests/helpers/dive-fly.ts` (`fly`, `read`), as `tests/dive-blur-anatomy.test.ts` and `tests/dive-pass-through.test.ts` do.
- A rule about how code is written (no `Date.now`, no raw `setTimeout`) is a lint rule (`scripts/lint-rules.mjs`), not a test that greps.

## The guard

`scripts/lint.mjs` (so `npm run pre-push` and the build) runs two ratchets over every test file the branch changed, each against the file's own version at the fork point (`scripts/fork-counts.mjs`; nothing is stored):
- **source greps** (`countGreps`): `assert.match` / `includes` / `.test` on raw source or a raw shader string. A file may not have more than it had.
- **source reads** (`countReads`, added 20 Dec): a `readFileSync` of a `.ts` / `.tsx` / `.js` / `.mjs` under `src/` or `scripts/`, or a `sceneSource()` call. A file may not read more code files than it did; a new test file reads none.
  Data (`.json`), styles and fixtures are not code. Old excess stands; it falls when someone converts the test.

Converting a test: keep its intent (the owner's quote in its header), make each assertion able to fail (break the code once to see it go red), then the count falls by itself.
`node -e "import('./scripts/source-grep-ratchet.mjs').then(m=>console.log(m.countAll(undefined, m.countReads)))"` lists the files still reading code.

## Type checking (audit M2, same day)

`npm run typecheck` is `scripts/typecheck.mjs`: one tsc run with `checkJs` on. `.ts` files and any `.js` with `// @ts-check` in its first lines are judged strict (every parameter typed);
the other `.js` files under `src/` are judged on everything except the "implicitly any" family (a wrong property, call or null is an error, an untyped parameter is not). The engine copy and `scripts/*.mjs` are not judged.
`tests/typecheck-coverage.test.ts` holds `@ts-nocheck` at 0 and the count of `.js` files not yet strict at its ceiling in `tests/budgets.json` (only down). A new `.js` file starts with `// @ts-check`.
`src/ui/deck/kit/import-safety.js` and `share-link.js` (what an imported or shared deck may carry into the page) are strict. The engine's `out = null` defaults type a caller's record as null: `src/engine/stent-typed.js` types them once until the engine repo says `@param {number[]} [out]`.
