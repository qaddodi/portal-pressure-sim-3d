# buttons-one-layer

Logged: 19 Dec 2026 4:54 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** review R3 (19 Dec): 98 raw `<button>` elements in `src/ui` beside the shared Button, each outside the one place buttons are decided, held only by a lint allowance.
**Fix:** `Control` (src/ui/surface/Button.tsx) is the one way to write a `<button>` outside `src/ui/surface/`. It draws nothing, so all 98 moved onto it with the same classes and the same DOM (type="button", the same attributes): no look change. The lint rule raw-button is now strict (it left TOUCHED_RULES) and also catches `createElement('button')` in .ts/.tsx. Four source-reading tests follow the new tag name. docs/approved/buttons.md says what is left.
**Not changed (needs his mocks):** icon heights (H-4), the one chosen state (H-7), the focus ring offset (H-16), the disabled text colour (H-8), Seg copies (G-13).
**To test:** `node --test tests/lint-rules.test.ts tests/button-system.test.ts tests/bar-table.test.ts tests/capture-choosers.test.ts tests/pop-in-app.test.ts tests/scope-lens-no-close.test.ts`; `node scripts/lint.mjs`. On a device nothing should look or behave differently.
