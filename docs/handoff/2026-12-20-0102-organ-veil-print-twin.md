# Organ veil printed off after a split slide

Logged: 20 Dec 2026 1:02 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** printed notes showed the organ veil on in some runs and off in others (Ascites pages 11 and 13 solid veins). When the walk waited on Ascites 8 long enough to build its split twin, leaving it disposed the twin, whose teardown reset the shared veil uniforms to blanks and swept the page's organ-map depth texture (three flags only colour textures as a target's). The page's map rebinds only on a size change, so every later figure read blanks. On screen the same after any split slide.
**Fix:** the organ map binds its own targets on every draw and only the owner resets them (organ-map.ts); a target's depth texture is never swept or sent as a picture (materials/target-texture.ts, used by parts/sweep.ts and warm.ts). Before and after: /mnt/project-files/organ-veil-print-20dec/before-after.png.
**To test:** print Ascites notes: pages 11 and 13 show veins softened behind the liver and gut. `node --test tests/organ-veil.test.ts tests/split-twin.test.ts tests/scene-dispose-sweep.test.ts`.
