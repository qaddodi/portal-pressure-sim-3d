# Nightly record

One line a night from `npm run nightly` (node only: the four core checks, then the whole suite). Green means the four checks passed (every talk since 1 Dec: the core twelve and the other thirty), the full suite had 0 failing and no test skipped that `tests/may-skip.json` does not allow. A red night is one thread. Times are Eastern.

**Latest: RED** at 4ef0caed, 18 Dec 4:17 AM.

| Night | Commit | Result | No size change | Nothing outside its card | Every tube smooth | Nothing asks unprompted | Full suite | Skips |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 18 Dec 4:17 AM | 4ef0caed | RED | pass | pass | pass | pass | 13 failing of 10833 (98 min) | 1 |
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

## Failing in the latest night (13)

- `tests/b12-presenter.test.ts:100`  the handout fills a slide's line with the model's numbers, prints a dash for one not known, carries the outline, objectives, notes, questions and the quick check
- `tests/budgets-not-inline.test.ts:48`  no test file declares a ceiling inline: every one is in tests/budgets.json, which is frozen
- `tests/controls-effect-f.test.ts:6`  share 6: every button and slider changes what the slide shows (prehepatic, landmark-trials, sites, two-lesions)
- `tests/curve-points.test.ts:70`  every number read off a chart says how it is read, and says what the chart draws
- `tests/notes-blank-gate-red.test.ts:12`  the hard blank gate for the talks above their ceiling (tests/page-blank-ceiling.json)
- `tests/notes-chart-names.test.ts:124`  every name in a printed chart of any talk is one line by its own mark, its leader ends on the mark, and no ring is on the floor
- `tests/notes-journal-suite.ts:37`  L6: no last-page stub: the last page holds half its page or more
- `tests/notes-journal-suite.ts:43`  the hard blank gate: no talk has more Letter pages over the blank limit than its ceiling (tests/page-blank-ceiling.json, a frozen file that only goes down; the talks in BLANK_GATE_RED are judged in tests/notes-blank-gate-red.test.ts)
- `tests/notes-no-repeats.test.ts:45`  no talk's notes say anything twice within a slide
- `tests/rw-talk-words.test.ts:95`  every slide has a line
- `tests/background-step-cap.test.ts:44`  every background job is registered, and every one node can run runs to its end
- `tests/first-open-spikes.test.ts:24`  every first open of a device, a procedure and a view stays inside a frame once the background has made what it makes ahead
- `tests/frame-cost-walk.test.ts:65`  every frame of the walk (background made first) holds every part to its budget or its measured ceiling
