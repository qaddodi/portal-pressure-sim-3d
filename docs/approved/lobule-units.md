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
- Differs from the mock: the lobule in focus stays the regular hexagon (one of the cells the study found), so its own tracts sit on its cell's corners; the caveat says
  "The lobule in focus is drawn as a regular hexagon." The rows sit in the criteria card's rows, no ticks.

## Rejected
- The Voronoi of the mocks, scaled copies of the regular lobule cut to each cell: "the voronoi isnt perfect".
- Sharp copies of the real lobule for the neighbours a unit touches, and Show > Detailed neighbours (every lobule within three rings a copy, blurred with distance): built in
  ffb25fa8e (fixed in 6a5af758d and 5b1336fef), removed on his word, 8 Dec 2026: "The detailed lobules is just too much, I think. Let's revert back to using these vague
  lobules. It's fine." Every unit keeps the blurred neighbours. tests/detailed-neighbours-gone.test.ts fails if they come back.
