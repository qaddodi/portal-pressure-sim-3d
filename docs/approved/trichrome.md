# Trichrome lens on the Lobule (D1 "Young and old collagen, under the vessels", picked by Mohammad, 30 Nov 2026, 3:58 PM ET)

Reference: `trichrome-lens-mocks-v3/collagen-on-top/D-variations-dark.png` (row D1) and `trichrome-lens-mocks-v3/tiles/D-F*-dark.png` (project files), spec `trichrome-lens-mocks-v3/SPEC-D1.md`,
rendered by `trichrome-lens-mocks-v3/source/render.mts` (option D, over 0). The app draws it in `src/scene/lobule/trichrome.ts` (the colours, one source), `hepatocytes.ts` (cells: `uTriK`, `uDisse`,
`uInkDL`), `plate.ts` (`triStain`, the cover under the collagen, `uTri*`) and `micro3d/lobule3d.ts` (`stepStain`). `tests/trichrome.test.ts` pins it.

## His words
- 30 Nov 2026 (~9:12 PM ET, 29 Nov): asked for a few trichrome stain lenses in the Lobule. 1:45 PM: mock again "with the new design". 2:06 PM: "mock A and D again with variations including having the collagen fibers be on TOP of the vessels".
- 3:58 PM: picked D1.
- 1 Dec 3:55 PM: the switch is now one pick, Show > Stain: Gross / H&E / Trichrome / Reticulin, and a change between the two stains crosses straight over (docs/approved/reticulin.md).
- His 23 Nov rule stands: the collagen is UNDER every vessel (fibrosis.md "Vessels on top").

## Traits (build exactly these)
- Cytoplasm: zone 3 #B44E68 to zone 1 #D27C90 (dark look: OKLab L -0.07), per-cell tone 0.03, flat cel, the same ink outline rule (the cell's own colour, dark -0.20 / light -0.24), ink only between cells.
- Nuclei: #2C2850 (dark L -0.035), mixed 8% toward the cytoplasm, the same N5 shape, nucleolus, rim.
- Space of Disse: #EBD3DA (dark L -0.07).
- Collagen: stain blue #4F7DB8; the painter's fibre streaks kept as lightness ((luma / layer mean luma - 1) x 0.42); density: loose #A8C8EA, dense #28508F by the relief height (smoothstep 0.04 to 0.45).
  Relief, soft passes, growth, tract and vein fronts unchanged (fibrosis.md).
- Under collagen the cells' nuclei and membranes fade out with its coverage (smoothstep 0.03 to 0.3).
- Collagen stays UNDER every vessel. Vessels keep their shape and lens ink in Gross; under the stain they are pale white lumens (superseded 2 Dec 2026, docs/approved/white-vessels.md).

## Added 30 Nov, 9:33 PM ET
- "for trichrome i want the background blurred ones to also be trichromed": the neighbouring lobules behind the one in focus wear the stain too, the same D1 palette. Built: the field's tile is painted with the stain
  (plates `cyto1` pink, sinusoid strokes and septa bands `loose` pale blue, the tract collagen `collagen` blue; `field.ts paintFieldTile(.., tri)`), they keep their colour (the quiet copy's 45% drain is off with the stain on),
  and the two tiles crossfade over 0.6 s on a change of the stain. Blur, fade into the page and the clear discs at the corners are unchanged.

## 30 Nov, 9:44 PM ET: one rate for everything
- "the one we're looking at just SNAPS into trichrome; make everything fade at same rate into trichrome and out of trichrome when i choose it". Cause: the cells' own colour glide (160 ms) and a tissue-plate crossfade of 700 ms ran on their own clocks while the neighbours took 0.6 s.
  Now one value, `triEase` of a linear ramp over `TRI_EASE_MS` (240 ms since 2 Dec: the stain pill highlight's own --d-small on --ease-move) on the page clock (`lobule3d.ts stepStain`), is the only thing that moves: the plate shader (collagen, cover), the cells (`setStain`, palettes mixed in the shader),
  the neighbouring lobules (`field.setStain`: their quiet copy and the crossfade of their two tiles) and the tissue plate's crossfade (it takes TRI_EASE_MS when only the stain changed). `tests/trichrome.test.ts` runs the three readers frame by frame, in and out.

## Finding, 30 Nov (reference picture vs spec)
- The mock's density line (loose/dense by relief height) sat inside a `//` comment in `render.mts`, so it never ran: `tiles/B-F4-dark.png` and `tiles/D-F4-dark.png` are the same picture pixel for pixel. The approved D1 picture is therefore the plain stain blue with the
  painter's fibre streaks, not a pale-to-deep ramp. The app first built the spec's full ramp and read much deeper than the picture (collagen mean RGB 53,73,126 against 90,102,163). Built now: the ramp at 35% (`TRI_DENSITY_STRENGTH`),
  so the look is the picture's and thin new collagen still reads paler, thick old collagen deeper.
- 30 Nov, 6:00 PM ET: he saw 35% and the full ramp side by side (`trichrome-build-30nov/density-35-vs-full.png`) and said "Full ramp". `TRI_DENSITY_STRENGTH = 1`: thick septa read deep navy, thin collagen pale; this is the build, and it is darker than the D1 picture on purpose.

## Builder's calls (his words not given; undo-able)
- The switch is a row in the Layers menu: "Trichrome stain" (off by default, saved with the other layers). The phone's Layers sheet shows the same row.
  Renamed 1 Dec 2026 (his "4a", docs/approved/show-menu.md): the row is "Collagen stain (trichrome)" in the one Show menu, and the phone's Figure sheet.
- The light look is the dark one without the -0.07 lightness shift: the same hexes as they are (the mock only showed dark).
- It eases in over 0.6 s (the cells glide, the collagen's colour mixes, the tissue plate crossfades); nothing pops.

## Differences from the mock (named in the push report)
- The cells are drawn by their own plate under the collagen's, so "fade out with coverage" is done by covering them with the flat cytoplasm tone in the collagen plate's shader (same smoothstep 0.03 to 0.3), not by editing the cells. The per-cell 0.03 tone variety is therefore replaced by the zone tone under collagen, and the space of Disse sleeve is covered with it.
- The relief height is the plate shader's own (`reliefH`, a 16 px blur), not the mock's two blurs; the density curve is on that height over `COLL_EDGE_TOP`.
- The painter's mean collagen luma (the reference for the fibre streaks) is a measured constant per look (`TRI_REF_LUMA`).

## Rejected
A1 to A3 (pure slide), D2 (collagen on top, solid), D3 (on top, see-through), B (stained tissue, plain collagen), C (bright atlas), rounds 1 and 2.
