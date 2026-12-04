# The slide pill (Mohammad, 2 to 3 Dec 2026): option B approved, built 3 Dec

Ask: "I still feel the pill is asymmetrical in all axes. Width. Height. Alignment. Amount of space per button etc. Please mock a few to make it better, including mocking transitions." (a mock ask: pictures only, nothing built until he picks).

## What is uneven today (measured on his 4 / 11 iPhone screenshot and the pill's CSS)

- Slots: Back and Exit 28 px, the count 44, Next and the gear 44, so icon centres are 36, 44, 44 and 36 px apart.
- The key zone changes width with every lens; the key's left padding is 14, its right 4.
- The key block is 34 px in a 44 px pill (one line on a Mac, 17 px).
- A Mac's and an upright iPad's pill is a fixed 272 px with buttons that need 254 (the count now takes the difference).

## Ruled 3 Dec 2026 (after the key-position mock): the key stays beside the pill on an iPhone

His words: **"I want the locks on the iPhone wtf? My iPhone fits fine there is enough space even in your mocks. Just make icons and spacing smaller to fit"** (the lens key, never above the pill on an upright phone: option A of the key-position mock, `/mnt/project-files/mocks/pill-key-position/`, is rejected). His newest word wins over the 44 px cell width: the phone's cells are narrower where the key needs the room, the tap height stays 44 px (each button's box is still 44 x 44).
- Upright iPhone cells: 40 px at 428 pt and wider, 38 at 402, 36 at 393, 35 at 390, 32 at 375, 30 at 320; icons 20 px, the bar icons' size (his pick, 4 Dec 2026, "Yes, all three" on the approved-sizes card, K-20: the 38 to 40 px cells hold it; the 16 px icons are replaced), and 14 px where the cells are under 36 px. Even in every case. A sideways phone keeps 40 (the key stands on its pill there). `key-dock.ts phoneCell`, `phoneIcon`.
- Velocity stands in two lines beside the pill on every iPhone from 375 pt up (320 pt: its words fit, in five lines). Pressure drop and Pressure stand in two.

## Rejected

- **The key above the pill on an upright iPhone** ("I want the locks on the iPhone wtf", 3 Dec 2026). Never build it.

- **Round 1 of the mock** (`/mnt/project-files/mocks/pill-symmetry/`, 2 Dec 2026): "even in your mocks things are spilled outside the pill". Its keys were placed by guessed widths and nothing measured them. Round 2 lays every key out in the browser in Inter and fails on any overflow of a key, word, bar or button against the glass, at every size and 25 frames of every transition. A mock is never sent with an overflow in it.

## Approved: option B, with a guarantee (Mohammad, 3 Dec 2026)

Reference: the mock `/mnt/project-files/mocks/pill-symmetry/` option B, side-by-side picture in `png/`. His words: **"I like B but if you guarantee the above build it"**, the above being: **"I want the pill to feel fluid and never spills and its contents perfectly inside and pop out gracefully transition wise and in ease fade glide transition"**, and **"especially when a new slide comes while the slide transitions, like while it's zooming in"**.

Traits (build exactly these):
- Five even cells: Back, count, Next, gear, Exit. Phone cells 40 px (202 px with the border; the 320 pt and 375 pt phones draw them in to 36 and 38 px, still even, so the key keeps its room), iPad and Mac cells 54 px (272 px).
- One 1 px hairline between the key and the buttons, 14 px of the key's padding on its left (the buttons' own air on its right). The key is centred in the pill's 44 px height. The key's left end keeps 14 px everywhere; an iPad on its side (under 1280 px wide) draws the pill at 262 px (52 px cells) so First pass's line clears the cards.
- Key width is per lens, never a fixed zone.

His later lines, which every transition must keep (3 Dec): **"I don't want an empty lens legend with a big empty area in the pill during transition of slide to slide when another legend needs to appear for next slide"** and **"Or no legend"**: the old key cross-fades into the new while the glass glides between their sizes, and when a slide has no key the glass closes as the key fades. At no frame is there a big blank area of glass.

How it is built: each key is one element for its whole life and fades with its own opacity (a new slide turns a fade round from where it is); the key layer clips each key to the glass behind it (`--kg-w`, `--kg-h`, animated with the glass), so nothing stands outside the glass at any frame; the glass opens slowly at first (the key's fade leads it) and draws back fast and sooner (it leads the key's fade); one clock, CSS transitions only. Proved by `tests/key-glide.test.ts`, which plays every frame (8 ms) of every lens change, enter and exit, each interrupted at nine moments by another change, rapid next / next / back and a key drawn late, on 25 screen sizes: no jump, no key outside the glass, never more than 2 px of glass without a key showing in it, at any frame (the glass reaches the key that is drawn, and a new lens clears the old key's box until the new one is drawn).

Cost of B he accepted (3 Dec): the phone's cells are narrower than 44 px wide (30 to 40 px), 44 px tall.

## Rejected

- **Option C, "a fixed key zone that never changes width"**: "Fixed width sucks" (Mohammad, 3 Dec 2026). Never build a fixed-width key zone.
- Option D (the key above the buttons) was not picked.

## Fixed 3 Dec 2026: the key's own spacing beside an iPhone's pill (his complaint, not a new look)

His words, on his Pro Max at Sites and causes 2: **"Legend lens below the pill looks not good and spacing issues"**. What was wrong: the System key wrapped its swatches as they fell (Shunt alone on a third row), took its whole room with an empty band of about 40 px before the rule, and its three lines stood 13 px over the pill's top, over the card's words. Fix (`key-dock.ts swatchGrid`, `unitOwnLine`, labels.css): the swatches stand in a grid of even columns, the key is as wide as what it shows, and where the name over the grid would take three lines the name is the grid's first cell (System on every iPhone: "System, Portal / Systemic, Shunt", two lines, inside the pill's 44 px). An upright iPad keeps the name over one row. A glass that gets narrower but taller draws back on its width (`glassCloses`). Pill cells, icons, type, padding and the glide are unchanged. `tests/pill-key-fit.test.ts`.

## Built and pushed (not a look change)

- The key stands from its corner on the pill (`keyCorner`, `tests/pill-key-fit.test.ts`).
