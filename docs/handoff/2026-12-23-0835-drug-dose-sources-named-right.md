# drug dose sources named right

Logged: 23 Dec 2026 8:35 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** 14 entries in the clinical facts table named Baveno VIII as the source of a number it does not give (carvedilol, ceftriaxone, octreotide and bolus terlipressin doses,
albumin in SBP and AKI, rifaximin 550 mg, the 12 mmHg gradient after a TIPS, the 20 to 24.9 kPa rule). The source-check records already held the right source.
**Fix:** each entry in `src/clinical/figures.ts` now names the source its record was read against (AASLD 2024, AASLD 2021, Bass 2010). No number and no word on screen changes;
the record hashes in `signoff.json` move with the source.
**To test:** `node --test tests/clinical-facts.test.ts tests/clinical-citations.test.ts tests/clinical-source.test.ts`.
