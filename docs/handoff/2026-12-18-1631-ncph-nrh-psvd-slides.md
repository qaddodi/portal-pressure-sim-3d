# ncph-nrh-psvd-slides

Logged: 18 Dec 2026 4:31 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the NCPH talk had no slide on what PSVD and nodular regenerative hyperplasia look like, and its PSVD slide said the portal venules "narrow and disappear" in every tract.
**Fix:** four new slides on the engine's real patients (pin f2c571a): "Which portal venules are still open?" (psvd, the framed tract then the whole lobule), "Are those nodules separated by scar?" and "Where does the collagen lie on trichrome?" (psvd-nrh beside cirrhosis, the wide field), and "Do nodules on the biopsy mean portal hypertension?" (nrh, no portal hypertension; Wanless 4.7%). The PSVD slide now says narrow, and in some tracts disappear; its answer and the score notes follow Baveno VIII 8.40 to 8.44. New fact nrh.ph-autopsy; the drawn mix of tracts is a drawing choice, said in the notes.
**To test:** open the NCPH talk, slides 10 to 15 (Mac); press Cirrhosis on the two nodule slides. `node --test tests/deck-voice.test.ts tests/notes-live-numbers.test.ts tests/compare-words-name-own.test.ts tests/tiles-2d.test.ts`.
