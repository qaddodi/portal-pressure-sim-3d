# From readings: what you know for sure, before and after the TIPS, your readings

Mohammad, 11 Dec 2026, on the mocks in the project folder `from-readings-mocks-11dec` (storyboard frames 2, 3, 4 and 6): "Ok just do it". Picked: screen 1 option A (one new first step, ruled rows) and screen 2 option A (the paired grid).

Built (the entry side; the scenario list is its own sheet):
- **A new first step, "What do you already know for sure?"** From imaging and labs, every row optional. Rows are the engine's `FACTS` in its order and under its groups (Portal vein; Hepatic veins and IVC; Other): portal vein, portal flow, right, middle and left hepatic vein, IVC, fed or fasting, TIPS, stent diameter, known shunt, serum albumin. A choice is the one raised control of three parts (surface/button.css `.ui-seg`), **Unknown first and chosen**; Unknown leaves the key out of what the search reads. The stent diameter is dimmed until TIPS is Yes. Under the rows a quiet block: "Held as given: ..." and "Counts against: ..." (the engine's `factsSummary`) and its one line, "A fact makes a lesion costlier. It never removes one." The button always says "Next: pressures" (Unknown is an answer, never a skip).
- The TIPS question moved here from the Doppler step; the serum albumin moved here from the Fluid step and is held as given (the SAAG is still made from it and the ascitic albumin).
- **Pressures.** With TIPS Yes, a two-part switch: "One set of pressures" and "Before and after the TIPS". Before and after is a grid: mmHg, Before TIPS, After TIPS; WHVP, FHVP, HVPG, Portal vein, PPG, IVC, RA. HVPG and PPG are made in each column from the two pressures (gray). Both columns are one session: no time field, no biopsy. The after column is the engine's `*After` readings; the switch is `pair: 1`. Without a TIPS the step is as it was.
- **Your readings** groups what was entered by step, Known for sure first; a tap on a row opens its step. A fact left Unknown is an answer and is not offered to add.
- **Open as patient** opens the engine's `patientFor(f, p, facts)`: for a paired fit, the patient before the TIPS, then its steps (the stent put in), saved with the record (yoursRecord's steps).

Two places differ from the mock, on the app's own rules: the chosen part of a choice is the button system's lifted part in ink, not accent words with an accent edge (tests/chosen-paint.test.ts holds one chosen look per part); the grid's note reads "Gray numbers are made from two others: WHVP − FHVP, portal vein − IVC." (the mock's "the two above them" is not true of PPG, whose IVC is below it).

App: tests/from-readings-facts.test.ts (the flow mounted in node). Until the engine sync the names come through src/ui/readings/engine-facts.ts, which says how to delete it.
