# nrh-field-nodules-visible

Logged: 18 Dec 2026 2:19 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the NRH field I pushed (aa4c510c6) showed uniform hexagons with radial plates; the lesion was not visible. Cause: the painter's lobule hexagon borders and uniform rays hid the nodule tone, and the nodule share was too weak.
**Fix:** `field-nrh.ts` only. Nodule reach 0.62 R with a pale broad-plate base, dark compressed band and rim between; rays sparse and faint inside nodules, dense and dark between; hexagon borders removed for broken reticulin arcs at each nodule margin; larger collagen at tracts (blue under Trichrome). No septum drawn.
**To test:** `node --test tests/lobule-field-dive.test.ts`. Pictures: `/mnt/project-files/psvd-nrh-18dec/build/field-nrh-*.png` (harness forced nrh on the Healthy preset; no slide uses `lobule:field` yet).
