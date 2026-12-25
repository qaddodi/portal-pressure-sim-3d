# last-circuit-outline-gaps

Logged: 21 Dec 2026 6:22 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** in the Circuit, the outline broke beside the right hepatic vein's station, and the foot of the cava had an edge with no line (collaterals open).
**Why:** (1) on the map each vessel still read the distance to its fork in the body, a branch the map does not draw. (2) At a corner of two vessels each held its line back for the other's round end, so neither drew it.
**Fix:** `vessels/shaders.ts`: the body's fork is not read on the map (every vessel). Past a corner's node the host holds back no more than its own circle, and the round end is lined by its distance from the node.
**Speed (his iPhone report on 07389891, about 95 ms a frame on the chip):** the vessel repairs made the junctions' pixels dear: every pixel worked out and projected 10 axis points an arm.
Those are now made once a draw on the CPU (`skin/axis-place.ts` projectAxes, `SkinObject` place) and handed over as uniforms. The collaterals' strands were also cut twice as fine as meant (`STRAND_RING_K` counted from the doubled `slicesFor`).
Software renderer at 2400 x 1640, zoom 4, junction draws only: body 0.41 s before the repairs, 0.98 s after, 0.48 s now; Circuit 0.56 s before, 0.62 s now. Triangles a frame: body 1.34 M, 1.49 M, 1.41 M; Circuit 0.45 M, 0.69 M, 0.57 M.
No phone reading yet: whether it moves his 95 ms is not known.
**To test:** Circuit, decompensated cirrhosis, zoom in on the right hepatic vein's station and the foot of the cava; healthy looks as before. On the iPhone, a new `?perf` report turning the figure.
