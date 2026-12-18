# wedge-tenths-keep-sinusoids

Logged: 18 Dec 2026 11:07 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** in b1f9d1c36 the neighbour rule returned only the WHVP names, so on the pair slide itself the Sinusoids name went back to whole ("Sinusoids 18" beside "WHVP 18.1"), seen in the render.
**Fix:** `tenthsNames(names, wedgeAlso)` (figures/svg.ts) now returns the pair always and adds every WHVP name on a neighbouring slide; test pins both.
**To test:** HVPG notes page 3 and Lobule page 8: Sinusoids and WHVP read to a tenth in Fig 4 and Fig 17, WHVP in Fig 5 and Fig 16. `node --test tests/paper-stations.test.ts`.
