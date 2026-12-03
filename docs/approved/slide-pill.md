# The slide pill's symmetry (Mohammad, 2 Dec 2026): in review, nothing approved yet

Ask: "I still feel the pill is asymmetrical in all axes. Width. Height. Alignment. Amount of space per button etc. Please mock a few to make it better, including mocking transitions." (a mock ask: pictures only, nothing built until he picks).

## What is uneven today (measured on his 4 / 11 iPhone screenshot and the pill's CSS)

- Slots: Back and Exit 28 px, the count 44, Next and the gear 44, so icon centres are 36, 44, 44 and 36 px apart.
- The key zone changes width with every lens; the key's left padding is 14, its right 4.
- The key block is 34 px in a 44 px pill (one line on a Mac, 17 px).
- A Mac's and an upright iPad's pill is a fixed 272 px with buttons that need 254 (the count now takes the difference).

## Rejected

- **Round 1 of the mock** (`/mnt/project-files/mocks/pill-symmetry/`, 2 Dec 2026): "even in your mocks things are spilled outside the pill". Its keys were placed by guessed widths and nothing measured them. Round 2 lays every key out in the browser in Inter and fails on any overflow of a key, word, bar or button against the glass, at every size and 25 frames of every transition. A mock is never sent with an overflow in it.

## Built and pushed (not a look change)

- The key stands from its corner on the pill and the glass takes two steps (to the larger of old and new while the old key fades, then to the new size as the new key fades in): `key-dock.ts stageReach`, `tests/pill-key-fit.test.ts`.
