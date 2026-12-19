# Lecture notes on paper (Present > a talk > Print notes)

Since 1 Dec 2026 the printed notes are the learner's, not the speaker's (owner: "those PDF notes are NOT presenter facing, but they're LEARNER facing"): they
are called Lecture notes, carry no minute, no Do line and no sentence telling the speaker what to press, and the run sheet is gone. The Presenter view keeps the speaker's words
(`notes-model.ts` NOTE_WORDS); the paper's are `handout.ts` LEARNER.

Since 14 Dec 2026 they read as a medical textbook (owner: "doesn't refer to a card or something weird like that or a tile or whatever"). The slides and the Presenter view keep
the talk's own words; the notes print the textbook wording of `src/decks/say/textbook.ts`: TEXTBOOK pairs (the talk's words, the notes' words; every fact, number and citation kept,
a clinical number never inside a pair) and a general pass for a script of your own (a "Tap X:" or "Drag" sentence, "the room", "the X talk"). The cover says "Core lecture · about 15 min",
the foot "Patient values and figures are illustrative" and "For education only", and the questions kept for the end name their "Section".
`tests/notes-textbook.test.ts` fails on any card, tile, button, slider, lens, view, talk, slide, chart, ladder, room or "in this case" in any built-in talk's printed notes: a new or
reworded note that names one needs its pair. Later on 14 Dec the notes stopped naming the machine too (owner: "Don't mention the model in the notes… just say what albumin does"):
`src/decks/say/plain.ts` turns "In the model a meal causes" into "A meal causes" (PLAIN), leaves out a sentence that only says what the simulation lacks or where its numbers part from
patients (PLAIN_DROP), and the same test fails on "model", "modeled" or "simulation" anywhere in the printed notes; the guidelines' "validated model" (ANTICIPATE) is the one kept.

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
  title, a chart filling its column, and only the top of a block kept whole. Letter only since 16 Dec 2026 (docs/decisions.md): the page sets only its margins.
  The notes tab lays the two columns out itself as sheets (`src/ui/deck/notes-pages.ts`), because Safari prints CSS columns as one column. A sheet is the whole page: the tab
  asks for US Letter with no margin, so no browser prints its own header or footer, and the sheet draws its margins, running head and foot; iOS, which
  ignores page rules, prints the same Letter PDF (the smaller iOS sheet is history, 16 Dec 2026). Every sheet ends with the copyright line (words.ts CREDIT) and the page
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

- **Mac-size figures, drawn on the reader's device** (owner, 13 Dec 2026: "When drawing the notes the figures render Mac size so the notes are always good anywhere I open them").
  Print notes leaves the app for the notes page in the same tab (`talk/library.ts notes`, `location.replace(./?notes=<id>)`), so the app the reader had open is gone with its memory.
  The notes page is not the app (`src/entry.ts`): it holds the app in a 1280 x 800 frame (`figures/notes-page.ts`, the app's own default screen), on the screen under a quiet sheet, so the
  frame lays out, styles and frames each figure exactly as a Mac does on any device. The app in the frame (`figures/frame-walk.ts`) takes each figure on the snapshot method
  (`figures/snap-walk.ts`, 14 Dec: the capture's one-step slide set, a quarter of a second a slide on his iPhone, where the old card-by-card walk took seconds a figure) and posts it back;
  the sheet shows only a progress bar (his 14 Dec "I keep seeing the figures being drawn ... I see loading bar"), then the frame is let go and the notes are laid out in the page at once,
  with "Back to the app" beside Print. "Notes without figures" is the way out while they are drawn. A talk of your own, or a page whose snapshot host cannot start, is walked the old way.
  **Kept per build** (`figures/keep.ts`): a talk whose every figure was drawn is kept on the device (IndexedDB) for that build; the next Print notes of it draws nothing and starts no app,
  so it opens in a tab of its own (`?notes=<id>&tab`, no "Back to the app": the app stays in its tab). Only the newest build's figures are kept; a local run keeps none.
  The pixel ratio is no more pixels than the screen's own app draws (`frameRatio`, at most 2; about 1.3 on an iPhone, 2 on a Mac); the renderer is resized once for the walk and every canvas made 0 x 0.
  Why (13 Dec): a second copy of the app beside the first made his iPhone load the page again, with the frame in the page and in a tab of its own; here only one app runs at a time.
- **The moment** is the slide as the room last sees it: the block's last slide at its last beat (or the end of its procedure), as the capture plans a picked slide
  (`capture-fast-plan.ts planFast`), set by the snapshot host and checked after the picture (a picture the page moved under is taken again). Light look, flow marks off.
- **Timelines print a before and after** (owner, 14 Dec 2026: "Timeline slides should get two figures beginning and end and should look nice"; `figures/timeline.ts`). A slide that plays days
  (`lapse.plays`: 45 slides over the 43 talks, weeks of anticoagulation, a year off alcohol, six years of ascites, a meal) is asked for as a figure group, panel a at day 0 (the state the days
  begin from) and panel b at the days done, labelled "Day 0: <the slide's own words for where it starts>" and "<its own words for the end, or the span: 6 months later>". The two are the app's own
  resting states (`decks/hp/lapse-view.ts`, `showLapseView`; the snapshot host's `lapse: 'start' | 'end'`), so no day is ever played. A slide that is also a compare row (5 of them) prints day 0 first,
  then each button's figure at the days' end. Tests: `tests/notes-timeline.test.ts`.
- **Procedures print every step** (owner, 14 Dec 2026: "Procedures picture have to be taken at steps too all their steps"; `figures/proc-steps.ts`). A slide that plays a procedure with two or more steps
  (15 slides, 60 figures) is asked for as a group, one figure at the end of each step in the order Next plays them, labelled with the card's own step title ("Catheter in", "Needle across", "Stent in");
  the pictures are the audit's step pictures (`debug/snapshot/static/pictures.ts`, readings settled, the procedure's graph run out first). Under each panel the notes set the procedure's monitor as that step
  leaves it (`notes-charts.ts stepCharts`: the measurement card's tracing at the clock of the step's stop, the procedure's graph before its change until the step that makes it), through `print.step` of the chart
  environment; the slide's one monitor is the last step's and prints only there. A step whose monitor reads as the step before's prints none (the slot stays). A procedure slide that is also a compare row (Albumin and Ascites paracentesis, DIPS) prints the steps in place of its own button and keeps the other
  buttons; one that is also a slider or a time-lapse keeps that group. Tests: `tests/notes-proc-steps.test.ts`.
- **Labels are real text** (`figures/svg.ts`): the label layers are read as the capture reads the page (`capture-dom.ts readLayers`) and written as SVG text with their halo
  (`paint-order: stroke`), leaders and rings as SVG lines and shapes; the figure is the only raster, a JPEG at 3x the box. Sharp at any zoom and found by a search in the PDF.
- **Which blocks** (`figures/blocks.ts figureAsks`): a slide with a scene or a named shot, no summary table and no centred 2D panel, and only where the picture changes from the block
  before (view, camera, lens, names, patient, catheter, time-lapse, instrument). 424 of 525 blocks over the 43 talks, about 10 a talk, 20 at most (Ascites).
- **Button states** (14 Dec 2026, his words: "Buttons slides should have all states depending on what button figures"; `figures/states.ts`, `figures/press-opt.ts`): a slide whose compare row (treatment, patient, lens,
  the lobule's drawing) changes the figure is asked for as a group, one figure a button in the row's order, the slide's own button drawn as the slide ends and every other pressed. `snap-walk.ts` presses the button
  with the audit's own press (`host-press.ts pressStep`, held as `api.again`), waits until the press has reached the slide and the model is paused again, draws, checks, and puts the controls back. Keys are the one
  scheme of the figure threads: `<block>`, `<block>#2`, `#3`... Each figure carries `data-panel` (the button's words: what was chosen) and `data-lens`. A button whose figure came out exactly as another of its slide's is
  kept as a bare `<svg data-same="<key>">` (counted as drawn so the talk is kept; a group leaves it out). Buttons that only move an instrument (`gate`, `tool`) and the scale pill (not on any slide) print nothing;
  a question's options change no figure. About 69 groups, 89 pressed figures over the 43 talks. The old card-by-card walk (fallback) draws the own state only.
- **Never a wrong picture:** a figure whose own state did not arrive, or that could not be drawn within 45 s, prints none; a frame that does not start prints the notes as before.
- Not done yet from recs.md: names solved with no memory of the slide before (the frame keeps the solver's standing spots). Tests: `tests/notes-figures.test.ts` (every talk, the SVG, placement, key, bare plan, storage seal) and
  `tests/notes-figures-mounts.test.ts` (the sheet and the frame's messages, mounted).

## Wrap (13 Dec 2026, his pick: direction A of `/mnt/project-files/notes-design-13dec/`; sheet `docs/approved/notes-wrap.md`)

His words: "Like text moves around figure and no harsh transitions like squares inside it figure." The figure has no box now and the block's words run down its right, each line stopping where the figure does.

- **The figure melts.** The picture is drawn on the stage's own ground, so it had a tinted square on the white paper. `figures/wrap.ts` reads a small copy of each picture as it is drawn (`in-app.ts wrapOf`, 144 cells wide):
  what differs from the ground is the figure, grown a little and blurred into an alpha, feathered at the picture's own edge. The cut is baked into the picture's own pixels at their full size (14 Dec: `in-app.ts paperPicture`, `wrap.ts bakedAlpha`: an island's shape is found on a 480-cell copy and sharpened to an edge
  1.6 px wide, any other figure fades at its own frame), so the picture reaches the paper already on white and wears no mask (a mask is rasterised at its own small size when a page is printed to PDF: the edge came out
  several pixels soft). A plate keeps its rounded clip, except a plate that is a drawing on one flat field (the trichrome stain: `wrap.ts stainCut`), which is cut to the drawing like an island. Microscope figures (lobule and sinusoid slides, `blocks.ts isMicroscope`) are drawn at 2x or finer on every device (`MICRO_RATIO`) and kept at JPEG 0.92.
  The names over it stay real text. The same pass keeps the figure's outline, 48 rows of how far right it goes (names count), as `data-wrap` on the SVG.
- **A story, not a whole-block plate (rebuilt 13 Dec after his iPhone print: "didn't wrap shit ... Has to be like a magazine ... Science mag is a good example").** The first build made the whole block
  the plate and printed it in the columns when it did not fit one sheet whole; on the iPhone dialog's sheet (186 x 212 mm, retired 16 Dec 2026) almost no block did, so nothing wrapped and nothing said so. Now a block whose SVG carries
  `data-wrap` is a story (`notes-wrap.ts storyOf`, from a copy of the block in `notes-pages.ts unitsOf`). Its plate is the figure's height: kicker and title across, the figure at the left, and beside it the key line,
  then the background sentence by sentence, then whole questions, the case and the chart while they fit (`fill`, measured in the tab). The rest goes on in the two columns right under the plate (`restUnits`).
  A sheet holds regions of columns one under another: a plate under what a sheet already holds closes that region with its columns balanced (`balance`: the least height, to 0.5 mm, at which it still fits) and
  opens a new region under it. The figure is as large as the room allows (44% of the sheet's room, a 64 mm measure left beside it), smaller (down to 60%) when that keeps the whole block on its sheet; a question (label, question, answer) is never split between columns.
  The columns fallback is left only for a plate no sheet can take (none in the two real talks of the proof run).
- **Why floats.** Safari prints no `shape-outside`. A float stack prints the same in Safari, Chrome and a saved PDF (the two-column sheets are laid out by the notes tab for the same reason).
- **The fade** is about twice as long as the first build's (`KEEP 0.025, FALL 0.075, FEATHER 0.2`, smootherstep, each side fading on its own so corners round off), and the outline is read at alpha 0.18,
  so the words may run over the faintest wash of the figure.
- **Type.** Kicker in small spaced capitals, title 17 pt in the display face, the key line as a 10.5 pt standfirst, the background 8.6 pt beside the figure; hyphenated, paragraphs told by an indent (handout.ts SHEETS).
- **The screen fit on a phone** reads the page's layout width (`documentElement.clientWidth`), not `innerWidth`: the notes page held the 1280 px figure frame, and the sheets showed at full size, cut off (likely cause, 13 Dec).
- Tests: `tests/notes-wrap.test.ts` (stand-in document `tests/notes-wrap-dom.ts`). One approved headless Chromium run (13 Dec, two real talks, Letter and the iPhone sheet, stand-in pictures from his Portal circulation
  notes PDF): `/mnt/project-files/notes-wrap-redesign-13dec/`. Not yet seen in Safari.

Opening and end (14 Dec 2026, notes front and end matter thread): the review at the end of a talk is set as a textbook sets its chapter review (`handout.ts` `.check` rules, `src/ui/deck/notes-end.ts`).
Each question is the sans, semibold; its answer the reading face in the second ink; a later question carries a small "Section N" line; the number is large in the accent, a hairline between questions.
The review is ONE type size in every talk (owner, 18 Dec, review item T): question 9.8 pt sans, answer the body's 10 pt (draws 9.3 pt), kicker micro. Nothing grows or squeezes it to fill a page (the old `--e` scale, `fitEnd`'s 1.06 to 1.3, the last-page re-lay `tailReview`, `pullBack`'s 0.88 squeeze are gone). `fitEnd` opens only the air between questions (`--g`, up to 1.5) on a last sheet that holds the review alone; `pullBack` closes only the air.
A question that repeats an earlier one (More questions against Check what you remember, `same-question.ts`) is printed once.
Whitespace left under it is the talk's end, which the owner's no-blank-area rule allows. "In this chapter" shows the page each part starts on (`numberOutline`: the slot is in the markup, the number is written after layout, so nothing moves).
The summary, the aims, the review questions and a slide's case are read through the readings' braces like any slide's words; `tests/notes-end.test.ts` fails on a brace in any talk's notes.

## Print notes opens a PDF (14 Dec 2026)
Owner: "just have the notes open as PDF right away, no need to click another button to print or save", then "I want a real PDF". A browser cannot save a page as a PDF without its print dialog, so the notes tab makes the PDF itself
(`src/ui/deck/notes-pdf.ts`): the notes engine lays the notes out as the reader's paper's sheets in a page out of sight, `notes-paint.ts` reads each sheet's layout back (the box of every letter, element and figure; nothing is laid out a second
time) and draws it as a page through `pdf-draw.ts`, and the tab goes to the file, so the browser's own viewer shows it (Mac, iPad, iPhone).
- **Text is text.** Each letter is set in the app's own font at the box the layout gave it, joined into words and lines (`PdfDraw.fillText`), with a ToUnicode table, so the PDF's words can be selected, searched and copied.
  The fonts are static instances of the variable woff2 faces (`public/fonts/pdf/`, made by `python3 scripts/gen-pdf-fonts.py`, committed): Inter at four weights, the display face at the weights and optical sizes the notes use, the mono face and Inter's
  symbols. The display face is set at its 93% size-adjust. `tests/pdf-fonts.test.ts` fails when a character any talk's notes print has no glyph in them.
- **Shapes are shapes**: boxes, rounded corners, rules and gradients are PDF paths and shadings, clipped as the page clips. **Figures are pictures**: an SVG figure is drawn at 3 px to a CSS px (about 290 dpi) and written as an image with its mask,
  so the words inside a figure's own picture are not selectable (the names laid over a figure are text).
- Any failure (a sheet fails its check, a letter has no glyph, a font cannot be read, 150 s passed) shows the notes page with its Print button instead, as before; so does a notes page opened in the app's own tab (no pop-up).
Tests: `tests/notes-pdf.test.ts` (the file, read back the way a PDF reader reads it) and `tests/pdf-fonts.test.ts`.
- **A lasting address (15 Dec 2026, his words: "when I try to download it or print it it doesn't really work", on more than one browser).** The tab used to go to a `blob:` address of its own making, and a blob
  address dies with the page that made it, which is the moment the tab leaves it for the PDF: the viewer drew what it had read, but Download, Save As, Share, some Prints and a reload read the address
  again and found nothing (WebKit bug 226509), and a saved file got a random name. Now the notes tab keeps the PDF in this copy's own cache (`pps3d-notes@<scope>`, the newest 4 kept) and the service worker
  answers `<scope>notes-pdf/<talk>/<title>-lecture-notes.pdf` from it with the PDF's type and file name (`src/ui/deck/pdf-keep.ts`, `scripts/pwa.mjs`). The address is read back through the worker before
  the tab goes there; with no worker in charge (a local run, a first visit before it took over, an older worker) the tab takes the blob as before. Tests: `tests/pdf-keep.test.ts`, `tests/pwa.test.ts`.
- **Letters are placed before they are drawn (15 Dec 2026).** From 14 Dec 8:30 PM Eastern (ce4985740) a soft hyphen the line did not break at made its drawing step read a place it did not have and throw;
  every sheet carries such hyphens, every sheet was refused, and Print notes made no PDF at all, only the notes page with its Print button. `notes-paint.ts letterAt` settles each letter's place
  (or that it prints nothing) when the drawing is planned, so a drawing step never meets a letter without one (`tests/notes-paint-order.test.ts`).
- **Long work takes turns (15 Dec 2026, his words: "the app freezes while the printing is preparing?").** Print notes makes the PDF in a frame of the app's own origin, so all of its work runs on
  the app's one main thread: each sheet's drawing, each picture's writing and each figure's pixel passes were one task each, and the app could neither draw nor hear a tap until it ended.
  `src/clock/slice.ts` gives long work turns of `TURN_MS` (the background step cap): the sheet walk (`notes-paint.ts walk`) is a generator run by `inTurns`, the drawing steps, the pictures'
  pixel split (`pdf-page.ts splitSteps`, SPLIT_STEP pixels a step) and the figure's passes (`figures/in-app.ts`) rest in a task of their own between turns (`tests/notes-turns.test.ts`).
  The sheet layout (`notes-pages.ts paginateIn`) takes the same turns through `layOutSheets(w, { rest })`.
- **Figures go into the PDF as what they are (15 Dec 2026, his words: "trying to print still crashes the phone"; plan `/mnt/project-files/plans/notes-pdf-instant/round2.md`, idea 1).**
  Every SVG on a sheet used to be copied with its fonts inlined, decoded as a picture of its own, drawn at three pixels to a CSS px and encoded again: about 1.4 GB and 50 s of Lobule's 60 s.
  `notes-svg-pdf.ts` reads a figure or chart as it is laid out: its picture's JPEG goes into the PDF byte for byte (`PdfDraw.drawJpeg`, `pdf-page.ts addJpeg`, its wrap mask the soft mask),
  shrunk once to `PRINT_PPI` only when it is far sharper than its printed box; names, leaders and chart shapes are PDF paths and text in the PDF's fonts (`svg-path.ts` reads a path).
  Anything it cannot draw so makes that SVG a picture as before, and a sheet whose native figure throws is drawn again with pictures (`notes-pdf.ts`). The PDF's console line counts both.
- **Figures kept by their slide view, not by the build (15 Dec 2026).** A talk of the app's keeps each figure on the device under `figure-key.ts figureKey` (the slide's view, its patient,
  the engine) and `VITE_FIGURE_CODE` (the git trees of the folders that draw figures, `scripts/build.mjs`): a push that changes neither draws nothing again, and a changed slide view draws only
  its figure (`keep.ts readFigureSet`, the frame's `only`). A talk of your own is kept whole by its words, as before.
