# Speaker notes on paper (Present > a talk > Print notes)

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

- **Opening:** "Speaker notes", the talk's title, its kind, slide count and minutes, the summary, "By the end you can" and the outline, and the
  talk's first figure, large.
- **One page per slide:** the slide number, and the minute it falls at (the talk's minutes shared evenly over its slides); the kicker and the title as
  the room reads them; the slide's own figure (below); an **On screen** panel with exactly what the cards show (the case card in italics, each card's line with its readings in bold,
  the equation, the caution, and the tiles' readings with the key ones in bold); then what to say (the note); **Ask the room** with the answer under it;
  and the sources the note names, set apart in small type at the foot ("Source: Baveno VIII 4.6" sentences, and the slide's own source line).
- **To close:** the quick check's questions with their answers, on a page of its own.
- A block never breaks across a page. Any paper size (Letter or A4): the page sets only its margins. Black ink on white; the On screen panel keeps its
  faint fill when printed.
- Type is the app's own: Source Serif 4 for the title and slide titles, Inter for everything else, loaded from the app's `fonts/` folder.

On screen (the tab that opens) the page is one readable column with a "Print or save as PDF" button; the button is not on the paper.

## The pictures

Each slide's picture is the app's own 3D figure at that slide, with its labels and readings, without the cards, the bars or the key: photographed
from the running app by `scripts/capture-notes-figures.mjs` (headless Chromium on software GL, reduced motion, light look, a Mac-size window; each
page boots once and steps through the talks with `window.__look.talk`, `src/debug/look-app.ts`), trimmed to the figure by
`scripts/notes-figure-trim.py`, and kept as `public/notes/<talk>/<slide id>.webp` (about 30 KB each). `src/ui/deck/notes-figures.generated.ts`
lists them (written from the files on disk by `scripts/notes-figures-index.mjs`), so the page asks only for pictures that exist. They are files of the deploy, asked for only when a person prints; never part of the
first load or the offline install (`scripts/pwa.mjs`). A slide that changes how the figure looks needs its talk captured again
(`node scripts/capture-notes-figures.mjs <talk>`, a headless run, so it needs the owner's OK); `tests/notes-print.test.ts` fails when a core talk, or any talk that has
pictures, is missing one for a slide.

## The say line

Every slide of every talk has a "say this" line (`src/decks/say/core.ts` for the core twelve, `more.ts` for More talks): one to three spoken sentences, at most 45 words, in the
attending's voice. It prints first, under **Say**, in larger type; the longer note follows under **Background**. The Presenter view shows it the same
way. A line never types a reading of the case (the room reads it on the card), names only Baveno VIII among guidelines, and passes the human-writer
word list (`tests/say-lines.test.ts`, which also fails when any slide has no line or a line's slide is gone). The file is read only when the notes
page or the Presenter view opens, so it is no part of the first load.

## What changed from the old page

- The pictures are the 3D app's own. The old ones were the retired 2D app's figures (`public/brand/handout/`, 14 MB, now deleted), so they showed
  a different app from the one the room sees.
- Readings print in their own units. The old page printed every reading as mmHg ("4800.0 mmHg" for 4.8 L of ascites, "80.0 mmHg" for platelets),
  and so did the Presenter view's line; both now use the tile's format (`src/ui/deck/line-text.ts`).
- The notes page is its own chunk, read when Print notes is pressed, so it is no part of the first load.
- A slide cut into two cards printed its note and question twice; it now prints once.

## Presenter view

Offered on a Mac only (owner, 29 Nov: "Presenter view only for Macs please no more for phones for now"): `canPresenterView` in `src/ui/deck/presenter-link.ts`. On an
iPhone, an iPad or any other device the menu has no Presenter view button, P does nothing in a talk and the Guide doesn't list P.
