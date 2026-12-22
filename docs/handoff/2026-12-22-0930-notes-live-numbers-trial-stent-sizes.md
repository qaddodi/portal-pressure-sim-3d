# Typed stent sizes in the notes are listed as trial arms

Logged: 22 Dec 2026. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** `tests/notes-live-numbers.test.ts` was red on the preview tip: it flagged 8 mm and 10 mm stent sizes typed in the encephalopathy, tips-candidacy and tips-complete notes. Commit d052ead4 (20 Dec) added the trial sentences (Wang, Riggio: "8 mm than with 10 mm covered stents"), and the file's reasons list had no entries for them.
**Fix:** the four sizes are the trials' arms, not model readings, so they are listed in `tests/notes-numbers-allowed.json` with the reason `trial`. No wording moved. The gate selects tests by imports, so a deck-wording change did not pull this test in.
**To test:** `node --test tests/notes-live-numbers.test.ts`.
