# Varices title no longer types 12 mmHg; clinical-facts back to green

Logged: 19 Dec 2026 5:43 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the neutral title on Varices "Bleeding risk and the HVPG" (12da726) dropped "of about 12 mmHg" from the old title, so the pinned inventory still listed a typed number that is gone, and clinical-facts went red.
**Fix:** the one inventory line "of about | 12 mmHg" for varices.ts is removed (the number is no longer typed; the 12 mmHg line stays in the burst slide's own words through its fact). Both quarantine entries for clinical-facts are deleted.
**To test:** `node --test tests/clinical-facts.test.ts`.
