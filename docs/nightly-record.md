# Nightly record

One line a night from `npm run nightly` (node only: the four core checks, then the whole suite). Green means the four checks passed (every talk since 1 Dec: the core twelve and the other thirty), the full suite had 0 failing and no test skipped that `tests/may-skip.json` does not allow. A red night is one thread. Times are Eastern.

**Latest: RED** at 399c94d9, 6 Dec 3:37 AM.

| Night | Commit | Result | No size change | Nothing outside its card | Every tube smooth | Nothing asks unprompted | Full suite | Skips |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 6 Dec 3:37 AM | 399c94d9 | RED | pass | pass | pass | pass | 8 failing of 8674 (40 min) | 1 |
| 5 Dec 3:26 AM | 8fbd9a72 | RED | pass | pass | pass | pass | 10 failing of 8499 (38 min) | 1 |
| 4 Dec 3:44 AM | 0dc23dbe | RED | pass | pass | pass | pass | 8 failing of 8130 (54 min) | 8 (7 UNEXPECTED) |
| 3 Dec 3:27 AM | e42cf185 | RED | pass | pass | pass | pass | 9 failing of 7788 (43 min) | 109 (108 UNEXPECTED) |
| 2 Dec 3:21 AM | 552adb28 | RED | pass | pass | pass | pass | 8 failing of 7306 (33 min) | not recorded |
| 1 Dec 3:21 AM | ded4d3a1 | RED | pass | pass | pass | pass | 12 failing of 6842 (33 min) | not recorded |
| 30 Nov 3:17 AM | fe6dc465 | RED | pass | pass | pass | pass | 8 failing of 6865 (30 min) | not recorded |
| 29 Nov 3:17 AM | 3826d00c | RED | pass | pass | pass | pass | 13 failing of 6805 (30 min) | not recorded |

## Failing in the latest night (8)

- `tests/boot-entry.test.ts:139`  the boot entry stays within its file budget (what a normal load parses and runs before the first picture)
- `tests/doppler-hv-waves.test.ts:71`  a hepatic vein slide replays its patient with its waves: the same pattern as the live record, the four waves named on the healthy one
- `tests/doppler-wave-letters.test.ts:83`  on a hepatic vein slide the letters a, S, v, D never touch, at every card width
- `tests/from-readings.test.ts:34`  the search on the page (no worker) leads each textbook case with its own lesion
- `tests/learner-words.test.ts:19`  no learner-facing string breaks the word rules (lay words, British spelling, "could not", Pre-emptive, Child-Pugh with a hyphen)
- `tests/skin-parts.test.ts:47`  G1: the mesh drawn at a patient is the union of the arms that are there: every part stands within a pixel (p95) and two (max, three at the cava until the unequal swells are projected) of the live union, at 700 px a unit
- `tests/slide-state-margins.test.ts:50`  every recorded slide state of every talk stands clear of every line it is coloured by
- `tests/table-arrows-unchanged.test.ts:67`  07.11: the EVL row, 10 months on EVL alone, is level against the bleed, not a green "better" against the words ("the HVPG stays high")
