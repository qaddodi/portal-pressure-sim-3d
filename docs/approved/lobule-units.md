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
- The camera glides to centre the unit. The Classic button keeps the whole-lobule frame.
- A change of unit crossfades the old outline into the new one; nothing pops.
- Free play's Classic draws no outline (today's picture). A talk draws its own slide's unit and gives the viewer's pick back when it closes.

- Sharp neighbours: in Portal, Acinus (and Voronoi) every neighbour the unit's outline touches crossfades from the blurred field to a copy of the real lobule (350 ms), the rest stay
  blurred, and switching back eases them back. Classic keeps today's blur.
- Show > Detailed neighbours (a switch beside Lobule drawn as, his 8 Dec ask): every lobule within three rings is a copy, blurred more the farther it lies from the lobule in focus
  (mip levels, 0 next to it up to 3.2 at 4.6 radii); past about 4 radii the copies give way to the blurred field. It eases on and off.
- How (src/scene/lobule/field.ts LobuleCopies): the lobule is drawn flat from above into two pictures (its body; its portal tracts alone), only when its picture changes or the zoom
  moves a sixth, at most every 250 ms, never while it dissolves. One draw lays every copy. Each portal tract is laid whole by the one lobule that sees it as its corner 0 or 3, so a tract
  is never three different wedges. Cost: the two pictures take the lobule's own draws once per change; at rest one extra full-screen draw with two texture reads a pixel.
  Memory: two pictures of the lobule's screen size (iPhone 18 Pro about 1280 px a side, 17 MB with mips; capped at 2048 px, 45 MB, on a large Mac).

## Built differently from the mock (said in the push report)
- The copies carry no flow marks (the moving chevrons stay on the lobule in focus): a copy is a still picture, drawn again only when the lobule changes.
- The name and who drew it are one line, "Acinus (Rappaport, 1954)", not two: the names' solver places one-line names. Where the room is short it is the bare name.

## Still to build (his "do it" covers them)
- The Voronoi lobule, each cell growing its own lobule (portal tracts at its own corners, an off-centre central vein, sinusoids from corner to vein), slide 5 "Real lobules are not regular hexagons" with Textbook | Voronoi, and Voronoi in the Show row.

## Rejected
- The Voronoi of the mocks, scaled copies of the regular lobule cut to each cell: "the voronoi isnt perfect".
