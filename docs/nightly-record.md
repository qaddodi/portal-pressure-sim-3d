# Nightly record

One line a night from `npm run nightly` (node only: the four core checks, then the whole suite). Green means the four checks passed (every talk since 1 Dec: the core twelve and the other thirty), the full suite had 0 failing and no test skipped that `tests/may-skip.json` does not allow. A red night is one thread. Times are Eastern.

**Latest: RED** at cc8184bb, 8 Dec 3:49 AM.

| Night | Commit | Result | No size change | Nothing outside its card | Every tube smooth | Nothing asks unprompted | Full suite | Skips |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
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

## Failing in the latest night (5)

- `tests/controls-amend.test.ts:28`  carvedilol/start: None falls short of a response (under 10%), Usual about 15%, Strong 20% or more; the slide's own is Usual, and None and Strong bring their lines
- `tests/learner-words.test.ts:19`  no learner-facing string breaks the word rules (lay words, British spelling, "could not", Pre-emptive, Child-Pugh with a hyphen)
- `tests/patient-traits-named.test.ts:56`  no talk sets a patient trait its words do not name
- `tests/prose-tokens.test.ts:123`  every slide's words, notes and question, and every compare button's words, read as sentences in every state they are shown in
- `tests/tab-names-whole.test.ts:13`  Tests tabs: at every card width the step shows every name whole
