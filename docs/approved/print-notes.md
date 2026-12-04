# Print notes: run sheet, full notes, Do lines, asked questions (approved by Mohammad, 1 Dec 2026)

Reference: `print-notes-run-sheet.png` (this folder), page 1 of the run sheet mock he approved. In project files: `reviews/2026-12-01-print-notes/mocks/hvpg-run-sheet.pdf`
and `tips-complete-run-sheet.pdf`, the slim full notes `mocks/hvpg-notes-slim.pdf`, and the recommendations `RECS.md` (recs 1 to 4). The built pages are in `built/`.

Code: `src/ui/deck/notes-model.ts` (one notes model: blocks, Do lines, sections, labels), `src/ui/deck/handout.ts` (the page: run sheet, full notes, the control),
`src/decks/say/asked.ts` (the picked questions), `src/ui/deck/presenter-link.ts` viewsOf and `presenter-window.ts` (the Presenter view). Test: `tests/notes-asked.test.ts`.

## His words
- 1 Dec 7:43 AM ET: "Can we rethink the print notes functionality ... Do not implement until I review"
- 1 Dec 8:53 AM ET, on the decision card "Go ahead with the print notes recommendations?": "All recommended (1A 2A 3A 4A)". The option read: "Build the run sheet, Do lines,
  2 or 3 asked questions per talk (picks sent for approval), one notes source, and fix slide 9's question."
  - 1A: run sheet plus full notes, with a two-part control choosing which prints.
  - 2A: I propose two or three questions per talk and he approves the list in one go (sent 1 Dec: `built/asked-picks.md`, 126 picks, three a talk).
- 1 Dec 9:13 AM ET: "approve all questions as long as they pass humanizer". All 126 approved; the human-writer pass reworded 11 of them (two-lesions has two), wording only,
  same question and answer: choose-treatment/a2-fluid, circuit/relation, tipping/antibiotic, gradients/psvd-q, ncph/wedge, outflow/pulse, two-lesions/clot and /varices
  ("thrombus", not "clot"), hyperdynamic/over, cause-treated/year2-lobule, budd-chiari/stent.
  - 3A: the Background trim is later (not built).
  - 4A: HVPG slide 9 asks about "Another patient …", on purpose (the case is a chronic portal vein thrombus; the answer stays as it was).

## Run sheet removed (1 Dec 2026)
- 1 Dec 11:59 AM ET: "for the print notes; forget about the run sheet; who cares." The run sheet and the two-part control (Run sheet / Full notes) are taken out; Print
  notes opens straight on the full notes, which keep the Do lines, the line to say and "Ask the room" (`notes-pdf-layout.md`). The Presenter view reads the same notes model.
- The last commit with the run sheet is b5e6193d (`src/ui/deck/handout.ts` runSheetHTML, the `.r-*` rules and the control in wirePage; `notes-pages.ts` paginateRun; the
  approved mock and picture are kept in this folder and in `reviews/2026-12-01-print-notes/`). The traits below that name the run sheet or the control are history.

## Traits (the spec)
- (History: the run sheet was removed 1 Dec, above.) Print notes opens on the **run sheet**; a raised control of two parts at the top, **Run sheet** and **Full notes**, shows one; Print prints the one showing. A saved file (no
  working buttons) prints both, the run sheet first.
- (History, removed 1 Dec.) Run sheet: one ruled row a slide, under the talk's outline parts; each row has the number, the minute ("Start", "4 min"), the title in the serif, the say line, a **Do** line when
  the slide takes more than one Next, and **Ask** on the two or three picked slides. Hairlines and type only, black on white, the app's two fonts. HVPG prints on 2 Letter pages,
  TIPS complete on 3. A part's heading sits in its first row, so it never stands alone at the foot of a page. "To close" names the quick check and points to the full notes.
  Since 1 Dec (his ask: "the slide print outs should have my copyright", "and me as author"): the author, Mohammad Almeqdadi, MD, under the title; on paper the run sheet
  prints as sheets the notes tab lays out (`notes-pages.ts` paginateRun, one column, each sheet a whole page), each ending with his copyright line and the page number; on screen it flows as before.
- Full notes (laid out on paper as a two-column journal page since 1 Dec: `notes-pdf-layout.md`): the page as it was (cover, On screen, the chart, Say, Background, sources), plus the Do line under the title, "Ask the room" only on the picked slides, and every other
  slide's question with its answer under **Questions you may get** ("After the talk", each with its slide number), before the quick check.
- Do line: read from the slide itself, never written by hand: a case or question card first, the procedure's steps (one Next a step), the HVPG card's own steps, extra views of
  the figure, a time-lapse that plays by itself, the buttons by name (separated by " / "), the slider, the hold button.
- One notes model for the paper and the Presenter view: the Presenter view reads the same say line and question from it (since 1 Dec 2026 it shows only those, Prompter C1:
  docs/approved/presenter-view.md; the Do line, background and sources stay on paper). Labels: "Ask the room", never "Discussion question"; "Questions you may get" for an
  unpicked one. A slide cut into cards shows its slide's notes on each card.
- A talk with no picks (your own script) keeps its question under each slide, as before.

## Differences from the mock (told in the push report)
- The run sheet's rows are the mock's; the Do line also names a procedure's steps (EUS-PPG: "The procedure: one Next a step (4 steps)"), which the mock left out.
- The Do line reads "Case card first, then Next for the slide" (mock: "Case card first; Next shows the slide").
- "Questions you may get" puts "Slide N" on its own small line above the question (mock: inline before it).

## Not built
- Background trim (3A: later).
