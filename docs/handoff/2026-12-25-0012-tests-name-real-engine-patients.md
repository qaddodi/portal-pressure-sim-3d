# tests name real engine patients

Logged: 25 Dec 2026 12:12 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** five tests named patients the engine does not have (`cirrhosis`, `normal`, `ncph`). The engine used to open the healthy patient for an unknown name, so four of them had been checking the healthy patient; the new pin refuses the name and `tests/bands-on.test.ts` went red on the preview merge.
**Fix:** each names a real patient: `cirr-decomp` (bands-on, deck-playback), `cirr-comp` (hvpg-engine-validity), `healthy` and `psvd` (azygos-origin, skin-parts). The app itself names only known patients: menu, talks, histories, cases and boot were checked against the engine's list, and a link with an unknown name still opens the healthy patient with a note.
**To test:** `node --test tests/bands-on.test.ts tests/hvpg-engine-validity.test.ts tests/azygos-origin.test.ts tests/skin-parts.test.ts`. Not run to an end here: `tests/frame-cost-walk.test.ts`, `tests/share-link-e2e.test.ts` (over 280 s on this machine).
**Set aside, not this push's:** `tests/slider-days-engine.test.ts` is red on the preview itself since engine pin fe743f54 (24 Dec): the Budd-Chiari 1 slider's 30 days now leave 0.4 L of ascites at "None" (60 days leave 0.02 L). In `tests/quarantine.json` to 7 Jan; the cure moves a number on that slide, so it waits for the owner.
