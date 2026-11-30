# Nightly record

One line a night from `npm run nightly` (node only: the four core checks, then the whole suite). Green means the four checks of the twelve core talks passed and the full suite had 0 failing. A red night is one thread. Times are Eastern.

**Latest: RED** at fe6dc465, 30 Nov 3:17 AM.

| Night | Commit | Result | No size change | Nothing outside its card | Every tube smooth | Nothing asks unprompted | Full suite |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 30 Nov 3:17 AM | fe6dc465 | RED | pass | pass | pass | pass | 8 failing of 6865 (30 min) |
| 29 Nov 3:17 AM | 3826d00c | RED | pass | pass | pass | pass | 13 failing of 6805 (30 min) |

## Failing in the latest night (8)

- `tests/controls-effect-g.test.ts:6`  share 7: every button and slider changes what the slide shows (where-resistance, treatment, circuit, gastric-varices)
- `tests/device-presence.test.ts:146`  raw `.visible =` writes under src/scene only go down (scripts/visible-allowance.json; node scripts/visible-ratchet.mjs --update lowers it)
- `tests/lobule-ease-no-rebuild.test.ts:16`  an eased patient change builds the tiles once, and no frame of it takes more than a few ms of building
- `tests/no-pop.test.ts:17`  (a) hidden, style.display, style.visibility and .remove() only in fade.tsx or the listed files, and the counts only go down
- `tests/no-snap-scene.test.ts:14`  a ternary uniform, opacity or alpha write in src/scene has a named driver (tests/snap-allow.json)
- `tests/numbers-shown.test.ts:24`  every reading a slide's title or line cites from its own state is shown with it, but for the listed slides
- `tests/response-rule.test.ts:35`  a slide names the cut its tile applies: "20%" and "12 mmHg" after a bleed or in a decompensated patient, "10%" in primary prophylaxis
- `tests/source-grep-ratchet.test.ts:15`  the repo stays inside the allowance (tests/source-grep-allow.json only goes down; a listed-nowhere test file has none)
