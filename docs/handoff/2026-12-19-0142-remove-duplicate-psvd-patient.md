# remove-duplicate-psvd-patient

Logged: 19 Dec 2026 1:42 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** "There is another PSVD patient, remove it." The patient list held "Porto-sinusoidal vascular disorder" and "Porto-sinusoidal vascular disorder with NRH", two patients with identical pressures (the engine preset `psvd-nrh` was `psvd` plus the nodule drawing setting).
**Fix:** engine PR (preset removed, `test/psvd-nrh.mjs` now sets `params.nrh` on `psvd`, golden numbers re-recorded, no other case moved), pin moved with `npm run repin`. The two NCPH nodule slides ("psvd-nodules", "psvd-nodules-trichrome") now stand on `psvd` with `params.nrh 0.8`, the same patient and picture. The menu list, snapshot table and pill names lose the entry; tutorial rebuilt. The two nodule slides' compare rows had no noun (`choice-nouns.test.ts` was red on the tip): both now say "Liver". NRH without portal hypertension stays: it is a different patient.
**To test:** `node --test tests/tutorial.test.ts tests/pin-stamps.test.ts`; patient menu shows PSVD once and NRH once; NCPH talk slides on nodules still draw the nodular field.
