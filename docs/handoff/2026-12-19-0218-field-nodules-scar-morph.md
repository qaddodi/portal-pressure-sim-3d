# field-nodules-scar-morph

Logged: 19 Dec 2026 2:18 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the wide NRH and cirrhosis field "doesn't make sense", and NRH to Cirrhosis was abrupt. The old NRH picture was radial hairs round each tract (a sea urchin), cirrhosis was 2D's hexagon tile, and a state change swapped tiles.
**Fix:** one painter (`field-nrh.ts`, `paintNrhField`) draws the same nodules at every state, with the band between them dark and compressed (NRH) or collagen (septa, `septa` 0..1). The switch is a morph in the plate shader (`field.ts`, `uMorph`, `shutDist`): scar grows out from the shut tracts along the band, or recedes. Root cause of the pop: the patient eases through 3 quantized states in a press and each landing tile restarted the morph from a half-grown one; a landing now only moves the end of a running morph (`laySharp` retarget). The plate-line count no longer depends on `nrh`, so no ghost lines show mid-morph.
**Measured (headless, SwiftShader, 402x874, ncph psvd-nodules):** frame strip in `/mnt/project-files/nrh-field-19dec/real-morph-strip-nrh-to-cirrhosis-gross.png` (nodules fixed, band pink to grey-blue over about 1.1 s, no pop). Not measured on a device.
**To test:** NCPH Presinusoidal slide "Are those nodules separated by scar?", press Cirrhosis and back; also Trichrome and Reticulin. `node --test tests/lobule-field-dive.test.ts tests/field-worker.test.ts`.
