# psvd-bridge-vessel

Logged: 18 Dec 2026 3:10 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the vein-to-vein bridge of the re-wedge slides read as a thin pasted stripe with an orange core that ended in open space (the middle hepatic vein is faded where it was joined).
**Fix:** drawn as a vein: vein blue, full outline, wider, leaving the trunk toward the cava and entering the middle hepatic vein along its flow where that vein is solid, fading into it; contrast is one tan tone like the trunk's. Only seen on the leak and re-wedge slides, which join the talk with the engine pin.
**To test:** `node --test tests/anatomy-placed-devices.test.ts`; the pictures are in /mnt/project-files/psvd-nrh-18dec/build/ (-v2).
