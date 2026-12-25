# us label and newer guidance in the notes

Logged: 23 Dec 2026 8:59 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the speaker notes gave no US label dose for terlipressin and left out newer guidance on seven points (his card, 23 Dec: "Add all seven").
**Fix:** sentences added to the notes of ten talks (kidney, albumin, ascites, treatment, variceal-bleed, bleed-72h, tips-candidacy, ten-years, encephalopathy, tips-complete).
The nine new numbers are facts with their sources in `src/clinical/figures-newer.ts`. No number already in the app and nothing on a slide changes.
Both AASLD 2021 ascites errata were read: no albumin dose moves.
**Left:** the golden page plans of the ten talks are recorded again (and the searched layout of tips-candidacy); the other searched layouts and real-page records are not, because every talk's printed notes are being rewritten.
A talk with its own file in `src/decks/say/learner/` prints that file's notes, so the rewrite must carry these sentences.
**To test:** Presenter view, "Terlipressin with albumin raises the MAP in HRS-AKI" (Kidney talk): the note gives the US label regimen. `node --test tests/clinical-facts.test.ts tests/guideline-names.test.ts`.
