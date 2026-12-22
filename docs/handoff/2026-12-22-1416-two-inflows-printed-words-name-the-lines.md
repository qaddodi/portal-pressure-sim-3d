# two-inflows-printed-words-name-the-lines

Logged: 22 Dec 2026 2:16 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** `tests/notes-textbook.test.ts` was red on the preview branch: the approved Two inflows sentence ended "40% without it in the model", so the word "model" printed in the notes (owner, 14 Dec: the notes never name the model). No push gate selects that test.
**Fix:** a textbook pair in `src/decks/say/textbook.ts` prints "and 40% without it, as the two lines show." The screen and presenter words are unchanged (his approved text). Root cause: my earlier "in the model" ending was chosen to keep sheet 7 at 13 gaps and I did not run the textbook test. The golden plan and the real-page record are re-measured: 13 gaps, largest 3,365 mm2, as before.
**To test:** `node --test tests/notes-textbook.test.ts tests/notes-real-blank.test.ts`.
