# Trials pane fit meters (mocks 12 and 44)

Logged: 21 Dec 2026 11:05 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** each trial in Tests > Trials was two text lines, the patient's four facts were two ruled columns, and the fit ("2 of 3 key rules met") was only a sentence.
**Fix:** the facts are one row of four figures; each closest and also-possible trial gets a bar per key rule (one ink layer fades in per rule met; the same pips the words count); Mac shows the three folded groups as three counts, a phone sheet (420 px or less of the pane) keeps them as rows and sets the closest on plates. Pane and sheet only; the slide trial card is another thread's.
**To test:** Tests > Trials on Decompensated cirrhosis: ANSWER and ATTIRE show 2 of 3 bars. `node --test tests/fibro-trials-layout.test.ts`.
