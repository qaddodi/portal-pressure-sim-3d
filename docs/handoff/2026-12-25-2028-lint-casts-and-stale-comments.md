# Lint refuses the weaker type shortcuts; stale comments and one timing claim corrected

**Problem:** the unsafe-cast rule saw only `as never` and `as unknown as`, so `as any` and `type X = any` passed. Comments still named a card "wallet" on sideways phones and a `ui/tags` folder, and AGENTS.md said a red sits on the preview "a few minutes".

**Fix:** the rule sees all four, on added or changed lines only (31 old hits stand). Comments corrected in plan.ts, card-rules.ts, device.ts and App.tsx; AGENTS.md gives the measured gate time. No behaviour changes.

**To test:** `node --test-force-exit tests/lint-rules.test.ts` and `npm run lint`. Pushed, not yet seen.
