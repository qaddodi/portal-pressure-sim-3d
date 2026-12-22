# Approved: flow chevrons (the moving heads on a vessel), 5 Dec 2026

**Reference:** the chevron diagnosis (4 Dec 2026) and its pictures, `/mnt/project-files/mocks/chevron-diagnosis/` (`4-head-shapes-pick-one.png`, `5-head-shapes-on-vessels.png`). Mohammad approved every recommendation on 4 Dec, 6:38 PM ET ("Agree. Do it"), and picked the head shape on 4 Dec 2026, 8:03 PM ET: **option 1, keep the current notched dart.**

## Traits
- **The head is the notched dart** (`CHEV_SHAPE` in `src/scene/blood/chevron-glsl.ts`: the point 0.55 of its length ahead of the middle, the back 0.45 behind, a notch 0.32 deep). Its shape does not change without his word.
- **Large darts (22 Dec, his pick "D" of the flow mark mocks).** A head is 85 percent of the lumen wide, never over 92 percent, at least 8.4 CSS px where the tube allows it (`CHEV`), in every view.
- **One size on a vessel at one zoom.** Heads are whole except in a narrow band of the zoom (`LEAVE_AT` 0.5, `LEAVE_BAND` 0.16), where the in-between heads shrink away; whole heads stand 92 to 184 px apart.
- **One owner per head at a junction.** One arm draws a head; a head no arm owns shrinks away and is never drawn half strength, so no pale star (`chevOwn`).
- **The outline is 0.5 CSS px, never under one device pixel** (`chevRing`), the same weight on a 2x and a 3x screen.
- **Any chevron in the interface is the family icon** (`chev-down`, `chev-right`, drawn by `<I n="chev-down" className="chev" />`). A stylesheet may not draw one from two turned borders (lint rule `css-chevron`, strict).

## Rejected
- A true V in the family's round-capped stroke (option A of the head-shape pictures, the coordinator's starred suggestion) and a fuller dart with a shallow notch (option B): not picked; the notched dart stays.

## Test
`tests/chevron-octaves.test.ts` (one size, narrow band, heads stand still across octave switches), `tests/chevron-ring.test.ts`, `tests/skin-head-owner.test.ts`, `tests/chevron-visible.test.ts`, `tests/chevron-glsl.test.ts` (the shape numbers), `tests/lint-rules.test.ts` (`css-chevron`).
