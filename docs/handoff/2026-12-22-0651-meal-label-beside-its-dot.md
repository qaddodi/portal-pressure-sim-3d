# meal label beside its dot

Logged: 22 Dec 2026 6:51 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** printed Circuit talk, "Resistance and flow" chart: "Cirrhosis + meal" sat at the foot of the plot, far from its dot, its leader running through "Healthy".
**Fix:** the copied layout sends a name it has no room for far off, and the one-line pass left any name with a leader where it was. On paper, a name whose leader runs through another name is now set
afresh by its own dot (`plane/lead-end.ts` `clearLeads`); with no clear place it stays. Every chart of every talk was compared: only this one name moved. Its R = 8 line now breaks behind the name.
**To test:** `node --test --test-force-exit tests/charts-plane.test.ts`; printed Circuit talk, sheet 6, Fig. 13.
