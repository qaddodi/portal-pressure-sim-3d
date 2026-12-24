# hvpg collateral slides server reds

Logged: 23 Dec 2026 9:27 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** two server reds after the HVPG collateral slides: numbers-shown (their words cite the leaking wedge's readings) and notes-instruments (the leaking wedge's tracing).
**Fix:** the re-wedge slide names the low HVPG as the reading of the slide it was taken on, `{hvpgLeak@wedge-low}`, and a reading named at another slide can be a leaking wedge's (`src/decks/hp/link.ts`).
numbers-shown knows the tracing prints the leaking wedge's readings. The printed notes keep two whole tracings, 5.9 and 16.6; the leaking step between them prints none, so its record is not printed twice.
notes-instruments case 4 timed out because it baked every talk's chart numbers first (8 minutes); with the numbers baked the whole file takes 25 s.
**To test:** `node --test tests/numbers-shown.test.ts tests/notes-instruments.test.ts`; Measuring HVPG and PPG, slide 11 reads "not 5.9 mmHg".
