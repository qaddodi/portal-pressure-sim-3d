# From readings: Doppler and TIPS

Mohammad, 9 Dec 2026: "Should we add more features to the fitting from readings? Like what if I have splenic vein, TIPS information, TIPS velocities etc. How can we add those options? Keep everything optional obviously for a better fit." Chose "1. Whole plan, live fit first" on the decision card.

Built:
- One new optional step, Doppler, after Fluid. The portal vein velocity moved into it from the Fluid step. Rows: portal vein, splenic vein, hepatic artery peak systolic and end-diastolic, then "TIPS" (Unknown, No, Yes), stent diameter, and the stent's middle, portal end and hepatic end velocities.
- A TIPS and its diameter are facts the search is told, never readings and never a lesion it guesses. The stent rows are always on the step and stand dimmed until the answer is Yes, so the step never changes size.
- Readings are means over a few breaths, allowed error 20% (artery 25%). The stent middle counts in full. The stent ends and the artery are soft: they add at most two allowed errors' worth to the misfit but their gap is shown, in grey, with "the model cannot reach this reading, so it counts for less in the fit". Reasons (model facts, checked in node on 9 Dec): the model holds a stent's three points within a few percent of each other, and the artery follows the buffer response setting, which the fit sets itself when an artery velocity is entered.
- With a TIPS entered only stent patients are ranked. The shipped grid holds the starting stent patients at 8, 10 and 12 mm (10 Dec, his pick from the re-audit), so those diameters, or no diameter, rank at once and then refine. Any other diameter runs its own thirty or so starting patients on the model first, and the screen says it is fitting. A stent diameter not entered is searched from 6 to 12 mm.
- Hepatofugal portal flow (a negative PV velocity) lets the fit open a spontaneous splenorenal shunt (10 Dec, his pick from the re-audit), the shunt the model's own reversed-flow patient carries. It is searched only then, costs as much as a lesion, and shows on the card as a setting, "Spontaneous splenorenal shunt: open".
- Open as patient keeps the stent and the buffer response; the patient's name ends "with TIPS".
- 11 Dec 2026 (his pick A of the From readings mocks): the TIPS question and the stent diameter moved to the new first step, "What do you already know for sure?" (docs/approved/from-readings-entry.md). The stent velocities stay here, dimmed until that step says Yes.

Not built, on purpose: right and left portal branch velocity (the model reads high at the stent end), SMV, a calculator of any kind.
Engine: hales-engine test/inverse-doppler-tips.mjs. App: tests/from-readings-doppler.test.ts.
