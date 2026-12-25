# printed notes relaid

Logged: 25 Dec 2026 4:08 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** 31 talks' printed Letter notes leave more blank paper than their limits (`tests/notes-real-blank.test.ts`, set aside in `tests/quarantine.json`).
**Fix:** layout records only; no wording, look or page-maker behaviour changed, and no limit raised. Six talks are now under: hyperdynamic, cause-treated, next-bleed, sites, two-inflows (re-laid) and tipping (already under, now recorded); their limits are lowered.
Encephalopathy, landmark trials, TIPS candidacy, TIPS complete and bleeding 72 h are closer but still over. 25 talks stay over, so the check stays set aside.
Root cause of the old search giving up: `notes-holes.ts` rounded a 1 px rule to no cell, so the recorder saw blanks the real-page proof does not.
`node scripts/notes-recipes.mjs <talk> --walk 6 --wide` is the new whole-talk search (`scripts/notes-proof/walk.ts`); it picks only among the page maker's own arrangements. Three search passes left the rest over.
**To test:** `node --test tests/notes-real-blank.test.ts` (test 2 names the 25 talks); Print notes on Hyperdynamic (page 1 appears, 8 pages).
