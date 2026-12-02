# The lens key stands beside the slide pill, on every screen (approved by Mohammad, 2 Dec 2026)

Study: the lens key placement page (artifact, project files `mocks/lens-key-placement/`). Mohammad picked **B. Beside the slide pill** with the five root fixes, then **"Yes, the page's picks"** for the words.

## Where it stands

- **Mac, iPad on its side, iPad upright, iPhone upright:** the key's right edge is the slide pill's left edge; it is the pill's height (or taller) and shares its bottom. The two are one glass island: the key's right corners and the pill's left corners are square, and the pill's own edge is the hairline between them (`labels.css` `.lb-key-wrap[data-at="beside-pill"]`, `deck-ui.css` `.dk-bar[data-keyed="side"]`).
- **iPhone on its side:** the room left of the pill is the card column's, so the key stands on top of the pill, right-aligned, joined to its top edge (`data-keyed="top"`).
- A stream lens (Origin, First pass) is still the first row of its data card when that card stands (`keyHomes`, 22 Nov ruling); anywhere else it stands beside the pill like every other key.
- A recording's Stop widens the pill to the left: the key moves with it.

## Its form

The screen decides, never what fits: one line on a wide screen; two short lines (the name and unit over the scale or swatches) beside a phone's or an upright iPad's pill and on a sideways phone's pill (`keyFormOf`). Where a phone's row is narrower than a row of the key, the row wraps (the unit under the name, the swatches in two rows, the bar shorter, never under 2 em) and the key grows taller. It never gives up its name or its unit to fit. The words card keeps room for a key taller than its foot before the card shows (`keyRise`, `--key-rise`), so a card never grows while it stands.

## One key, one set of words

A slide's key says the free play legend's words, numbers and colours (`legendFor`), in every look:

| Lens | On the key |
|---|---|
| Velocity | "Velocity vs normal", Slow, Normal, Fast (the readings keep cm/s) |
| Flow direction | Physiological, Reversed |
| First pass | "First pass, not ammonia", Raw and Clear as short words |
| Blood origin | SMV, IMV, SV, Sys, HA |
| Congestion | "mmHg above healthy" |
| Ramps | their end numbers (Pressure 0 to 30 mmHg, Change −12, 0, +12) |

## The unit rule

The reading labels drop their unit only where the slide's lens is one whose key names it (`KEY_UNIT`, `unit-rule.ts`); the key always shows it, so the rule never reads where the key stands. Velocity's key says "vs normal", which is not a unit, so its labels keep cm/s.

## Rules the tests pin

`tests/key-fits-card.test.ts` (a nightly core check): every talk, beat, lens a slide can show and screen, in both looks, the key is joined to its pill, whole on the screen, never over the pill, the credit row, the card's edge, any card or the card's words. `tests/key-one-model.test.ts`: the key's words and numbers are the legend's, and it never sheds a word. `tests/labels-key-dock.test.ts`: one place for every key size on each screen.

## What it replaces

The 28 Nov ruling ("the lens key stands in the teaching card", iPhone, TIPS Doppler 5 and 6) tried five forms in order (full words beside the pill in the card's foot, two rows, short names, without its unit, without its name) before a row above the card, and on a 1280 x 720 Mac kept the key in the card's foot padding with 1 px to spare (`CARD_FOOT_GAP_MIN`). Its goal, a key that fits almost always and never floats over the figure, is kept; its means (shedding the unit and name, the ladder) is what the 2 Dec study found at the root of the labels losing their unit. `git show 464e5b81:docs/approved/lens-key.md` has its full text.
