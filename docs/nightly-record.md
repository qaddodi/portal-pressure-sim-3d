# Nightly record

One line a night from `npm run nightly` (node only: the four core checks, then the whole suite). Green means the four checks passed (every talk since 1 Dec: the core twelve and the other thirty), the full suite had 0 failing and no test skipped that `tests/may-skip.json` does not allow. A red night is one thread. Times are Eastern.

**Latest: RED** at b8be4116, 7 Dec 4:07 AM.

| Night | Commit | Result | No size change | Nothing outside its card | Every tube smooth | Nothing asks unprompted | Full suite | Skips |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 7 Dec 4:07 AM | b8be4116 | RED | pass | pass | pass | pass | 21 failing of 8693 (62 min) | 1 |
| 6 Dec 3:37 AM | 399c94d9 | RED | pass | pass | pass | pass | 8 failing of 8674 (40 min) | 1 |
| 5 Dec 3:26 AM | 8fbd9a72 | RED | pass | pass | pass | pass | 10 failing of 8499 (38 min) | 1 |
| 4 Dec 3:44 AM | 0dc23dbe | RED | pass | pass | pass | pass | 8 failing of 8130 (54 min) | 8 (7 UNEXPECTED) |
| 3 Dec 3:27 AM | e42cf185 | RED | pass | pass | pass | pass | 9 failing of 7788 (43 min) | 109 (108 UNEXPECTED) |
| 2 Dec 3:21 AM | 552adb28 | RED | pass | pass | pass | pass | 8 failing of 7306 (33 min) | not recorded |
| 1 Dec 3:21 AM | ded4d3a1 | RED | pass | pass | pass | pass | 12 failing of 6842 (33 min) | not recorded |
| 30 Nov 3:17 AM | fe6dc465 | RED | pass | pass | pass | pass | 8 failing of 6865 (30 min) | not recorded |
| 29 Nov 3:17 AM | 3826d00c | RED | pass | pass | pass | pass | 13 failing of 6805 (30 min) | not recorded |

## Failing in the latest night (20 of 21)

- `tests/ascites-after-tips.test.ts:10`  after a TIPS the portal pressure falls at once and the ascites clears over weeks to months
- `tests/charts-profile.test.ts:22`  the stations and the profile the engine gives: the same eight pressures and gradients the 2D tool reads
- `tests/charts-profile.test.ts:41`  the red blocks stand where the pressure falls by more than 4 mmHg, or on the heart held up past the healthy one
- `tests/clinical-facts.test.ts:101`  every clinical quantity typed on a word surface is in the pinned inventory, and nothing in it has moved (a rule is a fact; the rest is pinned)
- `tests/decks-rw-numbers.test.ts:32`  treatment: the fixture has a state for the outline, every slide and the quick check
- `tests/decks-rw-numbers.test.ts:35`  treatment: every {value} of every line and check reads a number the model has (never a dash, never "…")
- `tests/doppler-portal-phasic.test.ts:40`  a healthy portal vein is phasic, the cirrhotic one (and the slide's patient) flattened to monophasic
- `tests/engine-numbers.test.ts:23`  the slice patient (csph) reads the same numbers through the host as the recorded fingerprint (equal to the 2D app's)
- `tests/histories-ra.test.ts:14`  no course drifts its right atrial pressure: at most 4 mmHg over Day 0, on every day
- `tests/histories.test.ts:19`  the files that ship are what the courses play on the engine pinned here
- `tests/histories.test.ts:76`  Acute portal vein thrombosis: anticoagulation at once, and the clot partly clears under it
- `tests/histories.test.ts:237`  Cardiac cirrhosis: the HVPG is normal throughout, the wedged and free pressures are high, diuretics, then the heart treated and the congestion and the fluid fall
- `tests/lvp-albumin.test.ts:93`  every deck that drains the belly: a "large-volume" tap takes off more than 5 L, and every dose its words give is the rule for the litres the model takes off
- `tests/lvp-albumin.test.ts:116`  Albumin 3 drains the planned 6 L from a belly that holds more, and its words print those litres and that dose
- `tests/prose-tokens.test.ts:123`  every slide's words, notes and question, and every compare button's words, read as sentences in every state they are shown in
- `tests/scene-audit.test.ts:44`  GATE: the full node scene audit has no pop candidate, no stuck ease, no rebuild storm and no frame over the budget
- `tests/session-reload-e2e.test.ts:19`  the session is written, the page is reloaded, and the patient, the settings and History come back
- `tests/slide-state-margins.test.ts:50`  every recorded slide state of every talk stands clear of every line it is coloured by
- `tests/switch-undo-e2e.test.ts:20`  a patient switch is undone: the first session comes back with its History, its change list and its moment
- `tests/treat-changes.test.ts:61`  the Changes list reads the same as the 2D app for every preset and every branch
