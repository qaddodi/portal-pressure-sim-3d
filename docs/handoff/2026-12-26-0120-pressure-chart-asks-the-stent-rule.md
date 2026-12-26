# pressure chart asks the stent rule

Logged: 26 Dec 2026 1:20 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the server check was red: the new pressure chart printed an HVPG without asking whether a stent is in.
**Fix:** each column asks `hv-flag.ts`: beside a stent it shows the PSG alone, and with a shut hepatic vein no number. Root cause: the chart takes any course but assumed an open liver. No slide shows a different number.
**To test:** `node --test tests/charts-vitals.test.ts tests/hvpg-beside-tips.test.ts`.
