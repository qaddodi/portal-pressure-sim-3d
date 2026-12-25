# three-model-fixes-bleed-hb-he

Logged: 25 Dec 2026 1:11 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** three study misses the ledger found: heart rate after blood loss rose +26 where volunteers rose +8 (Johnson 2014, Tomo 2021); resting haemoglobin sat 1 to 2.5 g/dL under every cirrhosis cohort (Villanueva 2016, Simbrunner 2020); schistosomiasis and PSVD read "Moderate" encephalopathy risk against a published rate of 0.5 to 4 % overt HE. He chose all three on cards, 25 Dec 2026.
**Fix:** engine PR 146 (pin bd7067fe): the volume afferent 1.5 to 0.5; the liver-disease anemia term cut because it counted red-cell loss twice beside the plasma dilution; the encephalopathy label Low under 0.35. App: HE cuts in `src/ui/bigtime/measures.ts` and `table-marks.js`, repin of every pin-fed file, tutorial PDFs and search titles remade. Bleed in 72 hours: the door patient now reads 94 beats, so the test asks for a shock index of 0.9 and the notes say "his pulse" instead of "tachycardia". Report with every slide moved: `/mnt/project-files/model-fixes/bleed-hb-he-slide-diff.md`.
**To test:** open Variceal bleed, Hyperdynamic (1 L loss), Landmark trials (bleed), Bleed in 72 hours (door); any cirrhosis slide's Hb tile; the HE tile on a schistosomiasis or PSVD slide. `node --test tests/bleed-72h.test.ts tests/bigtime.test.ts`.
