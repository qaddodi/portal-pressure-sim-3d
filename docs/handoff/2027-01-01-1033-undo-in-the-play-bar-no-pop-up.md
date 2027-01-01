# undo in the play bar no pop up

Logged: 1 Jan 2027 10:33 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** "those notifications are annoying; they appear way too often and they're useless". A note with Undo covered the figure after every change. He picked "A: Undo in the play bar".
**Fix:** Nothing pops up after a change. The play bar has an Undo arrow, greyed until there is something to undo. On an upright phone the row had no room for it, so the jump-ahead icon is gone there and the day ("Day 140", with a small caret) opens the jump menu (our choice, not his ruling). Undo left the jump menu. What an order did is now spoken to screen readers only; why an order did nothing, errors, and the patient-switch and restart notes still show. The change-note module and its test are removed with the feature. The iPhone vessel-card picture in both tester guides is retaken.
**To test:** free play, move a slider or place a TIPS: no pop-up, the arrow lights up and takes it back. On an iPhone tap the day to jump ahead. `node --test tests/treat-orders.test.ts tests/timeline.test.ts`.
