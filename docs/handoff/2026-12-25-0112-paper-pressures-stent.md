# paper pressures stent

Logged: 25 Dec 2026 1:12 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** Server check: the printed TIPS drawing showed pressures in tenths (11.4, 6.5, 7.0 mmHg), against his 14 Dec ruling that printed pressures are whole. The tenths were always there; the new "mmHg" on the middle gate made the test see them.
**Fix:** `src/ui/tests/ir/tips-figure.ts` prints every pressure on paper through `paperOnce` (whole, rounded once from the model's number). The screen is unchanged.
**To test:** `node --test tests/notes-chart-labels.test.ts`; print the TIPS Doppler notes.
