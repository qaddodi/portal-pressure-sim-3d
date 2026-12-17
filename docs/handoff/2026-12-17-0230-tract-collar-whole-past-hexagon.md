# tract collar whole past hexagon

Logged: 17 Dec 2026 2:30 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** Sites 5 (Schistosomiasis) on his iPhone: "why hiding half the portal truss and fibrosis", then "at root" and "this issue is everywhere". The triad shot is centred on the tract, but the left two thirds of the tract's collagen collar was gone.
**Fix:** Root cause: the lobule plate fades ALL collagen past the hexagon edge (`plate.ts` `hexOut`, his 14 Dec "just fade into the lobule"), and a tract stands on a hexagon corner, so most of its collar lies past the edge. It hit every lobule view with a tract at a corner (triad slides in Sites, NCPH, HVPG, Where resistance, Treatment, Two inflows; the whole Lobule; Mac, iPad, iPhone). Each corner's disc (collar reach 0.23 radius, easing out by 1.2x) is now spared (`plate.ts` `tractKeep`, twin `collagenKeep` in `collagen-edge.ts`); septa, spurs and other bundles past the edge still fade. Sheet: `docs/approved/fibrosis.md`; guard: `tests/figure-ground.test.ts`.
**To test:** `node --test tests/figure-ground.test.ts`; on a device open Sites slide 5 (and NCPH, HVPG, Where resistance schisto slides): the cream collar rings the whole tract, nothing cut at the hexagon line. Seen in headless software GL only (iPhone 402x874 and Mac 1200x820, 9 slides).
