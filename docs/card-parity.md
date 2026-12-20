# Cards: the same as the 2D app on every device (19 Nov 2026)

Owner: "how we see cards on iPhone vs Mac vs iPad vs landscape iPhone should all be the same if not better."
The 2D app's rules are ported as pure functions in `src/ui/layout/card-rules.ts`; `src/ui/layout/plan.ts` places the cards with them.
`tests/card-rules-parity.test.ts` holds the port to `tests/fixtures/card-rules-baseline.json`, which `scripts/gen-parity-2d.mjs --from <2D checkout>` writes
from the 2D modules (devices, card-scale, card-type, card-shuffle) and the 2D stylesheet's own formulas (`--pz-b`, `--pz-cm`, `--pz-cp`, `--pz-cw`),
for the 7 device sizes and 9 more. Run the script again after a 2D card change; `PPS_2D_REPO=<2D checkout at the pin> npm test` checks the fixture against it.

| Screen (2D name) | Layout | Cards |
|---|---|---|
| Mac, iPad on its side (`wide`, `short` under 860 px tall) | floating | words top left, data card UNDER it at the same width (gap 0.6 margin); a pair a little too tall rises into the top margin (≥ 4 px); 2D then shrinks the data blocks, 3D stands the data card beside (nothing shrinks) and, past that, pages the words |
| iPhone upright (`stack`) | stacked | data card on top (8 px), figure between (keeps 30 % of the height, gives way to 22 %), words at the foot above the bar; where the figure and the words need the room the data card comes in closed (a 48 px strip at the top, tap or swipe opens it and the words become the strip) |
| iPad upright (`tab`) | stacked at 70 % width | the same plan |
| iPhone on its side (`short` + sideways) | the wallet | one column centred on the screen, 400 px first, wider (460 … 640) only for a slide that needs the height; the card in front, the other a 48 px strip at the foot |

Type is the 2D roles (`cardScale`): a floating card's words in `body` (17–28 px, scaled by the screen's height), its heading in `title`; a stacked card's
line in `lab` and heading in `val` (×1.45 on iPhone, ×1.39 on iPad), 22 px words on an iPhone on its side. Nothing shrinks to fit: more height comes from a wider
wallet column, then a page.

Back / Next: the 2D pill (back, where you are, next, and the settings), lower right of a wide screen with the talk's title to its left where there is room;
inside the foot of the words card on an iPhone (centred) and an upright iPad (at its right); lower right on an iPhone on its side (without the count).

Where the 3D app still differs, because the owner's rule is that text never shrinks:
- a pair that cannot fit stays stacked and the words page (2D shrinks the data card's blocks);
- on an iPhone on its side the words widen the wallet column, then the title takes one step down (never under 1.4x the words), then the words page (2D shrinks the words);
- the glass is the browser's backdrop blur (same 22 px, 66 % tint), not the 2D app's GPU field.
