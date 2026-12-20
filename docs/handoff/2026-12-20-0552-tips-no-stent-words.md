# tips-no-stent-words

Logged: 20 Dec 2026 5:52 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** TIPS comparison 2, "No stent", said all portal blood must cross the sinusoids, while the same state shows 55% of the flow bypassing the liver through collaterals (audit H1, 20 Dec).
**Fix:** the button's words are now "Without TIPS, portal pressure rises. Some blood still bypasses the liver through spontaneous collaterals." (owner-approved wording). Root cause: the button kept the cirrhosis case and switched off only the stent, but its words assumed that also removed the collaterals. A guard in `tests/lecture-export.test.ts` fails when a state with an open bypass carries an all-or-none claim, or "rises" or "falls" against its pair.
**To test:** `node --test tests/lecture-export.test.ts`; on a device, Tips complete slide 2, press No stent.
