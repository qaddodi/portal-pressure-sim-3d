# Shorter card move on a slide change

Logged: 22 Dec 2026 11:22 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** he asked for quieter slide changes and picked "B: same move, much shorter" from clips (22 Dec).
**Fix:** on a slide change the old cards leave in 220 ms and the new arrive in 360 ms, each travelling 16 px (was 340, 520, 56). Only the card rail changed (`CARD_SLIDE_*` in `src/shared/motion.ts`); the camera, card zoom and other card moves keep 340/520. Every talk.
**To test:** open any talk and press Next, then Back, or swipe. `node --test tests/deck-card-rail.test.ts`.
