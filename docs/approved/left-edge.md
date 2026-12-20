# One left edge on wide screens (Mohammad, 4 Dec 2026, review L-18)

**Reference:** mock `mocks/2026-12-04-equation-edge/png/edge-mac.png` and `edge-ipad.png`, option B. His pick: "B Talk takes the 12 px".

## Traits
- On a wide or short screen (Mac, iPad sideways) a talk's left card stands where free play's left column stands: 12 px in (`PANEL_GAP`, `panelBand().left`, plus the safe inset), the same edge as the top bar's mark. Today the talk stands at `margin()`: 37.4 px at 1440 x 900, 30.7 at 1180 x 820.
- The talk's cards keep their width (`cardWidth`) and top (`talkTop`); the pair gap between the words and data cards stays at 0.6 of today's margin (22 px at 1440 x 900), so `pairGap` is decoupled from the new edge.
- Phones and upright iPads keep their own edges (8 px stacked, 10 px sideways).
- Free play does not move.

## Rejected
- A: free play takes the talk's margin (free play panels 25 to 37 px in, figure loses the room).
- Keeping both (the left column jumps 25 px when a talk starts or ends).

## Status
Built (4 Dec 2026): `WIDE_EDGE` and `wideEdge()` in `src/ui/layout/card-rules.ts` are the one source; `PANEL_GAP` reads it, `plan.ts` places the pair at `wideEdge(safe.left)`, and the credit stands under it (`Credit.tsx`). `tests/one-left-edge.test.ts`. Only the cards' x changed (width, top, gap, height as before); the figure's room grew 25 px on the left, so two Mac leaders end 30.1 and 30.4 px off their points (`figure-leads-sweep` bound 30 to 32, the tag-lead cap scales with zoom). Was: touched `card-rules.ts` `margin()` users (`plan.ts` 179 and 347, `pairGap`), and the figure's room beside the card.
