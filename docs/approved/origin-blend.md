# Blood origin blend: the streams melt (option I, ruled 4 Dec 2026)

Status: **approved by Mohammad, 4 Dec 2026, 12:19 PM ET: "G+H is good let's do it"** (the mock called it option I: G narrow soft edges and a floor, H neighbours blended round the hue circle).

**Changed 14 Dec 2026 (design lead's ruling; Mohammad made the design lead the decider on design):** part H is withdrawn. Blending round the hue circle made the border between orange and violet pass through yellow, green, cyan and blue: rainbow stripes on every mixed vessel (Mohammad's capture of the portal circulation, 14 Dec). Neighbours now mix in a straight line in OKLab, so a border between two streams shows only those two colours. The soft edge (0.09) and the floor (0.12) stay. Pinned by `tests/stream-melt-everywhere.test.ts` (the linked shader text takes no hue angle; every border lies on the OKLab line between its two colours, shader port and lobule alike).
Reference picture: `docs/approved/origin-blend-before-after.png` (real lobule mesh and the app's own vertex colours, flat colour, no cel tone or ink; 4x). Mocks: `/mnt/project-files/mocks/2026-12-04-origin-blend/`.

## The complaint
"any way to make the blending of those colors of origin within the vessels more seamless?" The origin colours showed as speckled, noisy patches at junctions and on the portal venule's disc.

## Root cause
`pickStream` (`src/scene/lobule/ink.ts`) picked ONE whole stream per vertex. Two neighbouring vertices of different streams made the GPU blend unrelated colours across the triangle between them: the rainbow wedge on the disc, the speckle at junctions. It is the one pick every lobule vessel, junction skin and the sinusoid's red cells (`inkAcross`) read.

## Traits (what is built)
- Streams melt across a vessel: each stream's coverage under a gaussian of `STREAM_SOFT_EDGE` 0.09 of the width; neighbours are blended in a straight line in OKLab, never round the hue circle (changed 14 Dec 2026, below).
- A stream that is there is never narrower than `STREAM_FLOOR` 0.12 of the width (the widest gives the width).
- A lone stream is its own colour exactly. A stream that is not in the vessel never colours it (the outer streams that are present reach past the walls).
- The five origin colours themselves are unchanged. No glow, outer edge crisp, no new tone step. First pass melts the same way.
- Test: `tests/origin-blend.test.ts`; `tests/lens-every-view.test.ts` checks a colour is there within a distance, no longer exactly.

## What he rejected
- Round 1: A soft lanes, B soft lanes with slivers folded in, C one smooth ramp ("none of those look seamless").
- D diffused lanes ("I don't see the green and red anymore"). E (D plus junction mixing) and F (one mixed colour per vessel) were never picked.
- K, L, M (narrow melt without the hue circle) and H, J were shown; he chose I.

## Everywhere (Mohammad, 4 Dec 2026: "why don't we do it everywhere including in the anatomy view and circuit")
The same rule, the same 0.09 and 0.12 (`src/scene/lenses/stream-melt.ts`), in the one GLSL function the anatomy view's and the Circuit's tubes and junction skins read: `streamMelt` in `vessels/glsl-shared.ts` (`lensOfAt`). The palette uniform (`laneColA/B`) now holds the five streams in OKLab (`lenses/field.ts`). Picture: `docs/approved/origin-blend-everywhere.png` (node twin of the shader on the real lane data of the healthy patient). Test: `tests/stream-melt-everywhere.test.ts` holds a line-for-line port of the GLSL against the lobule's `pickStream`.
Before: hard stripes with a 1 px edge. Not changed: the origin colours; the pressure and every other lens.
