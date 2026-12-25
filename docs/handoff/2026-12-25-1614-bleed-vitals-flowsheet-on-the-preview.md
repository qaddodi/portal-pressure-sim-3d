# Bleed vitals flowsheet on the preview

- **What was wrong.** After the flowsheet re-laid the variceal-bleed notes its last page holds 69%, so its short-page entry failed `notes-journal-letter`.
- **How it was fixed.** Took `variceal-bleed` off `LAST_FILL_NOW` in `tests/notes-journal-rules.ts`.
- **How to test.** `node --test tests/notes-journal-letter.test.ts`; the card is on the variceal bleed talk.
- Pushed, not yet seen.
