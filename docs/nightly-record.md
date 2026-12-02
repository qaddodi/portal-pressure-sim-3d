# Nightly record

One line a night from `npm run nightly` (node only: the four core checks, then the whole suite). Green means the four checks passed (every talk since 1 Dec: the core twelve and the other thirty) and the full suite had 0 failing. A red night is one thread. Times are Eastern.

**Latest: RED** at 552adb28, 2 Dec 3:21 AM.

| Night | Commit | Result | No size change | Nothing outside its card | Every tube smooth | Nothing asks unprompted | Full suite |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 2 Dec 3:21 AM | 552adb28 | RED | pass | pass | pass | pass | 8 failing of 7306 (33 min) |
| 1 Dec 3:21 AM | ded4d3a1 | RED | pass | pass | pass | pass | 12 failing of 6842 (33 min) |
| 30 Nov 3:17 AM | fe6dc465 | RED | pass | pass | pass | pass | 8 failing of 6865 (30 min) |
| 29 Nov 3:17 AM | 3826d00c | RED | pass | pass | pass | pass | 13 failing of 6805 (30 min) |

## Failing in the latest night (8)

- `tests/card-occ.test.ts:15`  the note rides above the card by `translate` (it glides with the card), its transition names translate and never bottom, and its rect for the figure's names includes the lift
- `tests/card-occ.test.ts:24`  the zoom pill rides above the card as it does above a Tests sheet
- `tests/css-cascade.test.ts:24`  an absolute or fixed element with left and right both set and width auto stretches across: only the listed bars may
- `tests/no-pop.test.ts:17`  (a) hidden, style.display, style.visibility and .remove() only in fade.tsx or the listed files, and the counts only go down
- `tests/no-pop.test.ts:47`  (b) a 3D-owned `display: none` under a state selector has an opacity ease on that class, or is listed
- `tests/no-snap-scene.test.ts:14`  a ternary uniform, opacity or alpha write in src/scene has a named driver (tests/snap-allow.json)
- `tests/source-grep-ratchet.test.ts:15`  the repo stays inside the allowance (tests/source-grep-allow.json only goes down; a listed-nowhere test file has none)
- `tests/webgl-budget.test.ts:20`  only the charts' drawer asks a canvas for a WebGL context, or makes an OffscreenCanvas
