# Two checks for the notes list page

- **What was wrong.** `?notes` added a folder under `src/ui/deck` that `notes-sizes` tried to open as a file, and changed a flag meaning without rebuilding the tables in `docs/debug.md`.
- **How it was fixed.** The test now reads the folder file by file; `npm run debug -- doc` rebuilt the tables.
- **How to test.** `node --test tests/notes-sizes.test.ts tests/debug-doc.test.ts`.
- Pushed, not yet seen.
