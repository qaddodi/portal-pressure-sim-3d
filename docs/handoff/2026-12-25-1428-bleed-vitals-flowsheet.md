# bleed vitals flowsheet

Logged: 25 Dec 2026 2:28 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** "For the acute variceal bleed talk I think the data card with vitals suck" (Mohammad). The bleeding slides showed flat portal pressure lines with heart rate and blood pressure in small print, and one slide a dark monitor.
**Fix:** one vital-sign flowsheet on those seven slides that fills a column a step (`docs/approved/vitals-flowsheet.md`). "Before" and banding keep the portal trace. The bleed talk's printed-notes records are re-laid; the notes print one chart a patient.
**To test:** open the Variceal bleed talk and step from the rupture to "What bridges to a TIPS?". `node --test tests/charts-vitals.test.ts`.
