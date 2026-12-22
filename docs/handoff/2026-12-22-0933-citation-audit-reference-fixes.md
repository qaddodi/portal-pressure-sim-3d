# citation audit reference fixes

Logged: 22 Dec 2026 9:33 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** a citation audit found three wrong reference details. The rescue-TIPS sentence cited Baveno VIII 4.8 and 5.31 but the statement is 4.13; the HVPG notes called 3.13 carried over (it is new); Ginès lost the accent on the albumin paper card.
**Fix:** 4.13 added on the varices slide and in the choose-treatment notes; the "carried over" words removed; the accent restored. Clinical wording findings are listed for his ruling, not changed.
**To test:** `node --test tests/clinical-citations.test.ts`; read the second-to-last varices slide and the albumin paper card.
