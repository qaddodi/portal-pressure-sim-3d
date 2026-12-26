# Vital signs card in the bleed talk (Mohammad, 25 Dec 2026)

His words: "For the acute variceal bleed talk I think the data card with vitals suck. Need to make it better and have different card there perhaps. Fix it use your judgement."
Built on his delegation, not yet seen by him. `src/ui/charts/vitals/flowsheet.ts`; a slide asks with `tool: { kind: 'vitals', course, later?, target? }`.

Traits:
1. A bedside flowsheet: one column a step of the bleed (Before, Rupture, Later, 1 unit; then Day 2, Rebleed, Blood, Balloon; his card of 25 Dec, "One unit only", took the "2 units" column out), filling in as the talk goes.
2. Three strips: heart rate (dots and line), blood pressure (a bar from diastolic to systolic, the mean across it), hemoglobin. Every mark carries its number; no axis.
3. Columns and scales are sized for the whole course, so nothing moves as it fills. The step now stands on a soft ground with larger numbers.
4. Hemoglobin by 48 h is a dashed fall to its own column, only once the talk has asked about it (`later`). The 7 to 8 target is shaded on the transfusion slide (`target`).
5. A slide that plays a procedure holds its column back until the figure shows the result, as its words do.
6. It replaces the beat-by-beat pressure trace on the bleeding slides and the dark monitor on "How much blood". The portal monitor on "Large varices" and banding went on 26 Dec (below).
7. In the printed notes each patient has one chart, the fullest ("notes say each thing once"); its plots take any extra height the page gives.

26 Dec, his words: "I hate those data cards. Use the new ones you made but instead of BP show the HVPG or the portal pressure or both or something FHVP and WHVP and HVPG maybe I don't know".
The readings are our pick (`pressures: true`, on "Large varices" and banding), one column a step through Banded:
8. HVPG, then a bar from the free pressure (FHVP) up to the wedged (WHVP) so its length is the HVPG, then portal vein pressure, then heart rate. No blood pressure or hemoglobin there.
9. The Banded column waits until the bands are on in the figure.
   A column with a stent in shows the PSG alone (no HVPG beside a TIPS, `engine/hv-flag.ts`); a shut hepatic vein shows no number. No course has either today.

His second words the same night: "Keep the data card without sliding it out of the way if it just needs to add data to itself and not change to a different data card like the BP Hgb one you made".
10. A card that only adds to itself keeps its place and fills: the flowsheet, the SAAG map, and a card that is the same on both slides. A different card still slides in.
11. At a one-line question the card stays up as the slide before left it (the answer is not on it). A case or a question with choices still takes the screen, as does a phone on its side.
Tests: `tests/charts-vitals.test.ts`, `tests/deck-card-keep.test.ts`.
