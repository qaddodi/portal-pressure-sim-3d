# From readings: Doppler and TIPS

Mohammad, 9 Dec 2026: "Should we add more features to the fitting from readings? Like what if I have splenic vein, TIPS information, TIPS velocities etc. How can we add those options? Keep everything optional obviously for a better fit." Chose "1. Whole plan, live fit first" on the decision card.

Built:
- One new optional step, Doppler, after Fluid. The portal vein velocity moved into it from the Fluid step. Rows: portal vein, splenic vein, hepatic artery peak systolic and end-diastolic, then "TIPS" (Unknown, No, Yes), stent diameter, and the stent's middle, portal end and hepatic end velocities.
- A TIPS and its diameter are facts the search is told, never readings and never a lesion it guesses. The stent rows are always on the step and stand dimmed until the answer is Yes, so the step never changes size.
- Readings are means over a few breaths, allowed error 20% (artery 25%). The stent middle counts in full. The stent ends and the artery are soft: they add at most two allowed errors' worth to the misfit but their gap is shown, in grey, with "the model cannot reach this reading, so it counts for less in the fit". Reasons (model facts, checked in node on 9 Dec): the model holds a stent's three points within a few percent of each other, and the artery follows the buffer response setting, which the fit sets itself when an artery velocity is entered.
- With a TIPS entered the shipped grid is not used (it holds no stent patient): the fit runs about thirty starting patients on the model, then refines as before. The screen says it is fitting. A stent diameter not entered is searched from 6 to 12 mm.
- Open as patient keeps the stent and the buffer response; the patient's name ends "with TIPS".

Not built, on purpose: right and left portal branch velocity (the model reads high at the stent end), SMV, a calculator of any kind.
Engine: hales-engine test/inverse-doppler-tips.mjs. App: tests/from-readings-doppler.test.ts.
