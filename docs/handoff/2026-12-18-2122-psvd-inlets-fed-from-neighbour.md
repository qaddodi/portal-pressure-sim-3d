# psvd inlets fed from neighbour

Logged: 18 Dec 2026 9:22 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the PSVD Lobule: where a venule is plugged, its two edge tubes collapsed to nothing, so the sinusoids they fed ended in dead stubs, the magenta edge stopped mid-edge, and bare ground showed as a dark wedge.
**Fix:** a tube is now also fed from the next tract's venule at its far end (`inletWidthAt`, tract-venule.ts, twin of cel3d.ts PART_VS_PLACE): it tapers to 0.45 of full width at the plug, never to nothing, and the two tubes of an edge meet whole. Chevrons run only with the tube's own venule's blood. Drawing only.
**To test:** PSVD patient, Lobule, any stain: every edge runs unbroken to the plug. `node --test tests/lobule-tract-venule.test.ts`. Renders: /mnt/project-files/psvd-lobule-fix-19dec/. Not reproduced: the "Hepatic lymph not established" label running off his frame.
