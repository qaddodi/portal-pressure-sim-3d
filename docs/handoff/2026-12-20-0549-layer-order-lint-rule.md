# One layer order for every folder, enforced by the lint

Logged: 20 Dec 2026 5:49 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** audit M1: about 190 imports ran upward (a lower layer reaching into a higher one), and only the scene-to-screen direction had a rule; nothing said which folder sits above which.
**Fix:** docs/layers.md now gives every folder a tier (engine, clock and shared, state and looks, clinical, boot and pwa, scene, decks, ui, debug and entry); the new lint rule `layer-order` fails any new upward import (old ones stand until touched, 70 today; what is left and where it belongs is in docs/layers.md). Three moved down so they read cleanly: the graphics-loss flag to clock/, the renderer handle to shared/, the build label to pwa/. No behaviour change.
**To test:** nothing to see: the app boots and looks the same. `node --test tests/lint-rules.test.ts tests/context-loss.test.ts tests/build-pill.test.ts`.
