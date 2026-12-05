# Nightly record

One line a night from `npm run nightly` (node only: the four core checks, then the whole suite). Green means the four checks passed (every talk since 1 Dec: the core twelve and the other thirty), the full suite had 0 failing and no test skipped that `tests/may-skip.json` does not allow. A red night is one thread. Times are Eastern.

**Latest: RED** at 8fbd9a72, 5 Dec 3:26 AM.

| Night | Commit | Result | No size change | Nothing outside its card | Every tube smooth | Nothing asks unprompted | Full suite | Skips |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 5 Dec 3:26 AM | 8fbd9a72 | RED | pass | pass | pass | pass | 10 failing of 8499 (38 min) | 1 |
| 4 Dec 3:44 AM | 0dc23dbe | RED | pass | pass | pass | pass | 8 failing of 8130 (54 min) | 8 (7 UNEXPECTED) |
| 3 Dec 3:27 AM | e42cf185 | RED | pass | pass | pass | pass | 9 failing of 7788 (43 min) | 109 (108 UNEXPECTED) |
| 2 Dec 3:21 AM | 552adb28 | RED | pass | pass | pass | pass | 8 failing of 7306 (33 min) | not recorded |
| 1 Dec 3:21 AM | ded4d3a1 | RED | pass | pass | pass | pass | 12 failing of 6842 (33 min) | not recorded |
| 30 Nov 3:17 AM | fe6dc465 | RED | pass | pass | pass | pass | 8 failing of 6865 (30 min) | not recorded |
| 29 Nov 3:17 AM | 3826d00c | RED | pass | pass | pass | pass | 13 failing of 6805 (30 min) | not recorded |

## Failing in the latest night (10)

- `tests/figure-leads-sweep.test.ts:20`  every numbered step the words name stands on the figure, in view and on no card; every leader runs between seen points, to what it names; no name, number or mark is crossed by one
- `tests/heart-name-beside.test.ts:16`  the heart's name steps off the vessel lines beside the heart, with no other organ between, on every slide, iPhone and Mac
- `tests/labels-asked-drawn.test.ts:45`  Outflow 6 (the right atrium's pressure carried back to the portal vein) draws every name it asks, with no leader across a vein, on every phone size (390 px, his iPhone 18 Pro and Pro Max)
- `tests/labels-everywhere.test.ts:98`  organ names on a vessel line: the count of the approved placement may only go down (a question for Mohammad whether they give way)
- `tests/labels-everywhere.test.ts:127`  a label more than 24 px from the point it names has a leader, on every slide
- `tests/notes-live-numbers.test.ts:49`  a note holds no hand-typed model number: a quantity is a token, a threshold, or listed with its reason
- `tests/scene-audit.test.ts:25`  the scene warms the sewn ends' seam curves in its constructor, so the first frame's update does not pay 32 ms for them (scene-audit "boot")
- `tests/sheet-content-fits.test.ts:129`  no pane clips at the Half stop: it fits, or it keeps its least and scrolls in the card; Half is grown to the minimum within the cap
- `tests/sheet-detents.test.ts:26`  the Tests sheet stands where it is pinned, to the pixel, on every phone and upright iPad, with and without a case bar, for every pane and organ at Peek, Half and Full
- `tests/title-two-lines.test.ts:34`  every title of the 40 talks sets in two lines or fewer at the second size on every screen
