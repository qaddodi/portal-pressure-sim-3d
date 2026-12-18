# sinusoid-inlet-framed-tract

Logged: 18 Dec 2026 4:33 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** on the real PSVD patient (engine pin 89b92333c) the Sinusoid's venule drew open: the Poiseuille lumen from the zone resistance barely narrows at the cohort setting.
**Fix:** the inlet is the framed tract's venule from tract-venule.ts (lumen 0.45 of rest at full), so the Lobule and the Sinusoid show the same tract; the nucleus lens that floated in the lumen is gone. Root cause: two separate lumen laws for one vessel.
**To test:** PSVD patient, Sinusoid view: "Narrowed portal venule", a lit narrowing into the sinusoid. Render: /mnt/project-files/psvd-nrh-18dec/build/sinusoid-3d-psvd.png.
