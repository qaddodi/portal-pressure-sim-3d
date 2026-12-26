# Study ledger read again at the new engine pin

**Problem:** the preview moved the engine pin to 4472a214 while the branch that records the engine's study verdicts was waiting, so `src/engine/LEDGER.json` still named bd7067fe and `tests/engine-pinned.test.ts` failed after the merge.

**Fix:** `node scripts/sync-engine.mjs --engine-ref 4472a214` wrote the ledger again. The engine copy and every model number are unchanged; only the ledger file differs.

**To test:** `node --test-force-exit tests/engine-pinned.test.ts tests/pin-stamps.test.ts`. Pushed, not yet seen.
