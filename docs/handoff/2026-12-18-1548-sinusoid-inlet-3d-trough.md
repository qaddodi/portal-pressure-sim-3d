# sinusoid-inlet-3d-trough

Logged: 18 Dec 2026 3:48 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** "this still looks like shit. Wtf no 3D?" The inlet was flat sheets beside the sinusoid's real 3D trough and shell.
**Fix:** the venule lumen is now the same lit elliptical trough (pressure colour per vertex, lining on its curve), so the cel light makes the far-wall shade itself; it lies above the sinusoid's own parts so they do not show through; the cut face of the wall is a rounded shaded section; cells and beads ride at the floor's depth. Root cause: flat parts have no normals to light.
**To test:** Sinusoid view with `psvdU` above 0 (the PSVD patient once the engine setting is pinned); render in /mnt/project-files/psvd-nrh-18dec/build/sinusoid-psvd-inlet.png.
