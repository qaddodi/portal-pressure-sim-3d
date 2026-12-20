# Cards: the same on every device (19 Nov 2026)

Owner: "how we see cards on iPhone vs Mac vs iPad vs landscape iPhone should all be the same if not better."
The card rules are pure functions in `src/ui/layout/card-rules.ts`; `src/ui/layout/plan.ts` places the cards with them.
`tests/card-rules-parity.test.ts` holds them to `tests/fixtures/card-rules-baseline.json`: the devices, card-scale, card-type and card-shuffle rules and the stylesheet's formulas (`--pz-b`, `--pz-cm`, `--pz-cp`, `--pz-cw`),
for the 7 device sizes and 9 more.

| Screen | Layout | Cards |
|---|---|---|
| Mac, iPad on its side (`wide`, `short` under 860 px tall) | floating | words top left, data card UNDER it at the same width (gap 0.6 margin); a pair a little too tall rises into the top margin (≥ 4 px); the data card stands beside (nothing shrinks) and, past that, pages the words |
| iPhone upright (`stack`) | stacked | data card on top (8 px), figure between (keeps 30 % of the height, gives way to 22 %), words at the foot above the bar; where the figure and the words need the room the data card comes in closed (a 48 px strip at the top, tap or swipe opens it and the words become the strip) |
| iPad upright (`tab`) | stacked at 70 % width | the same plan |
| iPhone on its side (`short` + sideways) | the wallet | one column centred on the screen, 400 px first, wider (460 … 640) only for a slide that needs the height; the card in front, the other a 48 px strip at the foot |

Type follows the roles in `cardScale`: a floating card's words in `body` (17–28 px, scaled by the screen's height), its heading in `title`; a stacked card's
line in `lab` and heading in `val` (×1.45 on iPhone, ×1.39 on iPad), 22 px words on an iPhone on its side. Nothing shrinks to fit: more height comes from a wider
wallet column, then a page.

Back / Next: the pill (back, where you are, next, and the settings), lower right of a wide screen with the talk's title to its left where there is room;
inside the foot of the words card on an iPhone (centred) and an upright iPad (at its right); lower right on an iPhone on its side (without the count).

Because the owner's rule is that text never shrinks:
- a pair that cannot fit stays stacked and the words page (the data card's blocks never shrink);
- on an iPhone on its side the words widen the wallet column, then the title takes one step down (never under 1.4x the words), then the words page (the words never shrink);
- the glass is the browser's backdrop blur (same 22 px, 66 % tint), not a GPU field.
