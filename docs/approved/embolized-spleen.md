# Embolized spleen and removed spleen (8 Dec 2026)

Status: BUILT, PUSHED, NOT YET SEEN. His words, 8 Dec 2026: "fix the splenic artery embolized; it looks like shit"; "it has to look better! like it's embolized dude"; "and when it's removed, I want the same red (X) we use on blood vessels and make it kinda dithered disappeared faded or something"; "make it beautiful dude this app is production level".

Reference: `/mnt/project-files/spleen-embolized-8dec/before-after-4x.png` (node render, dark and light: before, embolized, removed; tone and edge only, not the full organ shader). Renderer: `render.mts` beside it.

## Cause of what he saw (dark look, Anatomy)
The dead part was colour on the spleen's mesh vertices laid along a hand-drawn wavy stroke (ragged edge: the triangles), and its tone was the stage colour at 0.8 (black on a dark look).

## Traits (built, `src/scene/organs/infarct.ts`, per pixel in `organ-shader.ts`)
- Two wedge-shaped infarct territories (apex at the hilum, base on the capsule, a large one at the lower pole and a small one above), live tissue between them.
- Dead tissue takes the look's own pale organ tone (`og.light`), never the stage colour: a half-tone band along the edge, the full pale tone inside (cel steps), one crisp antialiased edge, a thin ink line (1.5 px) on it. No glow, no black, nothing outside the shape's edge.
- Removed spleen: the fill dithers away in a Bayer 4x4 order down to 42% of its pixels and 60% of its colour, eased with the old ghost ease; its outline stays crisp. The same red ring and X as on an embolized vessel (`EmbolMarks`, one shader), open inside so the thinning fill shows through, line capped at 4 px.
- Not changed: the organ pin glow (docs/approved/organ-glow.md), pressure colours.

## Rejected
The vertex-painted dead part and its ragged stroke (`vertex-paint.ts` before this commit).
