# notes-other-talks-fixes

Logged: 17 Dec 2026 8:19 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** review of the printed notes of the 31 non-core talks found: running-order lines without page numbers (Kidney, Treatment, Varices), "Sources: ..." printed inside answers, "· model" and "no slide shows it / projected by the model" in chart words, "statements 12" for one statement, "meso-/Rex" heading break, speaker words ("question beat", "the figure shows") and stray commas around a formula in prose.
**Fix:** root causes: sections whose key names no slide (treatment, varices) renamed to a slide title; startOf finds joined blocks by every slide; answerHTML splits trailing Sources into their own line; paperWords/paperFoot strip model words on paper; mergeSources singular; CAPS_HYPHEN no-break glue; prose.ts pairs. Findings of all talks: /mnt/project-files/notes-other-talks-17dec/FINDINGS.md.
**To test:** `node --test tests/notes-end.test.ts tests/notes-type.test.ts tests/notes-textbook.test.ts tests/notes-units-articles.test.ts tests/notes-sources.test.ts`; `npm run notes-pages -- --talks kidney --pages 2 --device letter`.
