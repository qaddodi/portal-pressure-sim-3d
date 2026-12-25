# register kept organs program

Logged: 22 Dec 2026 2:59 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the server gate was red from f223a6c7: the new `organs kept` shader material was in neither shader check.
**Fix:** it is built with the organ keeper and compiled under the splash with the other pass quads (materials/warm.ts passMaterials), and both checks list it.
**To test:** `node --test tests/shader-bindings.test.ts tests/program-warm.test.ts`.
