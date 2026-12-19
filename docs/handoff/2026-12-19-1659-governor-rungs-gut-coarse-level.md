# Detail governor: real notches (coarse organs, quarter organ map, 2x MSAA, then pixel ratio), and a coarse gut

Logged: 19 Dec 2026 4:59 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the detail governor could only lower the pixel ratio; a 3x iPhone has two rungs, so it had one real notch, and none for vertex or pass cost (review 19 Dec, B-1). The gut, 95k triangles drawn three times plus twice into the organ map, had no coarse level (B-2).
**Fix:** `src/scene/detail-cuts.ts` names what each notch cuts, least seen first: every two-level organ at its coarse level, the organ map at a quarter, MSAA 2x, then the ratio rungs; Stage takes a notch at rest only, and only full-rate frames prove calm now: his ?perf on 2840ddb showed moves at 15.6 fps with the ratio still 1.5x, because the on-time idle frames between gestures gave every notch back. The gut has a 16-sided level (95k to 45k triangles, `GUT_LEVELS`), baked into organs-lod.bin, its three tubes changing level together. At rest the gut stays fine until he approves the mock; the governor's coarse notch uses it. At the phone fit the notch cuts the organs pass 794k to 642k triangles and the map 378k to 277k. `?perf` names the cuts in force.
**To test:** `?perf` on the iPhone: the figure line ends "detail governor: full detail" until a slow stretch. `node --test tests/detail-governor.test.ts tests/scene-triangles.test.ts tests/organ-lod.test.ts`.
