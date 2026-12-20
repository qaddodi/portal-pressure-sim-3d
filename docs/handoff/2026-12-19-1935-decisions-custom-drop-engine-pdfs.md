# Two rulings recorded: custom decks drop silently; engine keeps its PDFs

Logged: 19 Dec 2026 7:35 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** two open review items (J-4 warning in the notes preview, M-15 engine PDFs) had no recorded answer, so a later thread could reopen them.
**Fix:** his 20 Dec answers are in docs/decisions.md: custom-deck print drops silently, no warning; the engine repo keeps its literature PDFs. Docs only.
**To test:** `node --test tests/docs-exist.test.ts`.
