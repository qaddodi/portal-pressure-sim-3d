# three printed figures put back

Logged: 29 Dec 2026 12:25 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** MASLD 6, Two lesions 4 and Ten years "first ascites" printed with no figure: the one-patient-one-value check read a trial mean as this patient's HVPG, read a chart's portal pressure as the HVPG, and compared a time-lapse's day-0 tiles with words that tell its end.
**Fix:** `src/debug/snapshot/readiness.ts` skips a number after "mean of"/"median of" and ends a gradient's words at "portal pressure"; `host-slide.ts` does not run the check on a day-0 picture.

**Test:** `node --test tests/snapshot-readiness.test.ts`. A local print of the three talks had no missing figure.
