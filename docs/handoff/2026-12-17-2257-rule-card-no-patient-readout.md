# Rule cards print no stray patient; HE index wording

Logged: 18 Dec 2026. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** Stiffness 15 (a rule list) printed case 1's LSM 12.4 under the heart-failure case; Encephalopathy 8 said less blood bypasses the liver while the index read 0.45 then 0.49.
**Fix:** a rule card with no case of its own, on a state the slide before did not show, prints no readings; the embolization note says the risk index is a little above its value just after the plug because the risen pressure drives the remaining collaterals.
**To test:** `node --test tests/notes-readouts.test.ts`.
