# Sites Fig. 14b names off the IVC

Logged: 17 Dec 2026 12:41 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** Sites p7 Fig. 14b: "Middle hepatic vein +13 mmHg" stood across the red IVC and the liver edge, and "IVC +13 mmHg" touched the vessel it names.
**Fix:** two gaps in names-dom.ts settleMeets. (1) A one-line name still over 20 ink cells with no calm one-line place was left there; it is now set in two lines on the same side of its point, no farther, where no ink lies under it (so Varices Fig. 7's name cannot cross to the vessels). (2) Nothing kept words off a vessel they did not cover; a name within 2 ink cells of one is now moved up to a line straight away from its point. Names in other figures move at most a line; three restack (Sites 14b, two TIPS plots).
**To test:** `node --test tests/notes-names-own-structure.test.ts` (new case, fixture sites-fig14b.svg); `npm run notes-pages -- --talks sites --pages 7 --device letter --out <dir>`.
