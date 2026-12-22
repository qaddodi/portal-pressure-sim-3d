# Day talk: a litre of saline barely moves the HVPG

Logged: 22 Dec 2026. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** `tests/steady-words.test.ts` failed on "day/fluid line hvpg". Since the fluid-response pin (a4a9b90e, 21 Dec) a 1 L saline bolus on the csph patient raises WHVP 3.4 and FHVP 4.2, so the HVPG goes 11.1 to 10.3 (PPG 13.1 to 12.1), while the Day talk said "stays at", "the same amount" and "unchanged". The test was hidden by partial gates. The printed-notes capture of the Day talk also failed ("breath" figure never drawn): a title ending "not the HVPG" lent the next sentence's portal pressure 19.3 to the HVPG in the capture guard.
**Fix:** Mohammad chose "reword to what the model does": line "barely moves, {hvpg@fasting} to {hvpg}", question and answer "similar amounts / barely changes", PPG check the same, summary "barely moves". The breathing line names the HVPG before the portal pressure. Day's golden plan and real-page record re-measured (5 sheets, 12 holes, as before).
**To test:** `node --test tests/steady-words.test.ts tests/notes-real-blank.test.ts tests/snapshot-readiness.test.ts`.
