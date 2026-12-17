# notes blank headings short columns

Logged: 17 Dec 2026 9:30 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** where-resistance p3 and hyperdynamic p2 had a short column beside a chart that waited, the paper there blank, while the next plate's title could not start under it.
**Fix:** new knob `headUp` (notes-pages.ts): the plate's title and key line stand in the foot of that short column, the figure follows as a plate with no title. Real pages: blank area 37,850 to 4,850 (where-resistance), 30,475 to 3,600 (hyperdynamic). Model: 76 to 65 pages over; ceilings lowered for 25 talks, landmark-trials leaves the red list. prehepatic and meso-rex still over.
**To test:** `node --test tests/notes-side-head.test.ts`; `npm run notes-pages -- --talks where-resistance,hyperdynamic --pages 3,2`.
