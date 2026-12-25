# dart size keeps three out of the route worker

Logged: 25 Dec 2026 2:01 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the server check on dc2d1fa2 was red in `worker-math.test.ts`: `chevron-glsl.ts` imported `Vector4` from three, and the route worker reaches that file, so it bundled three.
**Fix:** the dart size uniform is a plain `{x,y,z,w}`, which three uploads as a vec4. No three import in that file.
**To test:** `node --test tests/worker-math.test.ts tests/chevron-octaves.test.ts`.
**Not from this change:** `notes-journal-letter.test.ts` was red on the same commit, and already red on 1dfd8017 and bf306085 before it.
