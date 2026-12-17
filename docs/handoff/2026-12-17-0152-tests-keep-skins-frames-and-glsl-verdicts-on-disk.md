# tests keep skins frames and glsl verdicts on disk

Logged: 17 Dec 2026 1:52 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the next slowest test files rebuilt the same exact things every run: skin-parts, skin-live-holes, skin-agreement, skin-wall-weld-keep and about 12 more rebuilt every view's skin set (up to 5 min CPU each), three files re-ran each preset's engine frame, and glsl-compile parsed every program's GLSL twice with a slow parser (244 s).
**Fix:** `tests/skins-exact.ts` keeps the exact `set.bake()` of the live skins on disk (keyed on the skin scripts' import graph) and `gateSkins` plus the files that only read live draws lay it in; `tests/preset-frame.ts` keeps a preset's engine frame; glsl-compile keeps its declared-names verdict keyed on every program's text, the check's code and the parser version. Files that walk every `make` call (about 28 skin files, skin-side-bridge among them) stay on live builds on purpose. Alone, CPU s before to after: skin-parts 317 to 20, skin-live-holes 191 to 19, skin-agreement 133 to 14, skin-wall-weld-keep 211 to 12, glsl-compile 244 to 25 (warm). Cold cache costs what it did.
**To test:** `node --test tests/skin-parts.test.ts tests/glsl-compile.test.ts` (twice: the second is warm); `PPS_NO_MEMO=1` runs them live.
