# citation wording changes

Logged: 22 Dec 2026 10:29 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the citation check of the talks found sentences that said more than, or something different from, their source. Mohammad chose "Apply A, B and C" (22 Dec).
**Fix:** all 24 errors, the small qualifiers and both clinical calls are in the talks (list: the Claude Doc "Citation check of the talks, 22 Dec 2026"). Also made to agree with them: the CARTO fill
(gelatin sponge, not sclerosant: procedure words and fill tone), the Guyton line on About (replaced by Guyton, Physiol Rev 1955;35:123), one new fact (`share.range-25-to-49-pct`, Baveno VIII 8.43).
**To test:** carvedilol talk, "After a TIPS"; tipping talk, the antibiotic card; pregnancy talk; the printed notes of any of those.
**Printed notes:** page plans and real Letter records re-made; searched layouts added or renewed for seven talks (pregnancy, recompensation, day, kidney, lobule, next-bleed, tips-candidacy).
The `share.*` figures moved to `src/clinical/figures-share.ts` (file length).
**Still open:** eight talks are over their blank-paper ceiling: albumin, encephalopathy, lobule, next-bleed, tips-candidacy (new words, holes or largest hole 2% to 24% over); ascites, day, first-tap
(the same or worse with the old words). His card "Send now, pause the blank check": that one test is set aside in `tests/quarantine.json` to 4 Jan; no ceiling rose.
`notes-journal-letter` ran before the trimming (only lobule's last page failed); the touched talks were rechecked after.
**Trimmed so the printed notes say each thing once** (same facts, stated elsewhere on the same or an earlier page): pregnancy 4, IAP on kidney, the minor criterion on the venule slide (it stays in that
slide's answer and in the score), "which adds the BMI" in the ten-years definition, the LSM route in recompensation's curve notes (it stays in the question's answer); first-tap now says "low protein".
The lobule talk's last Letter page holds 31% (floor recorded in `tests/notes-journal-rules.ts`). `notes-textbook` still fails on the preview's own two-inflows "model" sentence.
**After the preview's recorded-layouts work (same day):** its layouts re-checked with `notes-recipes --own` at the new words and the 23 reworded talks reprinted. 12 talks are over now: ascites, carvedilol,
day, encephalopathy, first-tap, lobule, next-bleed, sites, ten-years, tipping, tips-candidacy, treatment. The preview's own words were not reprinted on this base, so the share caused by the wording is not known.
