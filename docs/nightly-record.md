# Nightly record

One line a night from `npm run nightly` (node only: the four core checks, then the whole suite). Green means the four checks passed (every talk since 1 Dec: the core twelve and the other thirty) and the full suite had 0 failing. A red night is one thread. Times are Eastern.

**Latest: RED** at ded4d3a1, 1 Dec 3:21 AM.

| Night | Commit | Result | No size change | Nothing outside its card | Every tube smooth | Nothing asks unprompted | Full suite |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 Dec 3:21 AM | ded4d3a1 | RED | pass | pass | pass | pass | 12 failing of 6842 (33 min) |
| 30 Nov 3:17 AM | fe6dc465 | RED | pass | pass | pass | pass | 8 failing of 6865 (30 min) |
| 29 Nov 3:17 AM | 3826d00c | RED | pass | pass | pass | pass | 13 failing of 6805 (30 min) |

## Failing in the latest night (12)

- `tests/b11-endo.test.ts:102`  Wall mechanics is built: the stub is gone and its layout, words and rules are the 2D copies
- `tests/b11-panes-2d.test.ts:40`  every pane's view is 2D's .instrument-view with its data-pane, and its switch is 2D's .pressure-switch of .ps-btn, before the view
- `tests/controls-effect-c.test.ts:6`  share 3: every button and slider changes what the slide shows (tips-complete, lobule)
- `tests/css-cascade.test.ts:24`  an absolute or fixed element with left and right both set and width auto stretches across: only the listed bars may
- `tests/labels-everywhere.test.ts:83`  organ names on a vessel line: the count of the approved placement may only go down (a question for Mohammad whether they give way)
- `tests/no-snap-scene.test.ts:14`  a ternary uniform, opacity or alpha write in src/scene has a named driver (tests/snap-allow.json)
- `tests/organ-veil.test.ts:54`  every program that draws a vessel's body takes the veil through the one chunk, the same way; no program of the figure blends the veil
- `tests/smooth-calibre.test.ts:40`  a vein into the cava takes the cava's opacity at its wall and is cut along it; every hepatic and renal vein is wired the same way
- `tests/source-grep-ratchet.test.ts:15`  the repo stays inside the allowance (tests/source-grep-allow.json only goes down; a listed-nowhere test file has none)
- `tests/state-wiring.test.ts:105`  G4: the shell Figure has no write-only key, and none of its keys is a twin of a Blood switch (W2)
- `tests/tiles-2d.test.ts:87`  landmark-trials: every tile of every slide is the 2D app's (name, number, unit, rating word and colour, scale bar, "from" line), on the 2D engine's numbers
- `tests/vessels-opaque.test.ts:36`  a fade zone is an opacity ramp 1 to 0 at the end, the outline fading with it, and the tube keeps its full width (no taper)
