# carvedilol p4 monitor grows

Logged: 17 Dec 2026 10:08 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** Carvedilol notes p4 had a 63 mm blank under Fig. 6 (the catheter tracing) in the left column, beside a large round Fig. 7.
**Fix:** root cause: the pressure monitor (`Monitor.tsx`) drew itself at its card height on paper and ignored the height the page asks (`paperH`), so the tracing carried no taller drawing (`data-tall`) and could never grow into a blank; it now takes `paperAsk(h, c)` like every other chart family. Because a taller drawing moves a blank down a talk (Tips-complete went 14 to 15 pages), `paginateHeld` also lays a talk with monitors at their own size and keeps the better whole talk (fewer sheets, then lower score).
**Result (real pages, Letter, blank runs of 15 mm or more):** Carvedilol 317 to 272 mm (p4 left foot 63 to 18), Landmark trials 186 to 163, Ncph, Hvpg, Ten years and Tips-complete unchanged to the mm.
**To test:** `npm run notes-pages -- --talks carvedilol --pages 4 --device letter`; `node --test --test-name-pattern="pressure monitor" tests/notes-tall-charts.test.ts`.
