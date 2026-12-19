# field-stain-switch-regression

Logged: 19 Dec 2026 3:08 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** his capture of "Where does the collagen lie on trichrome?" (labelled Trichrome) showed the Reticulin picture, all pink with no blue.
**Fix:** my own heat fix (229357a) returned early for a lobule dissolved under the wide field frame, before the stain step ran. That step is what tells the field its stain and lets its tile cross, so a Next from Reticulin to Trichrome never moved the tile off Reticulin. The dissolved lobule now still runs the stain and plate step (cheap and unseen); drawing and flow stay off. Guard: one more assertion in `tests/lobule-field-dive.test.ts` (fails without the fix).
**Checked (headless, SwiftShader, iPhone size):** slide 16 then Next to 17 shows blue-violet Trichrome. Not seen on a device.
**To test:** NCPH nodules slides: Next from Reticulin to Trichrome and back; the stain must follow. `node --test tests/lobule-field-dive.test.ts`.
