# bars-thicker-on-paper

Logged: 17 Dec 2026 10:28 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** after the narrow chart layouts went (aba4f0f22), the where-it-goes bar (Circuit Fig 10, Meso-Rex Fig 14, Ten years Fig 22) was a fixed shape: it could not grow into the blank beside it, so pages with it kept more blank than before.
**Fix:** on paper a page that asks the flows bar taller gets a thicker bar, its words kept at one size and centred on it, up to twice its own thickness (`flows/layout.ts` `routeGeo`/`inflowGeo` `extra`, `BAR_EXTRA_MAX`; `flows/frame.ts` `paperAsk`). Real render, blank-cell count: Circuit 1763 before the review's tip, 1979 after my first push, 1547 now; Meso-Rex 679, 871, 569. Ten years is 2774 at the tip before my first push (2361 at the review's tip); the rest of its blank is not chart size: page 4 (heading and lead, 80 mm empty beside a figure that cannot start there) and the last two pages, for the page-layout threads.
**To test:** `node --test tests/notes-tall-charts.test.ts tests/charts-flows.test.ts`; `npm run notes-pages -- --talks circuit --pages 5` (Fig 10 bar thicker, page full). Pushed, not yet seen.
