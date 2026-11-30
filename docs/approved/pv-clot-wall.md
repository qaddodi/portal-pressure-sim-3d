# Portal vein clot wall (Mohammad, 30 Nov 2026: "make the clot grow from the opposite wall of PV")

Before: the PV_TRUNK clot lay on the wall beside the hepatic artery (the right wall on screen in his picture, at `5fd5a79a`).
Now: it lies on the opposite wall, the side of the "Portal vein" pressure label (`CLOT_WALL_FLIPPED`, clot-field.ts; the wall is the tube's screen-lateral, so it is the same wall from every camera and lens).

## Traits
- Only the wall changed. Shape, lumps, size, colour, ink and the growth animation are exactly what they were (same seed, same code path).
- The Budd-Chiari veins (RHV, MHV, LHV) keep their walls; 2D's copied `clotSide` is untouched.

Held by `tests/pv-clot-wall.test.ts`.
