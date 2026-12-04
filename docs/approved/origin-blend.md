# Blood origin blend: the streams melt (option I, ruled 4 Dec 2026)

Status: **approved by Mohammad, 4 Dec 2026, 12:19 PM ET: "G+H is good let's do it"** (the mock called it option I: G narrow soft edges and a floor, H neighbours blended round the hue circle).
Reference picture: `docs/approved/origin-blend-before-after.png` (real lobule mesh and the app's own vertex colours, flat colour, no cel tone or ink; 4x). Mocks: `/mnt/project-files/mocks/2026-12-04-origin-blend/`.

## The complaint
"any way to make the blending of those colors of origin within the vessels more seamless?" The origin colours showed as speckled, noisy patches at junctions and on the portal venule's disc.

## Root cause
`pickStream` (`src/scene/lobule/ink.ts`) picked ONE whole stream per vertex. Two neighbouring vertices of different streams made the GPU blend unrelated colours across the triangle between them: the rainbow wedge on the disc, the speckle at junctions. It is the one pick every lobule vessel, junction skin and the sinusoid's red cells (`inkAcross`) read.

## Traits (what is built)
- Streams melt across a vessel: each stream's coverage under a gaussian of `STREAM_SOFT_EDGE` 0.09 of the width; neighbours are blended along the hue circle (OKLCh), so orange to violet keeps its colour and teal is not a grey in between.
- A stream that is there is never narrower than `STREAM_FLOOR` 0.12 of the width (the widest gives the width).
- A lone stream is its own colour exactly. A stream that is not in the vessel never colours it (the outer streams that are present reach past the walls).
- The five origin colours themselves are unchanged. No glow, outer edge crisp, no new tone step. First pass melts the same way.
- Test: `tests/origin-blend.test.ts`; `tests/lens-every-view.test.ts` checks a colour is there within a distance, no longer exactly.

## What he rejected
- Round 1: A soft lanes, B soft lanes with slivers folded in, C one smooth ramp ("none of those look seamless").
- D diffused lanes ("I don't see the green and red anymore"). E (D plus junction mixing) and F (one mixed colour per vessel) were never picked.
- K, L, M (narrow melt without the hue circle) and H, J were shown; he chose I.

## Not touched
The 3D body figure's vessels draw their lanes in a shader (`vessels/glsl-shared.ts lensOfAt`, hard stripes with a 1 px edge). They were not in the complaint or the mock and are unchanged.
