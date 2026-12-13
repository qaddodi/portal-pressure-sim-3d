# Lecture notes on paper (Present > a talk > Print notes)

Since 1 Dec 2026 the printed notes are the learner's, not the speaker's (owner: "those PDF notes are NOT presenter facing, but they're LEARNER facing"): they
are called Lecture notes, carry no minute, no Do line and no sentence telling the speaker what to press, and the run sheet is gone. The Presenter view keeps the speaker's words
(`notes-model.ts` NOTE_WORDS); the paper's are `handout.ts` LEARNER.

Redesigned from first principles on 29 Nov 2026 (owner: "make them perfect and beautiful to print or save as pdf regardless of what slide deck").
Code: `src/ui/deck/handout.ts`. Tests: `tests/notes-print.test.ts` (the page) and `tests/notes-match-slides.test.ts` (the notes against their slides).

## Why it can't go stale

Nothing on the page is stored apart from the talk. Print notes writes the page from the deck the app plays at that moment, and every number is the
model's at that slide (`slideFps`), printed the way the slide's own tile prints it (`tokens.ts` `valueText`: "4.8 L", "80,000/µL", "11.1 mmHg").
Change a slide's words or the engine and the next print shows it. The only hand-written parts are the note and the question for the room, and
three rules hold them to their slide on every talk:

1. A note never says the same sentence twice.
2. A note never types one of the case's readings ("in this case the HVPG is about 12 mmHg"). The case's numbers are braces (`{hvpg}`, `{hvpg@both}`)
   read from the model at print time; a typed number is a threshold, a trial result or a curve point, listed in the test with its reason.
3. Two slides the author wrote never carry the same note. A slide cut into several cards (`SPLIT_PAGES`) is printed as one block, with its note once.

`tests/notes-live-numbers.test.ts` still holds every typed quantity in a note.

## What is on the page

- **Opening:** "Lecture notes", the talk's title, the author, its kind, slide count and minutes, the summary, "By the end you can" and the outline.
- **One block per slide:** the slide number; the kicker and the title as
  the room reads them; an **On screen** panel with exactly what the cards show (the case card in italics, each card's line with its readings in bold,
  the equation, the caution, and the tiles' readings with the key ones in bold); then the slide's key line and the note; on the picked slides a **Question** with the answer under it;
  and the sources the note names, set apart in small type at the foot ("Source: Baveno VIII 4.6" sentences, and the slide's own source line).
- **To close:** the quick check's questions with their answers.
- On paper the full notes are a two-column journal page (1 Dec 2026, approved: `docs/approved/notes-pdf-layout.md`): the number in the title line, the card's line (since 1 Dec, not the say line: notes-pdf-layout.md, No repetitions) under the
  title, a chart filling its column, and only the top of a block kept whole. Any paper size (Letter or A4): the page sets only its margins.
  The notes tab lays the two columns out itself as sheets (`src/ui/deck/notes-pages.ts`), because Safari prints CSS columns as one column. A sheet is the whole page: the tab
  asks for the reader's paper (Letter or A4) with no margin, so no browser prints its own header or footer, and the sheet draws its margins, running head and foot; iOS, which
  ignores page rules, gets a smaller sheet. Every sheet ends with the copyright line (words.ts CREDIT) and the page
  number, and both title blocks name the author (words.ts AUTHOR). Black ink on white; the On screen panel keeps its
  faint fill when printed.
- Type is the app's own: Fraunces for the title and slide titles, Inter for everything else, loaded from the app's `fonts/` folder.

On screen (the tab that opens) the page is one readable column with a "Print or save as PDF" button; the button is not on the paper.

## The say line

Every slide of every talk has a "say this" line (`src/decks/say/core.ts` for the core twelve, `more.ts` for More talks): one to three spoken sentences, at most 45 words, in the
attending's voice. The Presenter view (Prompter C1, `docs/approved/presenter-view.md`) shows the line alone, very large. The learner's printed notes do not print it
(1 Dec 2026, "NO repetitions"): it retold the card, so the card's own line is the key line there. A line never types a reading of the case (the room reads it on the card), names only Baveno VIII among guidelines, and passes the human-writer
word list (`tests/say-lines.test.ts`, which also fails when any slide has no line or a line's slide is gone). The file is read only when the notes
page or the Presenter view opens, so it is no part of the first load.

## What changed from the old page

- The pictures are gone. They were the retired 2D app's figures (`public/brand/handout/`, 14 MB, now deleted), so they showed
  a different app from the one the room sees.
- Readings print in their own units. The old page printed every reading as mmHg ("4800.0 mmHg" for 4.8 L of ascites, "80.0 mmHg" for platelets),
  and so did the Presenter view's line; both now use the tile's format (`src/ui/deck/line-text.ts`).
- The notes page is its own chunk, read when Print notes is pressed, so it is no part of the first load.
- A slide cut into two cards printed its note and question twice; it now prints once.

## Presenter view

Offered on a Mac only (owner, 29 Nov: "Presenter view only for Macs please no more for phones for now"): `canPresenterView` in `src/ui/deck/presenter-link.ts`. On an
iPhone, an iPad or any other device the menu has no Presenter view button, P does nothing in a talk and the Guide doesn't list P.

## Run sheet, Do lines, asked questions (1 Dec 2026, approved: `docs/approved/print-notes.md`)

The run sheet and its two-part control were taken out on 1 Dec ("forget about the run sheet"; last in b5e6193d); Print notes opens on the notes, without the Do lines. Both are written from one notes model (`src/ui/deck/notes-model.ts`), which the Presenter view reads too. The picked
questions are in `src/decks/say/asked.ts`; every other question moves to "More questions" at the end of the notes.

## Charts (1 Dec 2026, approved: `docs/approved/notes-charts.md`)

Each slide's own chart prints under its On screen panel. It is the picture its data card draws, built by the card's own code from the slide's numbers and written as SVG
(`src/ui/charts/svg.ts`, ChartEnv `print` in `Chart.tsx`, `src/ui/deck/notes-charts.ts`). The HVPG and procedure monitors print their tracing finished and the FibroScan its
stiffness bar. The Doppler, the beat record and the procedure graphs print as pictures baked by the build (`scripts/bake-charts.mjs`, `notes-charts.md`); the scope and the abdominal ultrasound, lists and tables print as words. Every Baveno algorithm prints whole on paper, never the small map (`tests/path-paper.test.ts`). The page stays text everywhere else.

## Pictures: tried and turned down (30 Nov 2026)

Screenshots of the app's 3D figure at each slide were tried (eb1a327c) and the owner turned them down: "those captures suck. abort the whole captured
stuff and keep only text for now", and "very minimalistic". Those screenshots stay off. The chart pictures above came back the way he asked: mocked first, built after he picked them,
and so did the figures below.

## Figures (13 Dec 2026, his pick: option A of `/mnt/project-files/notes-figures-12dec/recs.md`)

His words: "Can we now improve the note generation to include the actual figure from the slides now that we have a good capture? ... I still like the notes now but if we could add
figures with labels would be perfect." The notes are unchanged; each block where the room sees the figure gains it, under the key line, inside the block's top, with the lens key
under it in words and colours (`handout.ts figKeyHTML`, the app's own `keyModel` in the Light look).

- **Drawn on the reader's device, in the notes' own tab** (`src/ui/deck/figures/notes-tab.ts`, `run.ts`). Print notes opens one tab at `./?notes=<id>` in the tap, apart from the
  app (`noopener`; `talk/library.ts notes`), and draws nothing in the app's page. That tab is a page that is not the app (`src/entry.ts`): it shows a quiet sheet with the figure being
  drawn and "Figure 4 of 9", and "Notes without figures" as the one way out. When the last is in, the frame is let go first, then the notes are laid out in that same tab, with no second tap.
  Why (13 Dec 2026, Mohammad: "It loaded pictures then loaded the app again", "No notes"): the first build drew in the app's own page behind a sheet, so the frame was a second whole app
  (its GL, its engine) beside the first, and the iPhone loaded the page again, notes and all. In their own tab the frame is the only app there, and it is gone before the notes' numbers are
  worked out. A failure is said on the sheet and the tab stays (`handout.ts shut` never closes the page it writes into). Nothing is kept between visits: each Print notes draws again.
- **The drawing is the app itself, in a frame at a paper box's size** (`figures/frame-child.ts`): 340 x 280 CSS px, or 340 x 400 for a subject taller than wide (`figures/blocks.ts
  BOX`, from the layout's own `figureAspect`). The frame is named (`boot/started.ts`), stands no card (`plan.ts barePlan`: the room is the whole box), and hides the pill, the credit
  and the key (`global.css`). So the camera frames the subject in the whole box and the names are solved there at a phone's sizes, the same framing on every reader's device. Its storage
  writes are dropped, so its walk never overwrites the reader's session, place in a talk or settings.
- **The moment** is the slide as the room last sees it: the block's last card stepped to its end (`capture-jump.ts stepToEnd`), then still (`capture-settle.ts stillPage`), the walk
  Settings > Capture this deck already ships, at the audit's clock speed. Light look, flow marks off.
- **Labels are real text** (`figures/svg.ts`): the label layers are read as the capture reads the page (`capture-dom.ts readLayers`) and written as SVG text with their halo
  (`paint-order: stroke`), leaders and rings as SVG lines and shapes; the figure is the only raster, a JPEG at 3x the box. Sharp at any zoom and found by a search in the PDF.
- **Which blocks** (`figures/blocks.ts figureAsks`): a slide with a scene or a named shot, no summary table and no centred 2D panel, and only where the picture changes from the block
  before (view, camera, lens, names, patient, catheter, time-lapse, instrument). 424 of 525 blocks over the 43 talks, about 10 a talk, 20 at most (Ascites).
- **Never a wrong picture:** a figure whose own state did not arrive, or that could not be drawn within 45 s, prints none; a frame that does not start prints the notes as before.
- Not done yet from recs.md: names solved with no memory of the slide before (the frame keeps the solver's standing spots), a cache that lasts across reloads, and the snapshot host's
  prepare / verify (the frame uses the Capture this deck walk). Tests: `tests/notes-figures.test.ts` (every talk, the SVG, placement, key, bare plan, storage seal) and
  `tests/notes-figures-mounts.test.ts` (the sheet and the frame's messages, mounted).
