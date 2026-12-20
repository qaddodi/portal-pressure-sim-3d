# gate cache path matches the bake

Logged: 20 Dec 2026 8:57 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the Gate stayed amber PARTIAL ("43 decks stale") although the Bake workflow had finished and said nothing was left; its log said "Cache not found for input keys enginebakes-".
**Fix:** root cause: an Actions cache is found by its path as well as its key, and the bake and the deploy save under `preview/public/baked` while the gate restored `public/baked` (checkout at the repo root). The gate now checks out into `preview/` and restores the same `preview/...` paths (node_modules and the other bakes too); one more case in `tests/ci-gate-workflow.test.ts` pins that the gate and the deploy name the same path for each cache.
**To test:** `node --test tests/ci-gate-workflow.test.ts`; the Gate run on this push should log "Cache restored" for the chart numbers and, when the bake is current, end complete (green) instead of PARTIAL.
