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
- REMOVED 11 Dec 2026 (his words: "let's just get rid of the glow for weaping drops ascites from liver"): the liver edge glow below is gone, with its
  program, mesh and `--dew-glow` token. The weeping is the dew and its trails only. What follows about the glow is the history.
- The glow: a pale green (#DDEFC8) line 12 px wide at 0.32, blurred 6 px, along the weeping edge. Faded upwards by a vertical gradient: whole
  18 px under the edge's lowest point, 0.6 at 43 px over it, nothing by 157 px over it (the mock's y 425, 364 and 250).
- Every bead grows in from nothing, swells, holds, fades to nothing; the runners let go and run. One loop is 14 s.

## Built 8 Dec 2026
- Code: the bead, its colours and its cycle in `src/scene/disease/dew.ts`; the lobule's dew and wash in `src/scene/lobule/dew.ts`; the liver's dew,
  runners, trails and glow in `src/scene/disease/weep.ts`; colours `dew-*` in `theme-tokens.js` (light and dark the same); tests/lymph-dew.test.ts.
- How much shows follows the engine's own lymph overflow at the liver (`lymphOver` times the liver's share of the lymph flow), eased: none before the
  overflow, all of it at the overrun's end.
- 24 Dec 2026: the engine's refit of the belly's take-back (engine fe743f5) settles every patient at a smaller overflow, so the scale follows it:
  all the dew at 0.12 mL/min (`WEEP_FULL`, was 0.35), the standard decompensated patient's settled liver overflow, which showed all of it before.

## His words, 9 Dec 2026 (iPhone captures of 191a449ee)
- Free play, Anatomy, day 30, ascites: "No dew". Built: the dew shows wherever the patient's liver overflows, free play and every slide of every
  talk, Anatomy and Lobule; nothing asks for it or turns it off (the first build showed it only on the Ascites talk's overrun and fill slides).
- Ascites talk, slide 5: "Even in the talk it's dropping fro mid liver not edge it should be edge". Cause: every device loads the organs from the
  baked file (positions on its grid), where the outline worked out from the triangles' facing broke into pieces (727 of the 2016 rim vertices); the
  edge picked from that piece ran along the liver's top, so the dew sat there. Built: the edge is laid on the organ's own baked rim ring (`ringD`),
  the same on every device (`edge-fix-before-after.png` in `lymph-dew-build-8dec/`).
- The white halo round the whole liver on that slide was the slide's own organ glow (`glow: ["liver"]`), in the approved v5 frame too; the dew's
  glow is the faint line on the lower edge only. 9 Dec 2026: every organ halo is removed (docs/approved/organ-glow.md); the dew's own soft green edge glow STAYS
  (his words: "keep the simple glow for lymph stuff you made").

## His words, 9 Dec 2026 (iPhone recording of 3c89c597), and his pick
- "I dont know. Can you criticize the dew? Then tell me how to make it better." Five suggestions were sent: 1 fewer, bigger drops; 2 drops on the
  rim; 3 drops that drip into the ascites; 4 one glow on the fill slide (its white liver halo off, so only the dew's green edge glow shows); 5 bigger
  lobule beads.
- "I hate 123 I actually like where it's building up. 4 is good. Maybe more drops in lobule and color variances. Mock that".
- Mocks (edits of his own iPhone stills): `lymph-dew-mocks-9dec/dew-mocks-sheet.png` in project files (full frames beside it). His card pick,
  8:54 PM ET: "Halo off + A on lobule and liver".

## Traits added 9 Dec (mock A, the spec)
- The Ascites fill slide no longer glows the liver (`glow: ["liver"]` taken off it): no white halo, the liver's ink line dark as everywhere else,
  the dew's own green edge glow the only glow. Its lobule glow (`lobule:sinusoid`) stays.
- The lobule has twice the drops: v5's 83, then 82 more laid the same way clear of them (up to six more round each tract's lymphatic, 7.5 to 18.5 px
  out; up to eight more along each edge lymphatic). The same sizes; no two touch; none on a tract's other vessels. 165, in the mock's places.
- Every bead of the lobule and the liver (the runners too) wears one of five close greens: the approved bead (#A9CC98, lit #E6F2DA, ink #5C7A54)
  and four bodies beside it, #BCD893, #98C6A6, #9EC386 and #C8E0B4, each with a lit disc half way to white and an ink line at 0.56 of its body.
  Picked per bead by mock A's own draws. Tokens `dew-tone-2` to `dew-tone-5`.

## His words, 9 Dec 2026, 8:18 PM ET (built as he asked, no mock)
- "Just like the lymph drops on the figure liver can we make the lymph kinda seep outwards from the lymph ductule in lobule view? Does that make
  sense? Like instead of the droplets disappearing in place".
- Built: every lobule drop now leaves its lymphatic (a crown drop from the edge of its tract's lymphatic, an edge drop from the edge lymphatic's
  line), seeps steadily outward, is whole by the time it passes its own place (the mock A place) at mid turn, and fades to nothing as it seeps on
  as far again; then it is gone a little while and leaves again (one 14 s turn, staggered). Where seeping on would cross the tract's venule,
  arteriole or ductule it stops short (5 of 165). Under Reduce Motion each holds whole and still at its place. The bead, its sizes and its five
  greens are unchanged. Loop: `lymph-dew-mocks-9dec/lobule-seep-tract-3x.mp4` (his frame, today's drops taken out, the built code's drops).

## His words, 8 Dec 2026, 8:33 to 8:54 PM ET (built as he asked, no mock)
(The headings dated 9 Dec above carry the UTC date; that evening is 8 Dec in Eastern time.)
- Of the liver runners' wet trail, on his close-up: "the lines of the seeping also need to like start faded maybe and finish faded? so they don't
  have sharp beginning and sharp end?", then "i mean even the sides of the line should be faded? or blurred? i don't know", then "shouldn't be so
  well demarcated", then "i still want teh trails to be good and mock the translucency".
- Of the lobule's seep (201cdc761): "i like the radiating drops from the portal triad" (approved), then "the big ones to leave trails like in the
  anatomy view liver drops".
- Built (disease/dew.ts TRAIL, trailAt, DEW_TRAIL_GLSL, one streak for both): the trail is a soft streak with no hard edge. It fades in from
  nothing over the first 0.3 of its path from where the drop set off, fades out into the drop over its last 2.5 drop radii (never more than 0.3 of
  the path), and across its width falls from its middle to nothing at 0.34 radii each side. It carries the same weight as the old line and is as
  wide at half its strength; its opacity (0.34, then 0.3, then gone after the drop) and colour #C9DFBC are unchanged. The old trail (191a449ee to
  201cdc761) was a 0.34-radius line with hard sides and hard ends.
- Built: the lobule's middling and large drops round each portal tract (radius 2.6 mock px or more before DEW_K, 17 of the 165) leave that
  trail from the edge of their lymphatic to wherever the drop is, at 0.34 while the drop is whole, fading with it; under Reduce Motion it is gone,
  as the runners' are. The small drops and the edge lymphatic's drops leave none.
- Asked as a mock, not built: "I feel those droplets have to be trnslucent somehow?" (the drops' body letting the liver show through).

## His pick, 8 Dec 2026, 9:25 PM ET: translucent drops
- "I feel those droplets have to be trnslucent somehow?" on his close-up of the liver's dew. Mock (his close-up, each drop redrawn by the app's
  bead): `lymph-dew-translucent-8dec/translucent-drops-mock.png` in project files. His card pick: "2 Medium (body 50%)". The spec is
  `closeup-2-medium.png` beside it.
- Traits (built, disease/dew.ts DEW_BODY): the bead's body is 50% opaque where its lit disc, highlight and ink line are not, so the liver (or
  the lobule) shows through the drop's lower part; the lit disc, the white highlight and the ink line stay whole; the colours, sizes, peak
  opacity 0.8 and every place are unchanged. One bead, so the lobule's drops and the liver's runners are translucent too.
- Not picked: 1 Light (body 70%), 3 Strong (body 30%, lit disc 80%: it turns grey, near the rejected bubbles).

## His words, 8 Dec 2026, 9:40 PM ET (built as he asked, no mock)
- "Maybe all droplets on the liver surface edge should seep down even smaller ones then disappear that way".
- Built (disease/dew.ts dripLife, DRIP_R; weep.ts): every fine drop on the liver, the smallest too, grows at its place as before (about 3 s),
  holds whole there (about 5 s), then seeps straight down six of its radii (about 4.6 s), slow at first and quicker as it goes, a little long
  while it moves (up to 1.12 tall, 0.94 wide), fading to nothing over the seep (whole for its first 1.4 s); then it is gone about 1 s. It leaves
  the runners' soft trail from its place to wherever it is, at 0.34 while it is whole, fading with it. Under Reduce Motion it holds whole at its
  place and leaves no trail. Places, sizes, colours, the Medium translucency and the runners are unchanged. Drops near the edge seep over it.

## His words, 8 Dec 2026, 9:59 PM ET, and his pick, 10:14 PM ET (the clear straw drop)
- "Can we mock like transparent droplets with refraction of what's under them? Hint if yellowish (similar to the ascites color)?"
- Mock: /mnt/project-files/lymph-dew-refract-8dec/refracting-drops-mock.png (renderer rdrop.py beside it), on his liver close-up, his runner
  close-up and his lobule frame. His card pick: "1 Medium (1.8x, 36% straw)". This is the spec.
- Traits: see-through, what lies under it tinted 36% of the way to the look's own ascites colour (tokens --ascites: #F0C67A in his dark look);
  a shade crescent inside the rim up and to the left (the straw's ink at 0.32); the light it gathers, a crisp ellipse low and right (the straw half
  way to white, at 0.45); the white highlight where the bead had it; the ink line the straw at 0.56. Every drop the same colour, liver, runners,
  lobule. Sizes, places, turns, trails, the liver's edge glow and the lobule's wash unchanged.
- Built (disease/dew.ts DROP, DEW_DROP_GLSL, dewDrop): it replaces the green bead's colours and its five tones (mock A, built e8a5478f6) and
  the half see-through body (his pick "2 Medium (body 50%)", built 058a1e1db). Proof:
  /mnt/project-files/lymph-dew-refract-8dec/build-side-by-side.png (the build within 0.5 of 255 levels of the mock drawn without its bend).
- Not built: the bend itself (what is under magnified toward the middle). The drops are drawn in the organs' pass, before the picture under them
  is finished, so a drop cannot read it; the bend moves that picture by at most 2 of 255 levels over the liver and the runners, 11 where a drop
  seeps over the liver's edge line and 9 on the lobule's tract fibres at 4x. Getting it means drawing the drops and the ascites pool in the
  vessels' pass instead.
- His answer on drawing the bend, 8 Dec 2026, 10:42 PM ET, to "Draw the lymph drops' bend too, at the cost of moving them into the vessels'
  layer?" (1 Leave the bend out, 2 Draw the bend): "1 is ok". The bend stays out; the drops stay in the organs' pass.
- Not picked: "2 Strong (2.5x, 50% straw)", "Keep today's green drops". Dropped before he saw it: a Light strength (1.3x, 22%), which at lobule
  size read as the rejected v2 bubbles.

## His words, 8 Dec 2026, 10:42 PM ET (trails in the drops' colour, blur as they fade)
- "the trails should be similar color as the drops"
- "can we make it so that instead of the drops fading they also blur while they fade?"
- Built: every trail (the liver's runners, its fine drops seeping down, the lobule's tract drops) is the drops' straw, the look's own ascites
  colour, at the trail's own strength (TRAIL.a 0.34, about the drop's 36% tint). Its shape, softness and length are unchanged. The dew-trail
  token is gone; dewColours(look).trail is the straw.
- Built: as a drop fades it also blurs (disease/dew.ts DROP_BLUR 0.45 of its radius at full fade, soft = 0.45 x how far it has faded). The
  outline, the shade crescent, the gathered light and the highlight all soften together. Liver dew, its drips, the runners and the lobule
  seep all do it; a drop at full strength is unchanged. First built (ea1ec2ae3) with the blur running inward from the outline only, so a
  fading drop read up to 29% smaller.
- His word, 8 Dec 2026, 11:04 PM ET: "i don't want the droplet to become smaller as it disappears". For this fade his word beats the older
  rule that a blur stays inside the shape. Built: the outline blurs across its edge, 0.75 x soft outside and 1.25 x soft inside (DROP_BLUR_OUT),
  so the drop's edge (where it falls to half its middle's opacity) stays within 2% of the whole drop's at every blur, ink width and pixel size
  (an even split grew it by up to 13%). Each drop's quad grows by as much (dropQuad), so the blur is never cut. Proof:
  /mnt/project-files/lymph-dew-refract-8dec/fade-keeps-size.png (the whole drop's edge dotted; before and after).
- Proof: /mnt/project-files/lymph-dew-refract-8dec/trails-and-fade-blur.png (before and after, runner, edge drip at four moments, lobule).
- Unchanged and not asked: the liver's edge glow (#DDEFC8) and the lobule's wash (#96BA8C) stay green.

## His word, 9 Dec 2026, 7:10 AM ET (the lobule's drops on a whole-lobule slide), and his pick, 7:19 AM ET
- His iPhone capture of the Ascites talk, slide 4 (the whole lobule, lymph 11,040 over a capacity of 9,490): "No droplets".
- Cause: the drops were drawn, but at that slide's zoom each lobule drop's radius was 0.5 to 1.8 pt, and the clear straw does not read on the
  tract's cream fibres (the green beads before it did, as specks).
- Options on his frame: /mnt/project-files/lymph-dew-lobule-size-9dec/lobule-drop-size-options.png. His card pick: "At least 2 pt". This is the spec.
  Not picked: "At least 1.5 pt", "Twice as big", "Keep as is".
- Built (lobule/dew.ts LOBULE_DROP_MIN_PT, lobuleDropOnScreen): every lobule drop's whole radius is drawn at least 2 CSS px (pt) on screen, laid on
  softly (the square root of its own squared plus 2 squared), so a drop well over it keeps its own size: close on a tract, a drop of 20 px or more
  is within 0.5% of its size. Its ink line is the larger of its own and the v5 rule's (a fifth of the radius, 0.4 to 0.8 px). The big drops'
  trails are as wide as their drops are drawn. Places, count, cycle and colours unchanged; drops may touch at this zoom (72 pairs at their places).
- Proof: /mnt/project-files/lymph-dew-lobule-size-9dec/build-side-by-side.png (the build matches the pick to the pixel, but for drops still growing).

## His words, 9 Dec 2026, 7:20 AM ET (drops colourless at first), and his pick, 7:36 AM ET
- "Can we also try maybe the droplets when they first appear should not be colored? The tinted should be like kind of fully transparent or like
  without any color, and then as time passes, as they get to their final stage when they're about to drop as well at the end, then they gain the
  final color that they have now. Can you mock that?"
- Mock: /mnt/project-files/lymph-dew-clear-mock-9dec/ (clear-to-straw-strip.png, clear-to-straw-loop.mp4). His card pick: "A Colourless at first".
  This is the spec. Not picked: "B Clear body at first" (its rim and shading straw throughout), "Keep today's".
- Traits: as a drop appears it has no tint (all of what is under it shows) and every part it draws is the straw's own grey (its luminance): its
  shade crescent, gathered light and ink line grey, the highlight white. Its colour eases in (smoothstep) to today's whole straw drop by the moment
  it lets go: the liver's fine drops at the end of their hold (0.6 of their turn), the runners as they let go (0.35), the lobule's drops as they
  start to fade (0.6). Whole under Reduce Motion. Sizes, places, cycle, blur, trails unchanged.
- Built (disease/dew.ts DROP_HUE_AT, DROP_GREY, dropHue; dewDrop's `hue`): one shared drop for the liver dew, its drips, the runners and the lobule.
- Proof: /mnt/project-files/lymph-dew-clear-mock-9dec/build-side-by-side.png (the build is mock A to the pixel at every stage).
- Said with the card: early on it looks close to the clear v2 drops he called bubbles (v2 is still rejected as a whole look).

## His word, 9 Dec 2026, 10:26 AM ET (the lobule's dew mostly from the interportal lymphatics)
- "make the droplets seap out from the interportal lympharics rather than the portal triads; that makes them more visible I think. also portal triads but more from the
  interportal veins; does that make sense to you?" On screen "interportal" is one thing: the terminal lymphatic along each edge between two tracts, which lies against the inlet
  venule (the interportal vein). The code's name for it is the edge lymphatic.
- Cause of "from the triads": 69 of the 165 drops sat in crowns at the tract corners (the big ones, with trails) and the 96 edge drops sat on the outer side of the edge lymphatic,
  2 to 5 px from the lobule's rim, in the cream of the limiting plate, with a seep of 1.5 to 6 px. Picture: `lobule-dew-interportal-9dec/before-after.png` in project files.
- Built (lobule/dew.ts lobuleDew, LOBULE_DEW_PER, LOBULE_EDGE_GAP_PX): 168 drops, 144 from the six interportal lymphatics (24 each) and 24 from the tracts (up to four each,
  7.5 to 18.5 px out), where it was 96 and 69. An interportal drop leaves the lymphatic's line and seeps outward across the rim (4 to 20 px to its place, then as far again), its place
  clear of the lymphatic's wall and of any inlet venule's by 1.5 px. Overflow shows the interportal drops first, the tracts' after. The big drops (radius 2.6 mock px or more) of an
  interportal lymphatic leave the same soft trail as a tract's (before, only a tract's did).
- His word, 9 Dec 2026, 10:48 AM ET: "The droplets are moving INTO the lobule (wrong direction) they have to seep to the OUTSIDE". The first build (bbc8e653d) seeped the interportal drops
  inward; that is rejected. RULE for every drop of the lobule, whichever lymphatic it leaves: it seeps OUTWARD, away from the lobule's centre (LOBULE_SEEP_FAN: within 77 degrees of the
  outward ray at its start, and it never comes back toward the centre); a tract's crown is laid in the fan round the tract's outward ray (it was a 218 degree fan, so 8 percent of the
  tract drops leaned inward). Test: tests/lymph-dew.test.ts, every drop. Picture: `lobule-dew-interportal-9dec/outward-before-after.png`.
- Unchanged: the drop, its sizes (1.2 to 4.4 mock px), the 2 pt floor, colourless-to-straw, blur as it fades, trails' shape, the cycle, Reduce Motion, the wash, the liver.

## Built differently from the mock (said in the push report)
- 9 Dec, the 2 pt floor: the mock drew every drop at its floored size; in the app a drop still growing grows from 0.3 of its floored size, as
  today.
- 9 Dec: the mock showed every lobule drop whole; in the app each still runs its own turn. The mock's liver colour panel showed option B's colours;
  the liver is built with A's, as his pick says.
- Each bead runs its own 14 s turn, staggered, instead of the video's loop where all the dew comes and goes together, so some dew is always on
  screen while the overflow lasts (the liver's fine drops seep down at the end of theirs since 8 Dec; see above). The five runners are staggered too.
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
- 9 Dec, suggestions 1 to 3: fewer bigger drops (3 pt or more), drops on the rim, drops dripping into the ascites pool: "I hate 123 I actually like
  where it's building up". Keep the drops' size and where the dew builds up.
- 9 Dec, mock B (green, teal and milky white) and A on the lobule only: not picked.
