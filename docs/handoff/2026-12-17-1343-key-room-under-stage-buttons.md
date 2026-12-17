# key-room-under-stage-buttons

Logged: 17 Dec 2026 1:43 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** on an iPhone the three-line stain key (Trichrome, Collagen, Hepatocytes) stood 2 px under the Stage buttons on Lobule 7. The card's foot keeps 12 px there, not the 16 that `KEY_RISE_FREE` assumed, so the card rose 4 px too little for any key taller than the pill.
**Fix:** `KEY_RISE_FREE` 10 to 6 (key-dock.ts), so the key keeps its 6 px clear; measured 5 px on the new shot. The Show-menu trichrome toggle needed no change: no lens key stands outside a talk (the key is the slide pill's neighbour, set only by a talk), and inside a talk the slide owns the stain.
**To test:** iPhone, Lobule slide 7: the key clears the Stage buttons. `node --test tests/pill-key-fit.test.ts`.
