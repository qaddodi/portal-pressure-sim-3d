# Stain pill (mock A, picked by Mohammad, 2 Dec 2026)

Pictures and the script that drew them: project files `mocks/stain-switcher/` (sheets 1 to 4; `render.py`, `sheets.py`).

## His words
- 2 Dec 2026, 1:07 AM ET: "New thread to mock new placement for the switch of stain. I think it should be above the pill for anatomy lobule sinusoid etc. looks like a pill and has the 4 choices between stains with some coloring or icons or something. Show me mocks."
- 1:22 AM: "Stain switcher: A" (A = a tiny tissue tile in the stain's own colours, then the word).
- Not answered: whether it shows on every view. Built as the default the mock recommended: Lobule and Sinusoid only.

## What is built
- A second pill 8 px above the view pill, inside `.nb-views` (so it takes every rule the view pill has: a sheet, the case bar, a talk). Same look: padding 6, radius 21, glass, hairline;
  buttons 30 tall, radius 15, 14 px 600; the chosen one tinted with the text colour at 9% (it eases). `TopBar.tsx` (StainPill), `shell.css`.
- Four choices in Show > Stain's order and words (`UI.menus.stain`): Gross, H&E, Trichrome, Reticulin. The same pick as the Show menu (`setStainPick`), so the two always agree; a tap on the chosen one does nothing.
- Each word has an 18 px rounded tile before it: a tiny micrograph (`figure-switch.ts` (TILES)): H&E pink with purple nuclei, Trichrome red with a blue collagen band, Reticulin pale pink with black fibres and a pale lumen,
  Gross a tan (no stain; a placeholder, the figure has no Gross hex). Hexes are the figure's (`trichrome.ts` TRI_HEX, HNE_HEX, RET_HEX), pinned by `tests/stain-pill.test.ts`.
- Shows on the Lobule and the Sinusoid only; elsewhere it is faded out and gives its room back (`fade.tsx`). It takes 50 px of the foot there: `stainSlot` (`room.ts`) is added to the Lobule's and
  the Sinusoid's room (`viewRoom`), and `--stain-lift` lifts the zoom pill and the note over it by a transform that glides (Shell.tsx, css3d-over-2d.css, shell.css, case/guard.css).
- Not on a screen under 500 px high (a phone held sideways, 390 high): there it would take 50 px of the room, so the pick stays in Show > Stain (`STAIN_PILL_MIN_H`, `room.ts`).
- Phone: 381 px on a laptop or iPad, 334 px from 320 to 419 (tile 16, tighter paddings), the words step to 12 px under 360, as the view pill's do, and under 320 (a page-zoomed phone) the tiles go and the four words stay. Every width is held to the screen's less 16 px.

## Rule note (docs/HUMANIZED-DESIGN.md section 0)
It is a raised control of four parts, the allowed choice look, with a picture before each word. The ban on a coloured dot before words is about status; the tile is a picture of the stain, picked by him. Words stay, so
colour never carries the choice alone.

## Rejected (not built)
- B, words tinted by the stain; C, tiles with the word on the chosen one only.
