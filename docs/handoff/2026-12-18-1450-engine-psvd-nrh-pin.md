# engine PSVD, NRH and the catheter communication (pin f2c571a)

Logged: 18 Dec 2026 2:50 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** PSVD was schistosomiasis's recipe a little lighter (fibrosis pre 50, sin 2.2): HVPG 3.3 and EUS-PPG 14.5 against the cohort's 5.5 and 16.7 (Santopaolo 2025, PMID 40251984), no NRH patient, and no way to show a vein-to-vein communication in the catheter study.
**Fix:** hales-engine PR 111 (merged, f2c571a), pin moved with `npm run repin`. `params.psvd` and `params.nrh` (0 to 1, top level); the `psvd` patient is psvd 0.7 (plain load now HVPG 5.7, EUS-PPG 17.2; bedside 5.5 and 16.8), new patients `nrh` (psvd 0.03, nrh 0.8: healthy pressures) and `psvd-nrh` (same pressures as psvd). `nrh` moves no pressure or stiffness. `params.catheter.communication` and `.beyond` make `r.measured` invalid (`valid` false, reason `vein-to-vein-communication`, `venogram` 'escapes', no whvp or hvpg) and move nothing else; the fingerprint has `wedgeValid`, `wedgeReason`, `venogram`. Only the psvd patient's numbers moved; every record the pin feeds was made again. Engine note: literature/notes/psvd-nrh-18dec.md in hales-engine (sources, fit, what is not claimed). Not verified: the PSVD patient's hepatic lymph (4.1 mL/min), no source found.
**To test:** `node --test tests/pin-stamps.test.ts`. In the app: pick the PSVD patient and read the EUS-PPG against the HVPG on the NCPH talk's wedge and EUS slides; the Patients list has the NRH patients.
