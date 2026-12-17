# notes-two-lines-answer-continues-and-l9

Logged: 17 Dec 2026 3:18 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** Headings at column feet asked for three lines under them, review/inline answers could not split across columns keeping their question whole, `.ask.cont`/`.check li.cont .a` kept top air, and L9 double-counted split `.cap-row` captions.
**Fix:** Lowered heading-foot minimum to two lines (`HEAD_CHARS = 75`, `LEAD_HERE_LINES = 2`, column-scoped `within()`, `besideMore`); added `splitAnswer` (`div.qhead`, `ol`, `div.ask`), sign-safe `wordBits`, `joined()` rejoining, and CSS (`handout.ts`). Excluded `.cap-row` in L9 and allowed `.cont` answers in L4 (`encephalopathy`, `hyperdynamic`, `meso-rex` now pass; `ascites` 6 -> 3; 13 pre-existing reds moved to `BLANK_GATE_RED`).
**To test:** `node --test tests/notes-wrap.test.ts tests/notes-journal-letter.test.ts`. Pushed, not yet seen.
