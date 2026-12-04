# Nightly record

One line a night from `npm run nightly` (node only: the four core checks, then the whole suite). Green means the four checks passed (every talk since 1 Dec: the core twelve and the other thirty), the full suite had 0 failing and no test skipped that `tests/may-skip.json` does not allow. A red night is one thread. Times are Eastern.

**Latest: RED** at 0dc23dbe, 4 Dec 3:44 AM.

| Night | Commit | Result | No size change | Nothing outside its card | Every tube smooth | Nothing asks unprompted | Full suite | Skips |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 4 Dec 3:44 AM | 0dc23dbe | RED | pass | pass | pass | pass | 8 failing of 8130 (54 min) | 8 (7 UNEXPECTED) |
| 3 Dec 3:27 AM | e42cf185 | RED | pass | pass | pass | pass | 9 failing of 7788 (43 min) | 109 (108 UNEXPECTED) |
| 2 Dec 3:21 AM | 552adb28 | RED | pass | pass | pass | pass | 8 failing of 7306 (33 min) | not recorded |
| 1 Dec 3:21 AM | ded4d3a1 | RED | pass | pass | pass | pass | 12 failing of 6842 (33 min) | not recorded |
| 30 Nov 3:17 AM | fe6dc465 | RED | pass | pass | pass | pass | 8 failing of 6865 (30 min) | not recorded |
| 29 Nov 3:17 AM | 3826d00c | RED | pass | pass | pass | pass | 13 failing of 6805 (30 min) | not recorded |

## Failing in the latest night (8)

- `tests/debug-rules.test.ts:19`  a clean page has no findings
- `tests/debug-rules.test.ts:76`  wording rules read the words on the cards
- `tests/debug-rules.test.ts:84`  the screen report is plain data with the 2D app's parts, a summary text under 2 KB, and a stable form without times or memory
- `tests/hp-talk-words.test.ts:81`  pregnancy: with red wale marks banding is usually preferred, and the card says why the case takes propranolol (his pick of the six wordings, 4 Dec, which supersedes Q7)
- `tests/notes-no-repeats.test.ts:45`  no talk's notes say anything twice within a slide
- `tests/shape-pin.test.ts:159`  a collateral easing open is BLENDED between key frames of its shape, not rebuilt each frame: a handful of builds for a whole growth, the blend itself is checked against a fresh build in the next test
- `tests/tests-pull-claim.test.ts:25`  a touch-type pointer drag down past Peek (pointerdown, 10 moves, pointerup) closes a sheet at Half in that one pull, marked as pulled shut so it plays no leave of its own
- `tests/tests-pull-claim.test.ts:86`  a drag that starts on a tab (a button) pulls the sheet, and the capture handed to the card does not end it

## Skipped in the latest night, and not allowed to (7)

- `tests/card-zoom-sharp.test.ts`  the card zoom lands laid out at its size with no scale, and glides home as a scale; the end leaves nothing  (the swap is off (LAID_ZOOM))
- `tests/fingerprint.test.ts`  with another engine's sin and cos (one ulp on every result) the baked weld plan is still the plan for this network  (no baked weld plan (npm test bakes it))
- `tests/lobule-drawn-source.test.ts`  what is drawn lies on the network: every sample of the baked weld plan's blood courses is on the matching net course (skipped when the plan is not baked or is for other numbers)  (not baked)
- `tests/lobule-tau-baked.test.ts`  the baked file is what the worker would work out (same inputs, same bytes)  (no baked file (npm run build or node scripts/bake-lobule-tau.mjs))
- `tests/lobule-welds-lazy.test.ts`  a Lobule built on a page asks for nothing and waits; asked, it reads the file, reports how far it came, and lets the preparation go on when the plan is in  (skipped)
- `tests/lobule-welds-lazy.test.ts`  a failed read is not kept: the next ask reads the file again  (skipped)
- `tests/micro-waits-for-welds.test.ts`  the preparation stands down at the Lobule's vessels until the weld plan is in, then goes on and primes  (skipped)
