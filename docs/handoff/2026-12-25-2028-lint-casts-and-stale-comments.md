# Lint refuses the weaker type shortcuts; one stale comment and one timing claim corrected

**Problem:** the unsafe-cast rule saw only `as never` and `as unknown as`, so `as any` and `type X = any` passed. A comment in App.tsx named a `ui/tags` folder, and AGENTS.md said a red sits on the preview "a few minutes".

**Fix:** the rule sees all four, on added or changed lines only (31 old hits stand). App.tsx names the labels folder; AGENTS.md gives the measured gate time. No behaviour changes. The old "wallet" comments in plan.ts, card-rules.ts and device.ts are left: those files feed the chart bake, so even a comment re-bakes all 44 talks. Correct them in a push that re-bakes anyway.

**To test:** `node --test-force-exit tests/lint-rules.test.ts` and `npm run lint`. Pushed, not yet seen.
