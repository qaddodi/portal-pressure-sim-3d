# settings tabs large text undo note

Logged: 25 Dec 2026 4:31 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** his card pick "Build all four" (25 Dec): review findings F7 (nothing names the change you made), F8/F18 (long Settings, four row styles), F9 (no text size), F17 ("Preparing the lobule…").
**Fix:**
- Settings is three tabs (Look, Figure, Tools) with one row style; Copy feedback report and the Preview pill are on Tools.
- Text size Normal or Large: teaching-card words 1.2 times bigger, with their own slide cuts (`LARGE_CUTS`). A slide no cut can fit keeps the Normal size. iPhone Ascites goes from 34 to 40 stops at Large.
- A drug or model change shows a note with Undo, standing above the Treat sheet on a phone. History now starts when the first patient loads, so the first change can be undone.
- The Lobule and Sinusoid wait says "Drawing…", and after 8 s adds "This can take a minute".
- Guides and tutorial updated. The slide cut table on the preview was already stale after recent wording changes and is regenerated here.
**To test:** Settings on iPhone; Look > Text size > Large, then open Ascites; Treat > Carvedilol and tap Undo on the note; open the Lobule on a slow link. `node --test tests/screen-cuts.test.ts tests/wait-cue.test.ts tests/treat-changes.test.ts`
