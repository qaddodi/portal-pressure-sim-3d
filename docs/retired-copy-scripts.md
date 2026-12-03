# Retired copy and patch scripts (28 Nov 2026)

Mohammad ruled on 28 Nov 2026 (4:22 PM) that the 2D app is no longer the master copy of the words. The files that were copied from it are now this repo's own, and are edited directly.

Gone: every `scripts/copy-*.mjs` (except `copy-placement.mjs`, which copies the approved anatomy round from the project files, not from the 2D app), `copy-guides.py`, `port-decks-hp.mjs`, `port-decks-rw.mjs`, `gen-ui-strings.mjs`, the five `apply-*.mjs` scripts, and the patch tables `source-edits`, `baveno-edits`, `instrument-edits`, `ir-patches`, `doppler-verdict-patch`, `review-28nov-edits`, `notes-tokens-28nov-edits` and `notes-wording-28nov-edits`.
Gone with them: the content-hash constants and `// content hash` lines in the deck files, the `SOURCE.json` hashes of the From-readings copies, and every test that compared a copy with a 2D checkout or read a copy script.

Every patch was already in the files. The lecture export (`npm run export:lectures -- all --notes --dir`) printed the same 533 files before and after.
The headers of the old copies now say "Copied from the 2D app at <commit>. Kept here since 28 Nov 2026: edit this file directly." The `.copied` in a file name only records where it began.

Older pages in `docs/` still name these scripts as history. Where one says "never edit" or "re-copy", this page wins.
Kept: `tests/names-rules.mjs` (the cause-name checker, once `names-edits`), `tests/fixtures/guides-edits.json` (the words the two tester PDFs must carry), and `scripts/play-order.mjs` (joins the 2D rows recorded in the fixtures to a talk by slide id).

## Four more, retired 3 Dec 2026

The 28 Nov retirement missed four learner-text files that still said "generated from the 2D app, do not edit". They are this repo's own now, edited directly, and their scripts need a 2D checkout that is no longer the master, so they are retired:

| File | Words it holds | Old script |
| --- | --- | --- |
| `src/ui/treat/treat.generated.ts` | Treat's drug notes and toasts | `scripts/gen-treat.mjs` |
| `src/ui/action/details.generated.ts` | each vessel's About words | `scripts/gen-details.mjs` |
| `src/ui/action/actions.generated.ts` | the lobule parts' sentences | `scripts/gen-actions.mjs` (and `gen-actions-fresh.mjs`) |
| `src/ui/settings/advanced.generated.ts` | Advanced physiology | `scripts/gen-advanced.mjs` (and `gen-advanced-numbers-3d.mjs`) |

The scripts stay in the repo only as a record. Do not run them: they would overwrite the learner-language fixes made in these files.
