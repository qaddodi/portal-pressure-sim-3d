# Vital signs card in the bleed talk (Mohammad, 25 Dec 2026)

His words: "For the acute variceal bleed talk I think the data card with vitals suck. Need to make it better and have different card there perhaps. Fix it use your judgement."
Built on his delegation, not yet seen by him. `src/ui/charts/vitals/flowsheet.ts`; a slide asks with `tool: { kind: 'vitals', course, later?, target? }`.

Traits:
1. A bedside flowsheet: one column a step of the bleed (Before, Rupture, Later, 1 unit; then Day 2, Rebleed, Blood, Balloon; his card of 25 Dec, "One unit only", took the "2 units" column out), filling in as the talk goes.
2. Three strips: heart rate (dots and line), blood pressure (a bar from diastolic to systolic, the mean across it), hemoglobin. Every mark carries its number; no axis.
3. Columns and scales are sized for the whole course, so nothing moves as it fills. The step now stands on a soft ground with larger numbers.
4. Hemoglobin by 48 h is a dashed fall to its own column, only once the talk has asked about it (`later`). The 7 to 8 target is shaded on the transfusion slide (`target`).
5. A slide that plays a procedure holds its column back until the figure shows the result, as its words do.
6. It replaces the beat-by-beat pressure trace on the bleeding slides and the dark monitor on "How much blood". The portal trace stays on "Large varices" and on banding.
7. In the printed notes each patient has one chart, the fullest ("notes say each thing once"); its plots take any extra height the page gives.
Tests: `tests/charts-vitals.test.ts`.
