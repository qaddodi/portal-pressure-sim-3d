# The lens key stands beside the slide pill, on every screen (approved by Mohammad, 2 Dec 2026)

Study: the lens key placement page (artifact, project files `mocks/lens-key-placement/`). Mohammad picked **B. Beside the slide pill** with the five root fixes, then **"Yes, the page's picks"** for the words.

## Where it stands

- **Mac, iPad on its side, iPad upright, iPhone upright:** the key stands in the slide pill, left of Back, at the pill's height (or taller on a narrow phone) and on its bottom line.
- **iPhone on its side:** the room left of the pill is the card column's, so the key stands above the pill's buttons, right-aligned with them.
- **One control (Mohammad, 2 Dec, the same evening: "not connected", "the pill should expand to include the lens legend"):** the key draws no surface of its own. The pill's one glass face (`.dk-bar::before`) grows to the left by the key's width (up, on a sideways phone) and eases there on the small step (`--d-small`) while the key's words fade in, and back as they fade out; with reduced motion it reaches for the key as a short reveal over `--d-small` (his "yes, all four", 4 Dec 2026; before, it took the key in at once). One fill, one border, one shadow, no seam (`pillReach`, `--dk-face`). The key speaks at the pill's own type size on one line (clamp 14 to 17 px, the slide count's), with the pill's end rhythm on its left and a button's border on its right.
- A stream lens (Origin, First pass) is still the first row of its data card when that card stands (`keyHomes`, 22 Nov ruling); anywhere else it stands beside the pill like every other key.
- A recording's Stop widens the pill to the left: the key moves with it.

## Its form

The screen decides, never what fits: one line on a wide screen; two short lines (the name and unit over the scale or swatches) beside a phone's or an upright iPad's pill and on a sideways phone's pill (`keyFormOf`). Where a phone's row is narrower than a row of the key, the row wraps (the unit under the name, the swatches in two rows, the bar shorter, never under 2 em) and the key grows taller. It never gives up its name or its unit to fit. The words card keeps room for a key taller than its foot before the card shows (`keyRise`, `--key-rise`), so a card never grows while it stands.

**The bar is a ruler (Mohammad, 23 Dec 2026, "Lecture room: all 4 except the bar under lining the arrows"):** in the one-line form the scale is a 9 em bar (12 took the room of a number beside it on four slides at 1920 x 1080, and Congestion's on an iPad on its side), and every number the free play legend has stands under its place with a tick (Pressure 0, 10, 20, 30, ≥45; Velocity Slow, Normal, Fast). It was a 4 em bar with its two end numbers. The two-line form on a phone and an upright iPad is as it was. `ruledW`, `ruledEnds` (key-dock.ts), `.lb-ruled` (labels.css).

## The pill's width is one number (2 Dec, Mohammad: "the slide pill on iPhone doesn't fit correctly, especially the lens legend")

**Superseded 3 Dec 2026 by option B (docs/approved/slide-pill.md):** the phone's pill is now five even cells, 202 px (36 to 40 px cells), and the key has 14 px of padding to a 1 px hairline; the transitions are one cross-fade and glide, not two steps. The text below is the history.

Root cause: the dock stood the key against a typed pill width of 172 px (the 28 Nov pill, before Exit joined it); the iPhone's pill is drawn at 190 to 191 px (Back and Exit 28 px slots, Next and the gear 44, the count 3.7 em of `--t-lab`, 1 px borders), so the key stood 18 px over Back. Now `phonePillW` (key-dock.ts) is the one width: PresenterBar draws the phone's pill at it (upright and on its side) and the dock stands against it. On a phone the key's room is measured from that pill; on a phone on its side the key may not reach back over the card column (`keyWidthLimit`: the figure's column), so Origin's swatches wrap there.

Where one row of Velocity's words (Slow, Normal, Fast) and a 2 em bar is wider than the pill's row (an iPhone SE, 375 px), the bar takes the row's width and the three words stand under it, at its two ends and its middle (`scaleUnder`, labels.css `data-under`): a third line (a fourth on a 320 px phone), the card keeps room for it (`keyRise`). The words never shrink and are never given up; a 393 px phone and wider keep the one row. `tests/pill-key-fit.test.ts` pins it on every iPhone from 320 to 440 px, upright and on its side, the iPads and the Macs, every lens, both looks and every slide of every talk (the 320 px SE of 2016 too: its row is 91 px, so Velocity's middle word takes a line of its own under the ends).

## One key, one set of words

A slide's key says the free play legend's words, numbers and colours (`legendFor`), in every look:

| Lens | On the key |
|---|---|
| Velocity | "Velocity vs normal", Slow, Normal, Fast (the readings keep cm/s) |
| Flow direction | Physiological, Reversed |
| First pass | "First pass, not ammonia", Raw and Clear as short words |
| Blood origin | SMV, IMV, SV, Systemic, HA (4 Dec: "Sys" spelled out; First pass keeps Sys, its key has no room for the longer word on an iPad on its side: 448 px in 430) |
| Congestion | "mmHg above healthy" |
| Ramps | their end numbers (Pressure 0 to ≥45 mmHg, Change −12, 0, +12) |

## The unit rule

The reading labels drop their unit only where the slide's lens is one whose key names it (`KEY_UNIT`, `unit-rule.ts`); the key always shows it, so the rule never reads where the key stands. Velocity's key says "vs normal", which is not a unit, so its labels keep cm/s.

## Rules the tests pin

`tests/key-fits-card.test.ts` (a nightly core check): every talk, beat, lens a slide can show and screen, in both looks, the key is joined to its pill, whole on the screen, never over the pill, the credit row, the card's edge, any card or the card's words. `tests/key-one-model.test.ts`: the key's words and numbers are the legend's, and it never sheds a word. `tests/labels-key-dock.test.ts`: one place for every key size on each screen.

## What it replaces

The 28 Nov ruling ("the lens key stands in the teaching card", iPhone, TIPS Doppler 5 and 6) tried five forms in order (full words beside the pill in the card's foot, two rows, short names, without its unit, without its name) before a row above the card, and on a 1280 x 720 Mac kept the key in the card's foot padding with 1 px to spare (`CARD_FOOT_GAP_MIN`). Its goal, a key that fits almost always and never floats over the figure, is kept; its means (shedding the unit and name, the ladder) is what the 2 Dec study found at the root of the labels losing their unit. `git show 464e5b81:docs/approved/lens-key.md` has its full text.
