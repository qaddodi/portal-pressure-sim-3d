# stiffness ignores catheter

Logged: 18 Dec 2026 2:12 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** liver stiffness followed the vein the catheter was in. With the right lobe's sinusoids at 6 times normal and the left normal, it read 9.1 kPa with the catheter in the right hepatic vein (or none) and 6.9 in the left, at the same portal pressure.
**Fix:** engine PR 110 (hales-engine ab2e546): `Engine.hvpgLiver()` gives the liver's own hepatic vein pair (first reachable vein, no catheter asked); the stiffness, its congestion term and the beta-blocker/shunt twin read it. The catheter's own HVPG, WHVP and FHVP still follow its vein. Spleen stiffness, portal pressures, ascites, lymph and flows never followed the vein (unwedged); a wedged balloon moves them by thousandths. No golden or case number moved; the pin move only restamps the records and tutorial data.
**To test:** engine side `node test/lsm-catheter-free.mjs`. On a device: Tests, set the right lobe's sinusoids high and the left normal, move the catheter between the right and left hepatic veins: the HVPG changes, the stiffness does not.
