# Nightly record

One line a night from `npm run nightly` (node only: the four core checks, then the whole suite). Green means the four checks passed (every talk since 1 Dec: the core twelve and the other thirty), the full suite had 0 failing and no test skipped that `tests/may-skip.json` does not allow. A red night is one thread. Times are Eastern.

**Latest: RED** at 81e7106e, 9 Dec 5:51 AM.

| Night | Commit | Result | No size change | Nothing outside its card | Every tube smooth | Nothing asks unprompted | Full suite | Skips |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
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

- `tests/compare-words-name-own.test.ts:22`  a button that swaps the treatment the slide's words name brings its own words
- `tests/controls-effect-c.test.ts:6`  share 3: every button and slider changes what the slide shows (tips-complete, lobule)
- `tests/css-layers.test.ts:38`  every stylesheet puts all its rules in one layer, as its first and last line (an unlayered rule would beat every layered one)
- `tests/css-layers.test.ts:57`  the layers come in the order a person would ask: tokens, base, shell, components, humanized, numbers, reduce, a11y (the later wins; for !important the earlier)
- `tests/deck-author.test.ts:12`  every built-in deck, written out as your own, plays as the same slides with nothing left out
- `tests/deck-card-fields.test.ts:32`  every field of every slide of every deck is classified: none can be dropped quietly
- `tests/deck-readiness.test.ts:30`  every field of every slide is one the app has a home for
- `tests/doppler-hv-waves.test.ts:71`  a hepatic vein slide replays its patient with its waves: the same pattern as the live record, the four waves named on the healthy one
- `tests/edge-words.test.ts:6`  E-13: a link and a restored session name the slide by id, which still opens it after the talk is edited
- `tests/engine-numbers.test.ts:23`  the slice patient (csph) reads the same numbers through the host as the recorded fingerprint (equal to the 2D app's)
- `tests/histories.test.ts:19`  the files that ship are what the courses play on the engine pinned here
- `tests/instrument-cards.test.ts:19`  R5: every slide whose card is tiles alone is on KEEP_TILES or PENDING, with a reason, and each listed slide is still on tiles
- `tests/junction-ends.test.ts:39`  every junction node is drawn at its table share along its host (the host's pieces chained)
- `tests/notes-live-numbers.test.ts:49`  a note holds no hand-typed model number: a quantity is a token, a threshold, or listed with its reason
- `tests/notes-no-repeats.test.ts:45`  no talk's notes say anything twice within a slide
- `tests/organ-map-keep.test.ts:82`  the real figure: the key of the organ layers stands still at rest while the engine ticks, and moves when the patient changes
- `tests/press-not-queued.test.ts:17`  a press is answered by the live engine while the answer worked out ahead is still queued, for every model-moving compare button of every deck
- `tests/scalex-no-shadow.test.ts:19`  a line is found by its transform-origin: any 1px-wide rule scaled from the left is on the list
- `tests/scene-audit.test.ts:44`  GATE: the full node scene audit has no pop candidate, no stuck ease, no rebuild storm and no frame over the budget
- `tests/shelved-switches.test.ts:35`  no always-off switch is kept without a date
