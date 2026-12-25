# psvd slides own patient

Logged: 23 Dec 2026 9:05 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** in Presinusoidal portal hypertension, three PSVD slides (EGD screening, the diagnostic score, the management) showed another patient: spleen stiffness 17.4 kPa and platelets 248K.
The score slide said 17.4 is above 40 kPa, and the endoscopy path lit "No endoscopy" beside a sentence that asks for EGD.
**Fix:** the three slides had no patient of their own and kept the one before. The NRH slide put in before them on 18 Dec (7a5ddd29) gave them its patient, and the number record was then remade from it, so
no test saw it. Each now names the PSVD patient (`preset: "psvd"`): spleen stiffness 70.9 kPa, platelets 58K, "Endoscopy at diagnosis". No word changed. Every talk was checked: no other slide has the fault,
and `tests/talk-opening-patient.test.ts` now fails when an added slide hands its patient on.
**To test:** open Presinusoidal portal hypertension at "In PSVD, do the stiffness rules spare the endoscopy?" and step through the next two slides; or `node --test tests/talk-opening-patient.test.ts`.
