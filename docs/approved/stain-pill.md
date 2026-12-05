# Stain pill (mock A, picked by Mohammad, 2 Dec 2026)

Pictures and the script that drew them: project files `mocks/stain-switcher/` (sheets 1 to 4; `render.py`, `sheets.py`).

## His words
- 2 Dec 2026, 1:07 AM ET: "New thread to mock new placement for the switch of stain. I think it should be above the pill for anatomy lobule sinusoid etc. looks like a pill and has the 4 choices between stains with some coloring or icons or something. Show me mocks."
- 1:22 AM: "Stain switcher: A" (A = a tiny tissue tile in the stain's own colours, then the word).
- Not answered: whether it shows on every view. Built as the default the mock recommended: Lobule and Sinusoid only.

## What is built
- A second view pill: `.nb-views.nb-stain` with its own face (`.vp-face`) and a `.seg` (`#stainSeg`), 8 px above the view pill (`TopBar.tsx` StainPill, `Dock.tsx`). It shares the view pill's code, not a copy of its styles:
  the glass blur (its face says `data-glass`, which `glass.css` reads), the sliding choice (`seg-glide.copied.ts` finds every `.seg`), the dock look (`app-10-thumb-dock.css` and `tap-cells.css` name both ids), and every rule that
  steps `.nb-views` aside for a sheet, a case bar or a talk. `shell.css` holds only the stain's own: where it stands, the drop and the arrival.
- Four choices in Show > Stain's order and words (`UI.menus.stain`): Gross, H&E, Trichrome, Reticulin. The same pick as the Show menu (`setStainPick`), so the two always agree.
- Each word has a drop of stain before it (`figure-switch.ts` DROPS, drawn by `StainTile`): a wash from the stain's light colour to its deep one, one highlight, a hairline edge. H&E pink to purple, Trichrome red to blue,
  Reticulin pale pink with a net of four black fibres (his pick "R1 Net", 2 Dec 2:55 AM ET), Gross the empty drop (no stain). His 1:57 AM verdict on the first tiles: "the icons suck, more elegant"; he liked the drop
  ("3 too"), then "let's implement A" (the washed drop). Mocks in project files `mocks/stain-switcher/v2/` and `v3/`. Light colours are the figure's own hexes (`trichrome.ts`), pinned by `tests/stain-pill.test.ts`.
- It appears only once the camera has ARRIVED at the Lobule (his 1:57 AM note 2): store `landed` is cleared the moment another view is asked for and set once the camera has been still two looks and 250 ms in
  (`view-actions.ts` watchLanding). Not during the flight, not on the Sinusoid, Anatomy or Circuit. It eases in with a short rise (`shell.css`, the surface's own 420 ms) and out the same way.
- The Lobule's room leaves the pill's 50 px (`stainSlot`, `room.ts`, in `viewRoom`) from the start of the flight, so the lobule lands in the same room before and after the pill arrives; `--stain-lift` lifts the zoom pill
  and the note over it by a transform that glides. The Sinusoid's room is as it was.
- Not on a screen under 500 px high (a phone held sideways, 390 high): there it would take 50 px of the room, so the pick stays in Show > Stain (`STAIN_PILL_MIN_H`).
- Widths: 381 px on a laptop or iPad, 334 px from 320 to 419 (drop 16, tighter paddings), the words at 12 px under 360, as the view pill's, and under 320 the drops go and the four words stay. Every width is held to the screen's
  less 16 px.
- The dive from the Anatomy into the Lobule: the room now settles with the place (`rig.ts` diveRoomMove, for dives from or to the body), so a lobule room that sits differently from the Anatomy's (the pill moved it 21 px)
  no longer makes the lobule overshoot and creep back.

- 5 Dec 2026: the ring was tried as the app's one wait note ("Preparing the H&E stain…", the lobule's own) instead, then he moved it back (11:25 UTC: "can you move the loading back to the pill ... like at the selector level"):
  the ring on the chosen drop is the stain's loading again, and the centred note is gone. Root cause found meanwhile: the wait is written only by `stepStain`, which does not run while the Lobule is not drawn, so a wait
  left standing when the camera left (a stain asked, the plate not yet in) was never cleared; it showed as the note over the Anatomy. The Lobule now clears it whenever it is not shown (`lobule3d.ts` update).
- The wait ring (his ask, 4 Dec 2026, 11:16 AM ET: "can we add a little loading thing on the stain pill selected one while it's loading? cuz it switches but nothing changes for a bit"; builder's pick of look,
  not yet seen): the chosen drop wears the app's own wait ring (the spinner of the wait cue and the cards, 1.5 px, turning once in 1.1 s) round it, in the button's padding and out of the flow, so the pill never changes
  size. Only while the figure waits for that stain's tissue plate (`stain-wait.ts`, written by `lobule3d.ts` stepStain: a stain asked that nothing on screen shows yet). It fades in 0.15 s after the wait starts (a quick
  stain shows nothing) and fades out as the figure starts to change; the turn pauses as it fades. Reduce Motion: the ring breathes instead of turning (the app's own `pz-spin` rule). Gross never waits. `tests/stain-wait.test.ts`.

- Speed (5 Dec 2026, "why do the stains take a long time to load?"; his Mac Safari ?perf at 53f37c43: picture ready at about 230 ms, fade at about 1150 ms): three roots. (1) The plate's key carried a `|s<stain>`
  suffix that was gone once the strands had changed, so after every switch the same tissue picture was painted, sent and faded a second time (and paint-ahead, which waits for key = goal, never ran); the key now
  names the tissue alone. (2) A new picture went to the GPU one band a frame at the ambient 30 frames a second (about 28 steps, 900 ms); a frame now sends as many bands as fit 4 ms, all bands cut at the start
  (`stepUpload`, `warm.ts`). (3) The other stains are painted ahead once the Lobule rests (`stain-ahead.ts`, two kept on a phone). `?perf` lists each switch's marks and each painting ahead (`stain-timing.ts`).
  Round 3 (his ?perf at 51fc894e: fade done about 760 ms, only the Trichrome ever painted ahead, a 107 to 148 ms frame a switch, one late program): the pictures' lower levels are made in the worker and sent a
  level a step (`mip-chain.ts`; the GPU's own blocking `generateMipmap` was that frame); a stain kept without its strands is painted again with them once the strands wear another stain; the next stain is painted
  250 ms after the last, not after the long rest; ?perf says why a switch found nothing painted; the tap halo's empty geometry has the layout it is filled with (a position of 3, a colour of 4) so its
  program is warmed, not built at the first tap.

## Rule note (docs/HUMANIZED-DESIGN.md section 0)
It is a raised control of four parts, the allowed choice look, with a picture before each word. The ban on a coloured dot before words is about status; the drop is a picture of the stain, picked by him. Words stay, so
colour never carries the choice alone.

## Rejected (not built)
- B, words tinted by the stain; C, tiles with the word on the chosen one only.
