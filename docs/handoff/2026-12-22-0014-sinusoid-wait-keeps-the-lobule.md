# Lobule to Sinusoid: the lobule stays up while the sinusoid is prepared

**Problem**
Black screen on Sinusoid from the Lobule (22 Dec). A held dive counted as landed: the lobule stood aside for a sinusoid the camera
was not at (`stepSinusDive`), and `diveParts` hid the whole dive frame while the sinusoid was unbuilt.

**Fix**
Both treat a held dive as not yet flown, so the lobule stays drawn under "Preparing the sinusoid…". Pinned in `tests/dive-never-black.test.ts`.

**To test**
Reload, open Lobule, tap Sinusoid. Pushed, not yet seen.
