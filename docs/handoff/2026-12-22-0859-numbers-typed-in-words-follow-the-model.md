# Numbers typed in the words follow the model

Logged: 22 Dec 2026 8:59 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** a code-only sweep of every number in slide text, cards, checks and notes found three typed model values that no test judged: Carvedilol "Starting" notes said the buttons lower the HVPG about 5%, 15% and 22% (the model gives 2%, 15%, 26% since the gains were re-solved); the bleed talk's last slide said three units raise the portal pressure 14% and the blood pressure 6% (its own chart gives 15% and 4%); the ascites lymph note said 3.6 mL/min for the decompensated liver (the model reads 3.69).
**Fix:** each typed number now follows the model. Root cause: the old guards judged a number only when a reading's unit followed it (mmHg, kPa) or compared a regex with a fixed string, so a percent change or a note value drifted when the engine moved. Two test cases now work them out: `tests/controls-amend.test.ts` from the measured button falls, `tests/curve-points.test.ts` from the baked chart and state.
**To test:** `node --test tests/controls-amend.test.ts tests/curve-points.test.ts`. Same-length edits, so no printed page moves.
