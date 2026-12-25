# A misspelled chart setting in a talk now fails the typecheck

**Problem.** Review F6: a slide's `tool` was an untyped record, and the card that draws it passed everything on with `as never`.

**Fix.** `src/decks/hp/tool-spec.ts` lists each kind's fields; `ToolCardBody` reads them through it. No deck's words or data changed. Imported decks keep the same run-time guards.

**To test.** `npm run typecheck`; `node --test tests/deck-tools.test.ts tests/charts-path.test.ts`. Status: pushed, not yet seen.
