# Azygos joint check judges the ramp the app ships

Logged: 22 Dec 2026 12:28 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the skin gate's copy of the outline rule (`tests/skin-gate-lib.ts`) kept the 1 to 2 ramp everywhere; since 25 Nov the shader uses 3 to 6 away from seams. So the azygos check reported 8% for a rule the app does not draw.
**Fix:** the copy now eases between the two ramps by seam weight, as the shader does. Tests only. The check reads 5.2% (iPhone) and 4.8% (laptop), still over the 4% limit, so it stays in `tests/quarantine.json`.
**Seen in renders, not fixed:** switching the depth rule off changes no colour at the joint. A separate small notch shows where the varices' drain (C1b) joins the azygos, in cirrhosis, zoomed in; the depth rule does not draw it.
**To test:** `node --test --test-force-exit tests/skin-gate.test.ts`
