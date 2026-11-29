# Nightly record

One line a night from `npm run nightly` (node only: the four core checks, then the whole suite). Green means the four checks of the twelve core talks passed and the full suite had 0 failing. A red night is one thread. Times are Eastern.

**Latest: RED** at 3826d00c, 29 Nov 3:17 AM.

| Night | Commit | Result | No size change | Nothing outside its card | Every tube smooth | Nothing asks unprompted | Full suite |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 29 Nov 3:17 AM | 3826d00c | RED | pass | pass | pass | pass | 13 failing of 6805 (30 min) |

## Failing in the latest night (13)

- `tests/beat-bp-slides.test.ts:14`  a beat monitor whose words give the blood pressure shows it
- `tests/charts-ladder.test.ts:124`  the copied files are what the 2D app gives (the script says so), and the registry marks the chart done
- `tests/charts-stent.test.ts:45`  the trace along the stent is the engine's, written where the 2D picture puts it
- `tests/charts-stent.test.ts:87`  the waist and the loss shares are the 2D app's (copied file)
- `tests/histories.test.ts:94`  TIPS that has narrowed: the TIPS first brings the gradient under 12; months later the stent narrows and it is back over 12 with the fluid, and Doppler picks it up
- `tests/labels-cath.test.ts:16`  the 2D card numbers are the copied ones, and the placing files are the 2D app's (PPS_2D_REPO compares)
- `tests/no-pop.test.ts:35`  (b) a 3D-owned `display: none` under a state selector has an opacity ease on that class, or is listed
- `tests/one-time.test.ts:16`  performance.now, setTimeout and setInterval appear only in src/clock/ (allowance 0)
- `tests/response-rule.test.ts:35`  a slide names the cut its tile applies: "20%" and "12 mmHg" after a bleed or in a decompensated patient, "10%" in primary prophylaxis
- `tests/source-grep-ratchet.test.ts:15`  the repo stays inside the allowance (tests/source-grep-allow.json only goes down; a listed-nowhere test file has none)
- `tests/table-arrows-unchanged.test.ts:63`  07.11: the EVL row's 16.4 to 15.3 is level, not a green "better" against the words
- `tests/timeline-moments.test.ts:81`  every day a baked history headlines carries the model at its end, on its last line, and the restored model reads the day record; what it re-raises keeps the future
- `tests/treat-changes.test.ts:13`  the Changes list reads the same as the 2D app for every preset and every branch
