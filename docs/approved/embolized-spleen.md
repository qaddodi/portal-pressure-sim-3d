# Embolized spleen and removed spleen (8 Dec 2026)

Status: BUILT, PUSHED, NOT YET SEEN. His words, 8 Dec 2026: "fix the splenic artery embolized; it looks like shit"; "it has to look better! like it's embolized dude"; "and when it's removed, I want the same red (X) we use on blood vessels and make it kinda dithered disappeared faded or something"; "make it beautiful dude this app is production level".

Reference: `/mnt/project-files/spleen-embolized-8dec/before-after-4x.png` (node render, dark and light: before, embolized, removed; tone and edge only, not the full organ shader). Renderer: `render.mts` beside it.

## Cause of what he saw (dark look, Anatomy)
The dead part was colour on the spleen's mesh vertices laid along a hand-drawn wavy stroke (ragged edge: the triangles), and its tone was the stage colour at 0.8 (black on a dark look).

## Traits (built, `src/scene/organs/infarct.ts`, per pixel in `organ-shader.ts`)
- Two wedge-shaped infarct territories (apex at the hilum, base on the capsule, a large one at the lower pole and a small one above), live tissue between them.
- Dead tissue takes the look's own pale organ tone (`og.light`), never the stage colour: a half-tone band along the edge, the full pale tone inside (cel steps), one crisp antialiased edge, a thin ink line (1.5 px) on it. No glow, no black, nothing outside the shape's edge.
- Removed spleen: a smooth fade (30% of its colour left) with only a trace of Bayer dither (90% of pixels), eased with the old ghost ease; its outline stays crisp. The same red ring and X as on an embolized vessel (`EmbolMarks`, one shader), open inside so the fill shows through.
- The spleen's ring and X is a label's size, not the organ's: 8 CSS px radius, 1.6 px line, laid in the screen so zoom never scales it (`EMBOL_SCREEN_VS`). The vessels' ring stays in figure units, unchanged.
- Pinned-organ glow: dropped on a spleen that is embolized or removed (his pick, option 2, "whatever you recommend on spleen", 8 Dec 2026), eased out with the organ's own ease; the pin's outline stays (`OrganPins.dropGlow`). (9 Dec 2026: no organ glows at all now, docs/approved/organ-glow.md; the drop is moot, the outline rule stands.) Pressure colours untouched.

## His later words, 8 Dec 2026
- "the (X) on the spleen is gigantic; make it smaller and shouldn't really be zoomable you know? it's like a label!" (first build: ring 0.34 of the organ's width, scaled with zoom).
- "also the dithering is too much, make it more faded" (first build: dither down to 42% of pixels, colour 60%).
- Not done: the label solver does not place this mark (it stands on the organ's middle, away from the organ's name above it).

## Rejected
The vertex-painted dead part and its ragged stroke (`vertex-paint.ts` before this commit).
