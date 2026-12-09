# Lymph dew: lymph the lymphatics cannot carry, on the lobule and the liver

**Approved:** Mohammad, 8 Dec 2026, 5:16 PM ET, on mock v5 over the app's real frames: "I like v5". Then "How about the animation?" (answered with the
v5 loop video below), then "Sure let's build it on the real thing and make it integrate well. No fuck ups".

**Reference pictures** (project files, `lymph-overflow-mocks-8dec/`): `real-cartoon-dew-v5-peak.jpg` (the approved still), `liver-v4-vs-v5.jpg`
(v4 against v5 on the liver), `cartoon-dew-v5-loop.mp4` (the approved animation, two 14 s loops), `gen-real5.mts` (the mock's generator: every
bead's place, size and colour), `peak5.mjs`. Artifact: https://claude.ai/artifact/63EEUen4QFFAAPZFUiDjaE (the Real artboard).

## His words, in order
- "I like the edges of the liver glow slightly" (he asked for this glow: a pale green blurred rim on the liver's weeping edge).
- "can you make it like dew drops that appear on the liver/lymph ductule in the portal tract?"
- "the dew/lymph look good" (the cel bead: round, mid green body, lighter lit disc up left, a small white highlight, an ink outline).
- "Cartoonish dew please" (after v3, the realistic drops).
- "Less prominent and the glow not as prominent and more faded upwards" (v4 to v5).
- "I like v5".

## Traits (v5, the spec)
- The bead: cartoonish dew, the cel bead. Body #A9CC98, a lighter lit disc #E6F2DA up and left leaving a mid green crescent low right, a small white
  highlight up left, an ink outline #5C7A54 of 0.4 to 0.8 px. Small: 0.8 of v4's size (radius about 1 to 3.6 mock px). Peak opacity 0.8.
- Fewer than v4: about two thirds as many. No two beads touch.
- Lobule (the Ascites talk's overrun slide): a crown of 2 to 6 beads round each portal tract's lymphatic (7.5 to 15.5 px from it, off the tract's
  other vessels) and beads along each edge lymphatic between two tracts; a faint lymph green wash (#96BA8C) over the plate, strongest in the middle.
- Liver (the fill slide): fine dew in a band just inside the weeping edge (the lower edge, from the lobe's tip round the bottom and up the left side),
  denser and larger toward the edge, none where the cava and the portal vessels cross it; five heavier drops hang from the edge, sag and run down
  with a faint wet trail (#C9DFBC).
- The glow: a pale green (#DDEFC8) line 12 px wide at 0.32, blurred 6 px, along the weeping edge. Faded upwards by a vertical gradient: whole
  18 px under the edge's lowest point, 0.6 at 43 px over it, nothing by 157 px over it (the mock's y 425, 364 and 250).
- Every bead grows in from nothing, swells, holds, fades to nothing; the runners let go and run. One loop is 14 s.

## Built 8 Dec 2026
- Code: the bead, its colours and its cycle in `src/scene/disease/dew.ts`; the lobule's dew and wash in `src/scene/lobule/dew.ts`; the liver's dew,
  runners, trails and glow in `src/scene/disease/weep.ts`; colours `dew-*` in `theme-tokens.js` (light and dark the same); tests/lymph-dew.test.ts.
- How much shows follows the engine's own lymph overflow at the liver (`lymphOver` times the liver's share of the lymph flow), eased: none before the
  overflow, all of it at the overrun's end.

## His words, 9 Dec 2026 (iPhone captures of 191a449ee)
- Free play, Anatomy, day 30, ascites: "No dew". Built: the dew shows wherever the patient's liver overflows, free play and every slide of every
  talk, Anatomy and Lobule; nothing asks for it or turns it off (the first build showed it only on the Ascites talk's overrun and fill slides).
- Ascites talk, slide 5: "Even in the talk it's dropping fro mid liver not edge it should be edge". Cause: every device loads the organs from the
  baked file (positions on its grid), where the outline worked out from the triangles' facing broke into pieces (727 of the 2016 rim vertices); the
  edge picked from that piece ran along the liver's top, so the dew sat there. Built: the edge is laid on the organ's own baked rim ring (`ringD`),
  the same on every device (`edge-fix-before-after.png` in `lymph-dew-build-8dec/`).
- The white halo round the whole liver on that slide is the slide's own organ glow (`glow: ["liver"]`), in the approved v5 frame too; the dew's
  glow is the faint line on the lower edge only.

## Built differently from the mock (said in the push report)
- Each bead runs its own 14 s turn (grows in about 3 s, holds about 8.5 s, fades in about 1 s, gone about 1 s), staggered, instead of the video's
  loop where all the dew comes and goes together. So some dew is always on screen while the overflow lasts. The five runners are staggered too.
- The liver's glow is drawn under the liver's ink line, so the edge stays one crisp line; it follows the liver's own edge as cirrhosis scars it.
- Vessels that cross the liver's edge (the cava, the portal vein) are drawn over the dew there.
- The lobule's wash is drawn over the cells and under the vessels and their marks, so no vessel or pressure colour changes; it fills the lobule's true
  hexagon (the mock used 0.985 of it).
- The liver's beads are laid by the mock's own steps on the liver mesh's outline (not the mock's hand traced edge): 60 beads with the 5 runners
  against the mock's 64, in the same spread along the edge.
- Under Reduce Motion (and while paused) every bead stays whole and still; the runners do not run.

## Rejected
- v1, large cel beads (radius 7 to 12 mock px): "no those dew suck and huge; make it better and more realistic".
- v2, tiny clear lens drops with a rim: "no no those are bubbles; i don't want bubbles, look like droplets please".
- v3, realistic clear water droplets: superseded by "Cartoonish dew please".
- v4, the cel bead small, glow 20 px at 0.55: "Less prominent and the glow not as prominent and more faded upwards".
