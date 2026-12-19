# psvd sinusoid nine

Logged: 19 Dec 2026 4:21 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows the newest).
Status: pushed, not yet seen

**Problem:** Mohammad: the PSVD patient's sinusoidal pressure is too high and the liver weeps, when ascites is not common in PSVD. Root cause: the engine's PSVD sinusoidal step (PSVD.sin 12.5, a fit to the cohort's HVPG 5.5 only) put the sinusoid at 15.0 mmHg and the liver's lymph at 4.3 mL/min, 0.23 over capacity (dew drawn, Fluid card over capacity) and above the decompensated patient's 3.7; no paper measures either in PSVD.
**Fix:** engine PR 113 (hales-engine 9035b46) trims PSVD.sin to 9 (his pick on the card): sinusoid 13.6, lymph 3.6, no weeping, HVPG 4.4, LSM 12.0 to 9.5 (Seijo 8.4), EUS-PPG 16.6 unchanged; full engine proof 110 of 110. App: repin to 9035b46, departures, case numbers, histories, tutorial regenerated; the menu snapshot of PSVD (snapshots.copied.js) hand-updated to the new readings (the SMV station is the old gap to the portal vein, 0.6, kept). Sweep and sources: /mnt/project-files/psvd-sinusoid-19dec/findings.md. RA 5.7 left alone (the kidney's 746 mL from the hyperdynamic state).
**To test:** `node --test tests/pin-stamps.test.ts tests/engine-departures.test.ts tests/menu-parity.test.ts`; on a device, load Porto-sinusoidal vascular disorder: HVPG 4.4, LSM 9.5 kPa, no weeping drops on the liver.
