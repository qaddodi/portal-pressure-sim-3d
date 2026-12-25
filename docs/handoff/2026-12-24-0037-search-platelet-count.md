# search platelet count

Logged: 24 Dec 2026 12:37 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** Search still listed the carvedilol slide with 156K platelets after the engine pin changed it to 153K.
**Fix:** `src/ui/search/slides.generated.ts` made again (`node scripts/gen-search-slides.mjs`); the pin move had not rerun it.
**To test:** `node --test tests/search-finder.test.ts`.
