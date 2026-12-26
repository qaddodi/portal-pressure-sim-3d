# question card under the controls

Logged: 26 Dec 2026 1:01 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** with "Teaching card on top" on, the short question screen that now keeps the data card had the slide controls lying over the word "Question".
**Fix:** that card starts its words under the controls. Root cause: a question card had never stood at the head with a data card below it, so only the teaching card made room for the controls.
**To test:** turn on Teaching card on top, open the variceal bleed talk and go to "Has the hemoglobin fallen yet?" (or `node --test tests/pill-room-one-number.test.ts`).
