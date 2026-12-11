# Lobule units: the ways the lobule is drawn

**Approved:** Mohammad, 8 Dec 2026, on the real mocks of the lobule definitions: "i like. the voronoi isnt perfect though need to make everything perfect. do it".
His earlier words on the same feature: "Add this to inside the lobule slide deck? Also add it as a feature to the lobule to show different lobules??? Like definitions?",
"if we're labeling neighboring lobules I think it makes sense to unblur them into a copy of the more detailed lobule", and "I want both headless runs and real mocks".

**Reference pictures** (project files, `mocks/2026-12-08-lobule-definitions/real/`): `mac-slide4-classic.png`, `mac-slide4-portal.png`, `mac-slide4-acinus.png`,
`mac-slide5-textbook.png`, `mac-slide5-voronoi.png`, `phone-A-show-row.png` (option A, the Show row). Source paper: Lau and colleagues, Sci Rep 2021;11:9343.

## Traits (built)
- Inside the lobule, slide 4 (after "Zone 3 receives the least oxygen"): "The lobule can be drawn three ways", buttons Classic | Portal | Acinus.
- Show > Lobule drawn as: one pick, Classic | Portal | Acinus, with the picked unit's hint under it (option A).
- The unit's outline in the labels' ink, a ring on each of its central veins; the acinus washed in the zone colours, zone 1 along the tracts' axis, zone 3 at the veins, blended as a gradient.
- The unit's name and who drew it stand under it (Classic lobule, Kiernan 1833; Portal lobule, Mall 1906; Acinus, Rappaport 1954); its own central vein and portal tract are named.
- The camera glides to centre the unit. The Classic button keeps the whole-lobule frame. In free play a pick from Show glides it too, framed clear of the cards (his 8 Dec ask, "we should maybe recenter the camera/fit view?").
- A change of unit crossfades the old outline into the new one; nothing pops.
- Free play's Classic draws no outline (today's picture). A talk draws its own slide's unit and gives the viewer's pick back when it closes.

- Every unit keeps today's blurred neighbours (see Rejected: the sharp copies and Detailed neighbours were removed).

## Built differently from the mock (said in the push report)
- The name and who drew it are one line, "Acinus (Rappaport, 1954)", not two: the names' solver places one-line names. Where the room is short it is the bare name.

## Voronoi neighbours (his pick, 8 Dec 2026, card "Voronoi lobules: should the neighbouring cells be vague too?": "Vague neighbour cells")
- The lobule in focus is drawn sharp in its own Voronoi cell. The cells round it are outlined and blurred like today's neighbours. No cell is drawn as a detailed lobule.

## Built 8 Dec (Voronoi)
- Show > Lobule drawn as: Classic | Portal | Acinus | Voronoi. Voronoi eases the blurred field into Voronoi cells over 600 ms (src/scene/lobule/field.ts voronoiField).
- Inside the lobule, slide 5 "Real lobules are not regular hexagons", Textbook | Voronoi, the study's rows (Heptagons 34 %, Hexagons 32 %, Mean lobule area 0.89 mm²,
  Landmarks in the right zone 85 to 90 %), read from Lau and colleagues, Sci Rep 2021 (PMC8085188) on 8 Dec.
- The rows sit in the criteria card's rows, no ticks.
- (Superseded the same day, below: the lobule in focus first stayed the regular hexagon.)

## His words, 8 Dec 2026 3:42 PM ET (iPhone screenshot of Voronoi)
- "Voronoy doesn't look good yet and it should also deform the current hexagonal focused lobule".
- Built: the lobule in focus is laid into its own six-sided Voronoi cell (geometry.ts focusCorners, lobWarp), every part of it (vessels, cells, plates, fibres, the field's tract clear),
  its names, leaders and taps with it, eased from the hexagon over the same 600 ms as the cells. It meets its neighbours with no gap. Slide 5's caveat now says
  "The lobule in focus keeps six sides, one of the shapes the study found."

## His words, 8 Dec 2026 3:54 PM ET (slide 4, Portal, screenshot)
- "for the lobule highlighting, should probably fade the parts outside the triangle you know? like outside the lobule that's highlighted, just make it more faded or blurred too? both",
  then "same for acinus".
- Built: under Portal and Acinus every sharp part of the lobule outside the unit dissolves as the unit's outline comes in (and back as it leaves), so what shows there is the
  blurred, quieted neighbour field: faded and blurred, never black. The unit's edge stays its one crisp ink line. Classic and Voronoi clip nothing (each is the lobule itself).
  Slide 4 and Show > Lobule drawn as, every size (geometry.ts UNIT_CLIPS; tests/lobule-unit-clip.test.ts).

## Rejected
- The Voronoi of the mocks, scaled copies of the regular lobule cut to each cell: "the voronoi isnt perfect".
- Sharp copies of the real lobule for the neighbours a unit touches, and Show > Detailed neighbours (every lobule within three rings a copy, blurred with distance): built in
  ffb25fa8e (fixed in 6a5af758d and 5b1336fef), removed on his word, 8 Dec 2026: "The detailed lobules is just too much, I think. Let's revert back to using these vague
  lobules. It's fine." Every unit keeps the blurred neighbours. tests/detailed-neighbours-gone.test.ts fails if the Show row, its stored switch or its link flag come back
  (the soft focus below is not that switch: it has no row and no switch, it is the unit's own edge).

## His words, 8 Dec 2026 4:21 PM ET (Mac screenshot of Voronoi: neighbours gone, the lobule soft)
- "with voronoy keep showing the unfocused hepatocytes and keep the focused one in focus don't blur it".
- Root cause: the Voronoi frame added 0.9 radii of air and sat at 1.7 to 1.95 times the lobule's landing distance, where the dive's own effects (all functions of the camera's
  distance) run: the whole-screen blur at 0.33 to 0.40, the field's widening that dissolves the lobule's detail, and the neighbours' ground fading out. Every unit now frames
  at or inside the landing distance on every screen (tests/lobule-cams-landed.test.ts, every lobule camera at six sizes).
- His card pick "outlined and blurred" was built without the outline: each Voronoi neighbour cell now has one crisp, quiet line on its edge (the labels' ink at 0.4, about a
  CSS px), easing in and out with the cells; the inside stays blurred.

## His words, 8 Dec 2026 5:26 PM ET (iPhone screenshot of Voronoi: the lobule sharp, nothing round it)
- "Still can't see unfocused ones in voronoi".
- Root cause: the Voronoi cells' mesh was made lazily (3be7a1e0f) and asked "has a position attribute?" to know whether it was built. The warm-up (materials/warm.ts primeForCompile) gives every empty geometry an empty position attribute, so the answer was always yes and the cells were never built: 0 vertices drawn where 5,832 belong, while the regular field left that place to them. Fixed by asking `geometryFilled` (scene/geometry-filled.ts, vertex count > 0); tests/lazy-geometry-primed.test.ts primes the lobule as the app does and checks every cell vertex is drawn. No other part asks the old question.


## 11 Dec 2026, deck review (his approval of the lighter edits to ten decks, relayed by the coordinator)
- Inside the lobule: "The lobule can be drawn three ways" and the Voronoi slide moved to the end of the talk, after the summary, as optional slides (kicker "Optional"). Buttons, units, cameras and the study rows are unchanged. The Voronoi slide's title is now the question "Is the lobule really a hexagon?". The positions in the traits above (slides 4 and 5, after the zones slide) are superseded.

## Soft focus (his pick, 11 Dec 2026: "i like C tbh" then "let's do it C for all (but then we can revert if i don't like it)")
His ask: draw everything inside the triangle (Portal) or the diamond (Acinus), central veins included, then fade and slowly blur the detail outside it into the unfocused
neighbours. Then the same for the normal lobule (Classic), built 11 Dec and taken back the same day on his word, 11 Dec 2:52 PM ET: "DON'T fuck with the classic view yet (revert classic view to normal, and let's fix those)". Classic and Voronoi keep the blurred field as before; only Portal and Acinus have the soft focus.
His findings on the first build (11 Dec 2:51 PM ET): the extra lobules appear late, are lower quality, have no flow arrows where in focus, no labels or pressures, and "some levels happening" (a dark slab along one edge, hard-edged discs at tracts and central veins). Open: see HANDOFF.
- Inside the unit: the whole lobule, sharp and detailed, in every lobule of the lattice that the unit touches (not just the one in focus).
- Outside the unit's edge, by distance d in lobule radii: whole to d = 0.19, gone by d = 1.35 (smoothstep), blur sigma 0.0081 near the edge growing to 0.0568 (about 24 px at 370 px
  per lobule), then the blurred field takes over. Variant C of the mocks (/mnt/project-files/lobule-full-detail-11dec/sheet-portal.png, sheet-acinus.png, sheet-classic.png).
- How: the lobule is drawn flat once more into two pictures (its body, and its portal tracts alone) and that picture is laid in every lattice lobule (field.ts LobuleCopies).
  Redrawn only when the lobule changes (never for the flow's marks or the dew), at most every 250 ms. A change of unit crosses over in 350 ms, never a snap.
- To revert: revert the one commit that adds this (the `lobuleCopies` order in compositor.ts, `copies` in lobule/view.ts, `paintCopy` in micro3d/lobule3d.ts, the hook in parts/render.ts).
- 11 Dec, after his findings: the part of the unit that lies in a neighbouring lobule (Portal's other two kites, Acinus's other half) is drawn LIVE, not from the picture: the lobule's own meshes laid again at the neighbour (field.ts LiveBand), keeping only what lies inside the unit, so arrows, cells and colours there are real. The picture covers only outside the unit's edge. Tracts, outline and dew are the lobule in focus's alone. Cost: Portal draws the lobule 3 times, Acinus twice (vertex work; the rest is discarded early). Labels and pressure readings on the neighbours: open, asked of him.
- Not measured on a phone. Expected cost: one more full-screen draw each frame and two lobule draws after each change, about 45 MB of pictures at the largest size.
