# addresses offline and paper files

Logged: 24 Dec 2026 11:14 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** from the 25 Dec app review (surface lane), under his go-ahead for work that changes neither looks nor functionality.
F3: after the 23 Dec reshuffle an old `?slide=N&slideId=` link opened a different slide. F6: any unknown query name (a `utm_source` tag) forced the slow compile-everything boot.
F4: 67 query names, six of which fell back to the live gate when unlisted. F11, F13, F14: the notes PDF had no language or date, the paper figure no colour profile, the manifest no `id`.

**Fix:**
- A link that names a moved slide id opens the slide it became (`src/ui/deck/moved-slides.ts`, ids held in `tests/fixtures/slide-ids.json`; after a cut or move run `node scripts/slide-ids.mjs`). The app writes `?script=&at=`; the old form still opens.
- Every query name is in the flag table, a lint rule (`unknown-flag`) keeps it so, an unlisted name is shut on the released app, and a name the app does not know no longer changes the boot.
- The notes PDF says `en-US` and when it was made. TIFF and PNG carry sRGB. The release manifest now names the identity it already had (the preview already did), so no installed app changes.
- Printed notes (his card pick, 25 Dec, "Date in the page foot"): every foot reads the credit, then "Updated" and the build's date; the PDF's info names him as author.
  Letter renders of `circulation` and `spleen` (the longest title): one line, no page moved.
- Not changed: nothing seen in the app, no deck wording, no engine pin. He chose to leave old links with no "earlier model" note.

**Known limit:** a link with only `?slide=N` and no id cannot be dated, so it still opens by number. Copy link stays `#s=` (his 9 Dec ruling).
`tests/pwa.test.ts` passes (36 of 36) but its process does not exit without `--test-force-exit`, before and after this change.

**To test:** `node --test tests/links-v1.test.ts tests/flag-meanings.test.ts tests/program-warm.test.ts tests/paper-figure.test.ts tests/notes-pdf.test.ts`
