# Facts: one Doppler normal/abnormal pair, plain means lines, real sources, sign-off on number and source

Logged: 19 Dec 2026 5:52 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** 19 Dec review K-2, K-3, K-4. The Doppler talk said normal is at least 15 cm/s and abnormal is under 16. 216 of 224 `means` lines in figures.ts were pasted code fragments and 110 sources said "the talks".
**Fix:** one pair, normal at least 16 (`velocity.ge-16-cms`, his 16 Dec pick), abnormal under 16; the Stine 2018 under-15 clot-risk lines and the model's own 15 graph mark are unchanged. All 216 `means` are one plain sentence; 124 placeholder sources now carry the source the 16 Dec check read. Four duplicate keys merged into the hand-written ones. His ruling today: sign-off covers the number and source only (`signoffHash` in scripts/clinical-guard.mjs), so rewording a meaning no longer breaks it; all 262 hashes rewritten once for that.
**To test:** `node --test tests/clinical-facts.test.ts tests/clinical-citations.test.ts`.
