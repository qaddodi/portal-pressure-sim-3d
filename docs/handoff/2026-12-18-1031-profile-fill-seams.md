# profile-fill-seams

Logged: 18 Dec 2026 10:31 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** "white lines in the chart.. not good; the fill should be better." The printed pressure-from-gut-to-heart chart (Fig. 16) showed thin light vertical lines through the fill under the pressure line.
**Fix:** On paper (`src/ui/charts/svg.ts`) the fill was one semi-transparent shape per span, each clipped to its own rounded box, so the antialiased edges of two neighbours let the page's colour through as a seam. Now a run of bands edge to edge is one group laid at the fill's alpha, each span opaque and reaching 0.6 px into the next, the group clipped once. This is the shared paper band path, so every chart that fills a line the same way is fixed. The app's own screen drawing (triangles) is untouched.
**To test:** `node --test tests/charts-svg.test.ts` (new case: one group, opaque overlapping spans). Print notes for any talk with the pressure profile chart (e.g. the HVPG/Circulation notes) and look at the fill under the line.
