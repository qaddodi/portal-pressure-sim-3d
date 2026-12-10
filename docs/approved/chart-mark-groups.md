# Chart, What to graph: the marks as three group switches

Owner's pick, 10 Dec 2026 ("1. Three group switches (B)"), from the mocks in the project files `chart-legend-toggles-10dec/` (options A, B, C). Picture: `chart-mark-groups-mac-iphone.png` (the mock, iPhone 18 Pro, Pro Max and Mac; not a render of the app).

His report: the old "Medicines and procedures" words and the "From the case" words did not look like they show and hide, as the rest of the list does. Root cause: the marks were tappable words with no tick and no colour, so on and off differed only by a near-grey; a medicine's word was text-2 (to match its bar), almost the off grey text-3, so Diuretics read as hidden while it was drawn. The case labs were plain words by design (no control), set like the buttons beside them.

What is built (`src/ui/bigtime/Chooser.tsx`, `marks.ts`, `bigtime.css`):
- One card, **On the chart**, with "bars and lines" at the right of its head. Under it one row per group that has anything in it, in this order: **Medicines** (bars), **Procedures** (lines), **Disease changes** (lines).
- A row is the tick circle (filled in the text ink with a tick when shown, an empty ring when hidden), the group's name, a small drawing of its mark at the right (a medicine's bar with its start tick, or a change's line), and the names it holds on a line under it in the caption size. Off is the grey of an off measure: name, names and drawing.
- A tap shows or hides the whole group (`useBig.setMarks`). A group reads shown while any of it is drawn. All on by default; Clear all and Show the usual take the marks with them, as before.
- Which group a change line is in (`marksOf`, `MarkLine.group`): an action is a procedure (band, paracentesis, infusions) unless it is a varix ruptured by hand, a hemorrhage, a Valsalva or bleeding stopped (`isDiseaseAction`, held equal to `action-label.ts` by the test). A setting is a procedure when its key is a shunt or stent, a balloon, a splenic procedure, an occlusion (BRTO, coils) or a custom shunt (`isProcKey`); every other setting (cirrhosis, fibrosis, a narrowing, a thrombus, serum albumin, tones, a meal, pregnancy, the heart) is a disease change. "Albumin 2.8 g/dL" is serum albumin, so it is a disease change; an albumin infusion is a procedure.
- The model's own events stay marks on the axis and are in no group.
- **From the case** is one sentence, no list and no control: "Sodium, creatinine, bilirubin, INR and MELD aren't made by the model. When a case gives one, it's drawn as a step on the day the blood was drawn."

Test: `tests/chart-mark-groups.test.ts` (sorting, the action words, setMarks, and a real render of the list through Vite SSR).

Re-audit fixes (10 Dec evening, no look change): an off group row now takes the off ink (its layout rule had set the ink at a higher specificity than the off rule); the row's button keeps its on/off name and points at the names line as its description (`aria-describedby`), so a screen reader hears the medicines; "n graphed" counts the rows shown ticked (a group is one row); Clear all holds for marks that arrive later (`cleared` and `shown` in the store, `markHidden`), and Show the usual puts everything back. Tests: the computed cascade, the count and the clear-all logic in `tests/chart-mark-groups.test.ts`.
