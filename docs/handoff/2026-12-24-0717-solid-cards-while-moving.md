# solid cards while moving

Logged: 24 Dec 2026 7:17 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** his iPhone reports (24 Dec) show the figure near 13 frames a second while it moves in a talk. Two frosted talk cards cover about two thirds of the screen, and the phone re-blurs them for every frame drawn under them. The blur's cost on an iPhone has not been timed.
**Fix:** on phones a talk card turns solid while the camera or a gesture moves the figure and frosts again when it rests (`data-figure-moving`, Stage.tsx and glass.css). Offered to him on a card; merge only if he picks it.
**To test:** `node --test tests/glass.test.ts`. On a phone: turn the figure on a talk slide; the cards go solid, then frost again.
