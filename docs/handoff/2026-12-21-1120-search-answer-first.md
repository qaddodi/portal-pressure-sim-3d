# search-answer-first

Logged: 21 Dec 2026 11:20 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** he asked for a better Search (mocks in /mnt/project-files/search-redesign-21dec/, he picked B). The live Search said "tips 20" places 20 mm but placed 12;
"+3 months" ran 6 months; drug rows toggled off with no word; no typos or abbreviations; slides could not be found; an empty field was nearly blank.
**Fix:** answer first (docs/approved/search.md). The top row says what Enter will do, read from the one size table the orders use (`RANGES`, palette-orders.ts), so the words
cannot promise what the order will not do (the root cause: two ranges). Time phrases parse to days. Rows grouped by kind; a side pane on wide screens with sizes (Seg).
Typos, aliases, abbreviations and slide titles (`slides.generated.ts`, `scripts/gen-search-slides.mjs`) are found; the main menu's filter forgives typos the same way.
Left out on purpose: live HVPG/PPG in the pane (the dock shows them). The phone sheet keeps one height so the field never moves.
Quarantined `contrast-pairs` (the trial card's `--s1` ink, fae53438, not this push). Gate PARTIAL: 15 chart-data files not run (stale bakes).
**To test:** Mac: press /, type "tips 20", "tisp", "saag", "+3 months", "nsbb"; the pane shows sizes. iPhone: Search, type "pv". `node --test tests/search-finder.test.ts`.
