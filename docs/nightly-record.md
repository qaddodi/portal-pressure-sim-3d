# Nightly record

One line a night from `npm run nightly` (node only: the four core checks, then the whole suite). Green means the four checks passed (every talk since 1 Dec: the core twelve and the other thirty), the full suite had 0 failing and no test skipped that `tests/may-skip.json` does not allow. A red night is one thread. Times are Eastern.

**Latest: RED** at ac14a4cb, 17 Dec 4:20 AM.

| Night | Commit | Result | No size change | Nothing outside its card | Every tube smooth | Nothing asks unprompted | Full suite | Skips |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 17 Dec 4:20 AM | ac14a4cb | RED | pass | pass | pass | pass | 26 failing of 10773 (101 min) | 1 |
| 9 Dec 5:51 AM | 81e7106e | RED | pass | pass | pass | pass | 26 failing of 8967 (113 min) | 1 |
| 8 Dec 3:49 AM | cc8184bb | RED | pass | pass | pass | pass | 5 failing of 8702 (61 min) | 1 |
| 7 Dec 4:07 AM | b8be4116 | RED | pass | pass | pass | pass | 21 failing of 8693 (62 min) | 1 |
| 6 Dec 3:37 AM | 399c94d9 | RED | pass | pass | pass | pass | 8 failing of 8674 (40 min) | 1 |
| 5 Dec 3:26 AM | 8fbd9a72 | RED | pass | pass | pass | pass | 10 failing of 8499 (38 min) | 1 |
| 4 Dec 3:44 AM | 0dc23dbe | RED | pass | pass | pass | pass | 8 failing of 8130 (54 min) | 8 (7 UNEXPECTED) |
| 3 Dec 3:27 AM | e42cf185 | RED | pass | pass | pass | pass | 9 failing of 7788 (43 min) | 109 (108 UNEXPECTED) |
| 2 Dec 3:21 AM | 552adb28 | RED | pass | pass | pass | pass | 8 failing of 7306 (33 min) | not recorded |
| 1 Dec 3:21 AM | ded4d3a1 | RED | pass | pass | pass | pass | 12 failing of 6842 (33 min) | not recorded |
| 30 Nov 3:17 AM | fe6dc465 | RED | pass | pass | pass | pass | 8 failing of 6865 (30 min) | not recorded |
| 29 Nov 3:17 AM | 3826d00c | RED | pass | pass | pass | pass | 13 failing of 6805 (30 min) | not recorded |

## Failing in the latest night (20 of 26)

- `tests/anatomy-source.test.ts:12`  every reader of the anatomy gets exactly what it got before (the frozen dump)
- `tests/bigtime.test.ts:117`  the frame, every look and width: words 12 px and over, in the box, readable on the card, a lane for each unit, a line for each event in the window
- `tests/budgets-not-inline.test.ts:48`  no test file declares a ceiling inline: every one is in tests/budgets.json, which is frozen
- `tests/chart-content-in-box.test.ts:78`  no chart sets words over other words, at every device and width
- `tests/charts-baked.test.ts:102`  gate 4: another engine or other words are never served; the live path still works
- `tests/curve-points.test.ts:70`  every number read off a chart says how it is read, and says what the chart draws
- `tests/labels-asked-drawn.test.ts:19`  every station a slide names is drawn, phone and Mac, every slide of every talk
- `tests/learner-words.test.ts:19`  no learner-facing string breaks the word rules (lay words, British spelling, "could not", Pre-emptive, Child-Pugh with a hyphen)
- `tests/liver-shape-own-per-figure.test.ts:50`  every preset: its liver is the shape of its own cirrhosis whichever figure steps first, beside a fully cirrhotic one
- `tests/notes-captions.test.ts:220`  the cover standfirst balances its lines, a bold question head never hyphenates, and the objectives stand in columns by their count (B7)
- `tests/notes-charts.test.ts:32`  every chart card of every slide of every talk prints its own picture on the notes, once, from the card's own numbers
- `tests/notes-journal-suite.ts:32`  L1: a figure and its caption are one unit, never split and never cut off at a column's, a page's or a plate's foot
- `tests/notes-journal-suite.ts:43`  the hard blank gate: no talk has more Letter pages over the blank limit than its ceiling (tests/page-blank-ceiling.json, a frozen file that only goes down; the talks in BLANK_GATE_RED are judged in tests/notes-blank-gate-red.test.ts)
- `tests/notes-no-repeats.test.ts:45`  no talk's notes say anything twice within a slide
- `tests/notes-wrap.test.ts:311`  a plate under a sheet's columns closes them balanced: the region above it is set to a height and its two columns end level
- `tests/notes-wrap.test.ts:600`  charts are figures of the article: numbered in one sequence with the figures, the number under the chart; a slide of many pictures keeps it with its last picture
- `tests/notes-wrap.test.ts:754`  a block whose table cannot stand under level columns opens in the column beside the chart above it: its heading and words there, the table after them across the sheet (review item 32)
- `tests/rest-baked.test.ts:13`  a worker start from the baked rest runs no step of the 40 s, and answers healthyProfile from the bake
- `tests/scene-audit.test.ts:45`  GATE: the full node scene audit has no pop candidate, no stuck ease, no rebuild storm and no frame over the budget
- `tests/snapshot-runner.test.ts:23`  parseArgs: a wrong choice throws a plain sentence
