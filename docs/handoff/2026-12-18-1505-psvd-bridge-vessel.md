# psvd-bridge-vessel

Logged: 18 Dec 2026 3:10 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the vein-to-vein bridge of the re-wedge slides was a separate overlay: wrong colour, no real junction, a thin stripe that ended in open space.
**Fix:** it is now a tributary of the middle hepatic vein in the vein system (vessels/bridge-vein.ts, a conditional group like the caudate veins): same tube, vein colour, outline and weld; it leaves the trunk where the catheter wedges and enters the middle vein where that is solid. Contrast tints it through the wedge field. All five re-wedge slides are in the NCPH talk now (engine pin f2c571a: the leak hides the HVPG).
**To test:** `node --test tests/anatomy-placed-devices.test.ts`; pictures in /mnt/project-files/psvd-nrh-18dec/build/ (-v3).
