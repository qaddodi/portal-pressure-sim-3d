# textbook-notes-budd-chiari

Logged: 22 Dec 2026 10:48 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed to `claude/project-thread-daj16n` only. DO NOT merge into the integration branch until Mohammad says so (his card on the preview is open).

**Problem:** the printed notes "read like insanely bad"; the background paragraphs are speaker notes put through word swaps.
**Fix:** `src/decks/say/learner/budd-chiari.ts` holds the chapter's own prose, written as a physiology textbook explains (he approved the style on section 1). A learner entry can now hold paragraphs (`¶`), and the case prints before the key line. A learner's `notes` may use a reading token the slide's line already shows.
**To test:** `node scripts/notes-pages.mjs --talks budd-chiari --out <dir>` prints 11 pages (9 before). Run: typecheck, lint, `tests/notes-learner`, `tests/clinical-facts`, `tests/guideline-names`.
**Not run yet, needed before a merge:** the golden page plan, the real-page blank record, `tests/notes-journal-letter.test.ts` and the other `tests/notes-*` files. The physiology added to sections 2 to 10 waits for his accept or strike.
