# textbook-notes-budd-chiari

Logged: 22 Dec 2026 10:48 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: approved for the preview by Mohammad, 22 Dec 2026, 10:54 PM Eastern ("Yes bCS to preview"). Pushed, not yet seen.

**Problem:** the printed notes "read like insanely bad"; the background paragraphs are speaker notes put through word swaps.
**Fix:** `src/decks/say/learner/budd-chiari.ts` holds the chapter's own prose, written as a physiology textbook explains (he approved the style on section 1). A learner entry can now hold paragraphs (`¶`), and the case prints before the key line. A learner's `notes` may use a reading token the slide's line already shows.
**To test:** `node scripts/notes-pages.mjs --talks budd-chiari --out <dir>` prints 11 pages (9 before). Run: typecheck, lint, `tests/notes-learner`, `tests/clinical-facts`, `tests/guideline-names`.
Re-recorded: the golden page plan and the real-page blank record (20 holes, under its ceiling of 24), and the last page's share in `LAST_FILL_NOW` (30% to 16%: the longer text ends on an eleventh page that is mostly empty). Every Letter page rule passes for this talk; the other talks' words did not change.
`tests/notes-charts` now lets a section written for the reader print its case before its key line. Five sentences that said a thing twice were reworded or cut after he read the pages (sections 1, 2 and 7), with no fact changed.
Run: every `tests/notes-*.test.ts` file; the Letter page rules on this talk only.
**Open:** the physiology added to sections 2 to 10 (sources in each section's last line) can still be struck by Mohammad.
