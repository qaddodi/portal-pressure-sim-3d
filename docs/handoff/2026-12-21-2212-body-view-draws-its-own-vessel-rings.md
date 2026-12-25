# body view draws its own vessel rings

Logged: 21 Dec 2026 10:12 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** `tests/scene-triangles.test.ts` was red since 6c6a4971: at the phone's fit the vessel pass sent 606,480 triangles (ceiling 475,000), the organ pass 649,820 (645,000).
**Why:** a tube is built with the rings the Circuit's corners ask, and the body drew them all, though most collaterals are far shorter in the body than on the map. The smooth joins doubled the trunks' share.
**Fix:** `vessels/body-rings.ts`: the body draws its own share of each tube's rings (twice its own rule's count); the Circuit, and the change to it, draws them all. One index holds both, so the switch uploads nothing.
Vessels 390,936 (474,264 before the smooth joins), organs 613,700. The ceilings come down to match. Pictures at 1x to 6x differ in under 0.1 % of pixels, at tube edges.
**To test:** iPhone, `?perf`, turn the figure in Anatomy; then open the Circuit: the vessels change with no jump. `node --test tests/scene-triangles.test.ts`.
