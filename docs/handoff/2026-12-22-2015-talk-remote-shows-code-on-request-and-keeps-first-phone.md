# talk remote shows code on request and keeps first phone

Logged: 22 Dec 2026 8:15 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the talk code sat on the title slide of every talk on a computer, and a second phone that scanned it took over once the first had been silent 8 s. His card, 22 Dec: "Code on request, lock first phone".
**Fix:** the title slide has a button, Run from iPhone or iPad (R also works), that shows and hides the code. The first phone keeps the talk until the computer's page is reloaded, and any other phone is told so. The root cause was that the host freed its seat after a quiet spell.
**To test:** open a talk on a computer, press the button, join with one phone, scan the same code with a second. Reload the computer to hand it over. `node --test tests/remote-lecture.test.ts`.
