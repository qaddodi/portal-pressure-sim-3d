# notes-figures-count-folded

Logged: 19 Dec 2026. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** `tests/notes-figures.test.ts` was red (17 figures where 23 are asked) after the NRH/PSVD slides, and I had quarantined it.
**Cause:** no figure is missing. All 23 asks print (each `data-fig` once). The PSVD venule, nodules and nodules-trichrome slides each ask for two pictures, and pair-alike folds alike figures into one figure's panels (one figure holds `psvd` with the venule pair, one holds `psvd-stain` with the nodules and trichrome pairs, five panels), so 17 `<figure class="fig">` elements hold 23 pictures. The test counted elements against asks.
**Fix:** the test counts printed pictures (`data-fig`) against asks and holds figures at no more than asks; the quarantine entry is gone. No app code changed.
**To test:** `node --test tests/notes-figures.test.ts`
