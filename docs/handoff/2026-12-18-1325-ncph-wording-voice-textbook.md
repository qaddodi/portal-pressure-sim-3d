# ncph wording voice textbook

Logged: 18 Dec 2026 1:25 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** my wedge/EUS notes (e1c921353) used "slide" and "as well as", which tests/notes-textbook.test.ts and tests/deck-voice.test.ts refuse; the tract thread had to quarantine both.
**Fix:** the notes are reworded ("the gradient here", "comparable to the gradient's"), and the two quarantine entries are removed. Cause: I ran only the words tests I guessed at; the printed-notes voice rules are deep tests the gate skips.
**To test:** `node --test tests/notes-textbook.test.ts tests/deck-voice.test.ts`.
