# ten years encephalopathy numbers

Logged: 23 Dec 2026 11:56 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** three slides said something their own figure shows is wrong. Ten years 23 and 25 said every treatment lowered the portal pressure, and after banding his HVPG goes from 15.2 to 16.0 mmHg. Encephalopathy 6 said portal flow "comes to a standstill" at −5 cm/s, which is reversed flow.
**Fix:** his card, "Correct these three now". Carvedilol and the TIPS are named as what lowered the pressure; the portal flow is "slow and reversed". The same claim is corrected in the speaker notes, the spoken line and the printed lines of those slides.
Root cause: an effect typed in words was never compared with the model's state. A new case in `tests/words-match-model.test.ts` does that for these sentences on the cards, the spoken lines and the printed lines. The printed page plans do not move.
**To test:** One patient, ten years, slides 23 and 25; Encephalopathy and shunting, slide 6; or `node --test tests/words-match-model.test.ts`.
