# cirrhotic figure keeps its organ picture

Logged: 23 Dec 2026 8:53 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** his iPhone was "slow as fuck" after making the patient cirrhotic. A cirrhotic liver weeps (drops drawn on its surface, 1,160 triangles), and because they move for
ever every ambient frame redrew every organ (about a million triangles): the organs' kept picture (organ-still.ts) was never used. A pool of ascites did the same.
**Fix:** the drops and the pool's front are drawn over the kept organ picture, which is kept without them (`organsOverOf`, `DiseaseLayer.overOnly`). If anything else is drawn after
them the pass is drawn whole. The captions' wake asks a DOM frame (it redrew the figure once a second for nothing). Locally, settled cirrhosis at rest: organs drawn in 33 of 127 figure frames in 8 s, before 134 of 134.
Pictures taken both ways, with and without fluid, match (differences only at vessel edges, the same as between two identical shots).
**Not fixed:** the first 25 s after the change, while the liver and vessels reshape, still redraw everything.
**To test:** `node --test tests/post-aa.test.ts tests/rest-frames.test.ts`. On the phone: ?perf after a cirrhotic patient has rested a minute; "organs' picture: ... kept" should climb.
