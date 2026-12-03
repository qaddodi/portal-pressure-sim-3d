# Nightly record

One line a night from `npm run nightly` (node only: the four core checks, then the whole suite). Green means the four checks passed (every talk since 1 Dec: the core twelve and the other thirty), the full suite had 0 failing and no test skipped that `tests/may-skip.json` does not allow. A red night is one thread. Times are Eastern.

**Latest: RED** at e42cf185, 3 Dec 3:27 AM.

| Night | Commit | Result | No size change | Nothing outside its card | Every tube smooth | Nothing asks unprompted | Full suite | Skips |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 3 Dec 3:27 AM | e42cf185 | RED | pass | pass | pass | pass | 9 failing of 7788 (43 min) | 109 (108 UNEXPECTED) |
| 2 Dec 3:21 AM | 552adb28 | RED | pass | pass | pass | pass | 8 failing of 7306 (33 min) | not recorded |
| 1 Dec 3:21 AM | ded4d3a1 | RED | pass | pass | pass | pass | 12 failing of 6842 (33 min) | not recorded |
| 30 Nov 3:17 AM | fe6dc465 | RED | pass | pass | pass | pass | 8 failing of 6865 (30 min) | not recorded |
| 29 Nov 3:17 AM | 3826d00c | RED | pass | pass | pass | pass | 13 failing of 6805 (30 min) | not recorded |

## Failing in the latest night (9)

- `tests/acronym-first-use.test.ts:39`  every talk spells out BRTO, BATO, PARTO and CARTO at first use: on screen, in the speaker notes and in the say lines
- `tests/ascites-hull.test.ts:109`  budget: layHull median <= 1 ms at 8500 mL, and the arrays are never reallocated
- `tests/cards-always-up.test.ts:28`  the tours carry a pair at hundreds of stops (what the sweep stands for)
- `tests/controls-effect-a.test.ts:13`  every deck with a live control is in one share
- `tests/controls-effect-e.test.ts:6`  share 5: every button and slider changes what the slide shows (shunts, stiffness, ascites, hyperdynamic, tipping)
- `tests/deck-author-guide.test.ts:104`  the facts the guide states are the code's: the deck count, the display and glue tokens, the stain slides
- `tests/histories.test.ts:18`  the files that ship are what the courses play on the engine pinned here
- `tests/micro-step-budget.test.ts:16`  the hepatocyte cell data is built in many short steps, none over the budget
- `tests/tutorial.test.ts:90`  the numbers in tutorial/data.json are what the model gives now

## Skipped in the latest night, and not allowed to (108)

- `tests/card-zoom-sharp.test.ts`  the card zoom lands laid out at its size with no scale, and glides home as a scale; the end leaves nothing  (the swap is off (LAID_ZOOM))
- `tests/fingerprint.test.ts`  with another engine's sin and cos (one ulp on every result) the baked weld plan is still the plan for this network  (no baked weld plan (npm test bakes it))
- `tests/glsl-compile.test.ts`  vessel · double-sided · blended compiles and links in glslang  (glslang is not installed (apt-get install glslang-tools, or brew install glslang): the program compile checks did not run)
- `tests/glsl-compile.test.ts`  vessel (GLOW) · double-sided · blended compiles and links in glslang  (glslang is not installed (apt-get install glslang-tools, or brew install glslang): the program compile checks did not run)
- `tests/glsl-compile.test.ts`  vessel (SHADOW) · double-sided · blended compiles and links in glslang  (glslang is not installed (apt-get install glslang-tools, or brew install glslang): the program compile checks did not run)
- `tests/glsl-compile.test.ts`  vessel (VEIL) · double-sided · blended compiles and links in glslang  (glslang is not installed (apt-get install glslang-tools, or brew install glslang): the program compile checks did not run)
- `tests/glsl-compile.test.ts`  skin (SKIN_COPY) · double-sided · blended compiles and links in glslang  (glslang is not installed (apt-get install glslang-tools, or brew install glslang): the program compile checks did not run)
- `tests/glsl-compile.test.ts`  skin (SKIN_COPY) · double-sided · blended #2 compiles and links in glslang  (glslang is not installed (apt-get install glslang-tools, or brew install glslang): the program compile checks did not run)
- `tests/glsl-compile.test.ts`  skin (SKIN_COPY) · double-sided · blended #3 compiles and links in glslang  (glslang is not installed (apt-get install glslang-tools, or brew install glslang): the program compile checks did not run)
- `tests/glsl-compile.test.ts`  skin (SKIN_COPY, GLOW) · double-sided · blended compiles and links in glslang  (glslang is not installed (apt-get install glslang-tools, or brew install glslang): the program compile checks did not run)
- `tests/glsl-compile.test.ts`  suture:REX:1 · blended compiles and links in glslang  (glslang is not installed (apt-get install glslang-tools, or brew install glslang): the program compile checks did not run)
- `tests/glsl-compile.test.ts`  ink (INK_EDGE) · back faces · blended compiles and links in glslang  (glslang is not installed (apt-get install glslang-tools, or brew install glslang): the program compile checks did not run)
- `tests/glsl-compile.test.ts`  organ wash · blended compiles and links in glslang  (glslang is not installed (apt-get install glslang-tools, or brew install glslang): the program compile checks did not run)
- `tests/glsl-compile.test.ts`  gut-depth · blended compiles and links in glslang  (glslang is not installed (apt-get install glslang-tools, or brew install glslang): the program compile checks did not run)
- `tests/glsl-compile.test.ts`  cel ink (INK_EDGE) · back faces · blended compiles and links in glslang  (glslang is not installed (apt-get install glslang-tools, or brew install glslang): the program compile checks did not run)
- `tests/glsl-compile.test.ts`  cel toon · blended compiles and links in glslang  (glslang is not installed (apt-get install glslang-tools, or brew install glslang): the program compile checks did not run)
- `tests/glsl-compile.test.ts`  cel toon · blended #2 compiles and links in glslang  (glslang is not installed (apt-get install glslang-tools, or brew install glslang): the program compile checks did not run)
- `tests/glsl-compile.test.ts`  ink (INK_EDGE, INK_SEAT) · back faces · blended compiles and links in glslang  (glslang is not installed (apt-get install glslang-tools, or brew install glslang): the program compile checks did not run)
- `tests/glsl-compile.test.ts`  organ wash (VERTEX_INK) · blended compiles and links in glslang  (glslang is not installed (apt-get install glslang-tools, or brew install glslang): the program compile checks did not run)
- `tests/glsl-compile.test.ts`  cel ink (INK_EDGE) · back faces · blended #2 compiles and links in glslang  (glslang is not installed (apt-get install glslang-tools, or brew install glslang): the program compile checks did not run)
