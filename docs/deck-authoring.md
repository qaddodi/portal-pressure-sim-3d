# Writing a deck for the 3D app

One way to author a slide, whoever you are and whichever deck it is in. The built-in decks (40 of them, and the talks written in 3D), a script you build in the app, and a deck file you import all play through the
same path and can use the same fields. If a field works on one slide it works on every slide.

This page is checked against the code: `tests/deck-author-guide.test.ts` reads its tables and fails when a field, registry value, API or file it names is not the real one, so edit the page and the code together.

The 2D app's author guides are retired: this page, the tables in it and the code they name are the format reference for the 3D app. It covers where a slide's fields go, what the 3D app adds, templates, questions for the
room, and how to write your own.

## The one path

```
a deck's source          the 3D file (src/decks/*/…copied.ts: edit it directly)
      │                  or your own script / imported deck file
      ▼
loadSource(id)           src/decks/source.ts     the only place that reads a deck's loader
      ▼
withOverlay(deck)        src/decks/overlay.ts    the 3D additions for built-in slides, keyed "deck/slide"
      ▼
toDeck(deck)             src/decks/hp/deck.ts    the Deck the presenter plays
```

A deck you write yourself goes through `authorDeck` (`src/decks/author.ts`) first, which checks it field by field and then hands it to `toDeck` like any other. Nothing downstream
looks a deck or slide up by name.

## Where a slide's fields go

`FIELD_HOME` in `src/decks/hp/fields.ts` lists every field the format has and which part of the app carries it:

| Home | Meaning | Examples |
|---|---|---|
| `slide` | carried onto the slide and printed by a card | `title`, `line`, `notes`, `ask`, `tiles`, `compare`, `whatIf`, `tool`, `visual`, `interact` |
| `model` | steps the engine runs | `preset`, `params`, `days`, `ramp` |
| `scene` | what the figure is asked for | `cam`, `view`, `lens`, `labels`, `frame` |
| `chart` | read whole by a chart or instrument card | `plane`, `cohort`, `graph`, `milestone` |
| `figure` | marks and glow drawn on the figure | `glow`, `mark`, `callout`, `procedure` |

`tests/deck-card-fields.test.ts` reads every slide of every deck and fails on a field this table does not list. A new field is one line here (`unclassified(slide)` lists any field that has no home).

## What the 3D app adds (the overlay)

A built-in deck's words live in its own 3D file (`src/decks/*/…copied.ts`; the name is from when they were copied from the 2D app, and they are edited here now). The 3D app's additions live in `src/decks/overlay.ts`, keyed by `"deck/slide"`, and arrive on the slide as
ordinary fields:

| Field | What it does |
|---|---|
| `also` | a second level tab beside the slide's `site` |
| `frame` | the camera policy of a slide framed on its subject (`overlay/frames.ts`) |
| `scores` | the liver-function card under the criteria (`overlay/scores.ts`) |
| `split` | the split orbit, healthy liver beside this slide's patient |
| `interact` | a question the room answers before the model reveals (below) |

Four more passes run in `withOverlay` on every built-in deck as it loads and change slides by what they carry (`overlay/controls.ts` the buttons and sliders, `overlay/ladder.ts` the pressure ladder in place of station tiles, `overlay/instruments.ts` a tiles-only card's instrument, `overlay/lobule.ts` the lobule strip); they add no field.

Because they are ordinary fields, **you can write them on a slide of your own** and get the same behaviour. To add one to a built-in slide, add a line to its table in `overlay.ts`.
`tests/deck-overlay.test.ts` fails if a key names a slide that does not exist, if applying the overlay twice changes anything, or if any other table keyed by `deck/slide` appears outside
the overlay.

## Writing your own deck

In the app you can build a script (a patient and its settings per step) or import a deck file. Both are read as data and never run. A script step or a deck slide takes any field in
`FIELD_HOME` plus the overlay fields. A deck file is `{ slides: [...], checks?, sections? }`; a script is `{ id, title, steps: [...] }`.

Whatever the app cannot play is left out and **said in plain words** (`notices`), never dropped quietly: an unknown preset, a tool or visual that does not exist, a catheter state that
is not one of ours, a camera or lens neither app has, a procedure that is not played, an `interact` that cannot be played. If your deck's id is already a built-in deck's, it is saved as
`my-<id>`. Writing a built-in deck out as your own plays as the same slides with no notices; `tests/deck-author.test.ts` holds that for all 40.

## What a slide may name (the registries)

Each list below is read from the code, not typed here a second time. A value outside its list is left out with a notice (your own deck) or fails the deck's test (a built-in one).

| Registry | Values | Where |
|---|---|---|
| `CHART_TOOLS` | `criteria`, `path`, `profile`, `curve`, `course`, `fluid`, `stent`, `lumen`, `flows`, `plane`, `trial`, `trialpair`, `forest`, `trace`, `shift`, `stiffness`, `flowtime`, `saag`, `evgraph`, `vitals`, `menu`, `scores`, `lobule`, `study` | `src/decks/charts.ts`, the `tool.kind` of a chart in the data card |
| `INSTRUMENT_TOOLS` | `doppler`, `fibroscan`, `abdomen`, `reading`, `hvpg`, `scope` | `src/decks/charts.ts`, the `tool.kind` of a Tests device mounted in the data card |
| `VISUALS` | `table`, `ladders`, `outline`, `check`, `plane`, `scale`, `quadrant`, `walls`, `allpatients`, `ranked` | `src/decks/author.ts`, the `visual` that replaces the figure's card |
| `PROCEDURE_PLAYS` | `tips`, `tipsgrad`, `brto`, `parto`, `carto`, `bato`, `hvpgcath`, `irivc`, `irpv`, `eus`, `eusglue`, `rex`, `evl`, `tamponade`, `dips`, `dsrs`, `paracentesis` | `src/scene/procedures/plays.ts`, the `procedure` a slide plays on the figure |
| `SLIDE_OWNED_LAYERS` | `zones`, `zonemarks`, `units`, `trichrome`, `reticulin`, `hne` | `src/ui/deck/procs-plan.ts`, the lobule `layers` a slide switches on |
| `COMMIT_KINDS` | `choose`, `predict` | `src/decks/interact.ts`, the ways the room commits |
| `OCCLUSION_HOW` | `brto`, `parto`, `carto` | `src/scene/procedures/copied/procedure-names.js`, how the gastrorenal shunt was closed |

### The figure

- **The lobule's layers.** `layers: ['trichrome']` (or `zones`, `reticulin`, `hne`) eases that layer on while the slide is up and off when it is not; a slide's layers replace the viewer's stain and zones only (their lymph and bile stay theirs), and the viewer's own picks come back when the talk closes. The five stain slides (`lobule/stain`, `lobule/schisto-stain`, `lobule/cirr-stain`, `lobule/sos-stain`, `ncph/psvd-stain`) are ordinary slides that name `layers: ['trichrome']` with a lobule camera (`lobule`, `lobule:central`), some with a `compare` that switches the patient.
- **The Show menu is the viewer's, not the slide's.** Its rows per view are one table (`VIEW_ROWS` in `src/ui/shell/show-rows.ts`: Collateral routes, Zones 1 to 3, Lymph, Bile, Stain), and the Stain pill above the lobule and Show > Stain are one pick. A slide never writes a menu row; it asks for `layers`, `lens`, `view` and `cam`, and the menu follows.
- **How a vessel was closed.** The engine knows only `params.occluded[vessel]`. Everything the app says or draws about how (the scope's cast, the Treat list's words, the story's rows, a varix card's title) reads one table, `OCCLUSIONS` in `src/scene/procedures/copied/procedure-names.js` (vessel, material, procedure, the Treat words, the varix it treats, and for the gastrorenal shunt `how`). A slide that shows the shunt closed by plug and sponge writes `params: { occluded: { C5: true }, occludedBy: { C5: 'parto' } }` with `procedure: 'parto'`; `carto` is coils then sclerosant, and a shunt closed with no `occludedBy` reads as BRTO. **To add a way of closing a vessel**: one row in `OCCLUSIONS` (and a procedure key if it plays). Pinned by `tests/occlusion.test.ts` and `tests/parto-carto.test.ts`.

### The Chart is not a slide field

The Chart (the patient's course over time, with Story and What to graph) replaced the History and Over time panels. It is the viewer's tool, opened from the play bar's Chart button, a case's look or the Tests card through one door, `openChart({ side, win, preset })` in `src/ui/bigtime/open.ts` (`runFeature('chart', …)` from `src/ui/shell/features.ts` runs the Chart button's press, `toggleChart`, which opens the same sheet or closes it). A slide does not embed it. The slide's own graphs are `tool` kinds and `visual`s from the table above, and `plane`, `cohort`, `graph` and `milestone` are the fields those cards read.

### Sliders and looks

- Every slider a slide puts in front of the room (`whatIf`, the `predict` guess) is the one `SliderRow` (`src/ui/controls/SliderRow.tsx`): you write the reading and its range, never a control. `tests/slider-always-wrapped.test.ts` fails if an `<input type="range">` is written anywhere else.
- A slide's words carry no style: no font, colour or markup beyond the line's own (`{reading}` and the bold and cut-off marks). Titles and names are set in the one display face, `--display` (Fraunces, `src/ui/shell/global.css`; `tests/display-one-token.test.ts`). A colour for a device is a token, such as `--dev-glue` (the gray of cyanoacrylate, `src/ui/styles/tokens.css`), never a value written into a slide.

## Templates

A slide may say `template: '<name>'` and give a few plain arguments. It is laid out as ordinary fields before any check, so after that it is an ordinary slide. Each template carries its own
description and a worked example in `src/decks/templates.ts` (`TEMPLATES`); `tests/deck-templates.test.ts` plays every example.

| Template | Arguments | Gives you |
|---|---|---|
| `compare` | `patient`, `options`, `tiles`, optional `key`, `delta` | one patient, buttons that switch the live model between states, the readings that change |
| `before-after` | `patient`, `before`, `after`, `tiles`, optional `key` | the same patient before and after one change, a button for each, the change shown |
| `case-question` | `case`, `question`, `answer` | a patient described, one question, the next slide is the answer |

A template that is missing an argument or has a bad one still plays what it can, with a notice saying which argument. **To add a template**: add an entry to `TEMPLATES` with `name`, `what`,
`required`, `optional`, `expand`, and `example`. Nothing else changes.

## Questions inside the talk (`interact`)

```
interact: { prompt, commit, reveal?, back? }
```

The room commits (chooses or guesses a number), then the model reveals: the slide that follows, with its readings.

| `commit` | Shape | The card |
|---|---|---|
| `choose` | `{ kind: 'choose', options: [{ text, right?, why }] }` (2 to 4, exactly one `right`) | says whether the pick was right and why; a wrong pick offers `back` to the slide that teaches it |
| `predict` | `{ kind: 'predict', reading, min, max, step?, unit?, tolerance? }` | slide to a guess for one reading; default tolerance 15 % of the range |
| `predict` (a paper's number) | `{ kind: 'predict', answer, min, max, step?, unit?, tolerance? }` | the same guess, set against the number a paper gives (the study card, below): "You said 8 mmHg. The paper found 12 mmHg." |

`prompt` is the question in the slide's own words, shown on the slide's first card under the kicker "Your turn" (a slide with a case or question keeps those and adds the controls under them).
`back` names a slide of the same deck. `interactProblems` (`src/decks/interact.ts`) is the one rule for what can be played; a slide that fails it plays without the question and with a notice.

**Every slide that asks keeps its answer back (2 Dec).** A case's question (`caseQ`), a question slide (`question`) and an `interact` are one kind of slide, `asksFirst` (`src/decks/schema.ts`): the first beat is the question, the next beat is the answer. While the question is up the figure holds the state the answer starts from (the slide before's, or the new patient as it starts; `src/decks/hp/answer-hold.ts`), and it eases to the slide's own state when the answer is shown. A question carries no Show answer button (removed 8 Dec 2026): Next shows the answer, and the next slide teaches it. `tests/answer-hold.test.ts` holds every question of every talk to the hold and fails if the button returns.

## A paper on a slide (the study card)

```
tool: { kind: 'study', authors, year, journal, who, counted, found, limit, where?, result?, pmid? }
```

One record of plain facts (`where` and `result` are optional), written once on the slide's `tool` (`src/decks/study.ts`, `studyProblems` is the rule; a deck of your own that breaks it plays without the card and with a notice). Every place that shows the paper reads it from there:

- **The data card** (`src/ui/charts/study`; 11 Dec, his pick A, "the numbers lead"): one quiet top line (AUTHOR · JOURNAL · YEAR, the year said once), then, when the record has a `result`, what was counted and the numbers large side by side, the first one in the accent (`result: { what: 'Free of rebleeding at one year', numbers: [{ value: '96%', label: 'on propranolol (38)' }, { value: '50%', label: 'on placebo (36)' }] }`, two or three numbers, each value up to 8 characters), a hairline, then Who and Limit under small labels. A paper with no `result` shows Who, Counted, Found (large, in words) and Limit. `where` is drawn only when the paper gives a place (a line that only says "not given" is not drawn). The header is the first author and the year.
- **The question's card**, when the slide also has an `interact`: its kicker is the year and journal, and Who and Counted stand over the question as one quiet paragraph (`src/ui/cards/StudyAsk.tsx`), so the room has the paper when it guesses. The finding, the limit and the place are held for the data card of the same slide, one Next later.
- **The reveal**: once the room has committed, the card shows the paper's `result` large (`StudyResult`, the same look as the data card), or, with no `result`, says the finding (the study's `found`); a slide's own `reveal` wins. Both are drawn in the reveal's own cell from the start, so the card does not change size when the room answers. The ask itself is the deck's: write it as `choose` (four rows) for a learner, a `predict` slider only where a number on a scale is the point. A `predict` with `answer` says "You said 8 mmHg. The paper found 12 mmHg."

`pmid` is the PubMed number the facts were read against; it is kept for the next reader and not drawn. Never write a paper's number from memory: read the abstract, and put its PubMed number on the record.

**A new way of asking is a new `commit` kind in `interact.ts` and one branch in `src/ui/cards/InteractControls.tsx`. It is never a new slide field.**

## Adding a talk written in 3D

A talk with no 2D deck behind it (the first, 11 Dec 2026: The first paracentesis) is one file in `src/decks/nw/`, a deck in the same shape as the copied ones, played by the same path. Six places agree:

| Touch | Where |
|---|---|
| the deck | `src/decks/nw/<id>.ts`, exported through `expandFactsIn` |
| its loader | `NW_LOADERS` in `src/decks/nw/raw.ts` |
| its menu row and topic | `UI.decks` and a topic of `UI.topics` in `src/ui/strings.generated.ts`; its heading in `SECTIONS` (`src/ui/menu/library.ts`) |
| its say lines | `src/decks/nw/say.ts` |
| its slide count | `node scripts/gen-slide-counts.mjs` |
| its own test | `tests/<id>.test.ts`: its slide count, its asks, and that every card mounts |

The deck counts in the tests read `40 + NW_IDS.length`, so a new talk changes no other test's number.

## Adding a slide to a built-in deck

A slide the 2D deck never had (the five stain slides on 30 Nov, PARTO and CARTO on 2 Dec) is written into the deck's file in the order it plays, and then **five places must agree**. Each is read by a test, so a missed one fails and says which:

| Touch | Where | Pinned by |
|---|---|---|
| the slide's fields | the deck's `src/decks/*/…copied.ts`, between its neighbours | `decks-all-play`, `deck-card-fields`, `deck-readiness` |
| its row as "a slide the 3D talk adds" | `OWN_3D_SLIDES` in `src/parity/own-slides.ts` | `decks-ag`, `decks-hp-data`, `decks-rw-copy`, `tiles-2d` (they read the 2D slides and skip this one) |
| its say line (the first words of the notes) | `src/decks/say/more.ts` (or `core.ts`) | `say-lines` |
| the menu's slide count | `slides` of the deck in `src/ui/strings.generated.ts` | `decks-all-play` |
| the slide totals the tests hold | the counts in `decks-ag` and `deck-readiness` | those two |

A slide that only the 3D talk has is not compared with the 2D app's numbers: the engine-departures record (`tests/engine-departures.test.ts`) lists the 2D slides and their parts only, and a 3D-only slide is recorded after the slide it follows without being compared. If the engine moves, the pin test says to re-record (`npm run gen:departures`).

### A slide whose words are too long

It is cut into more slides, never into pages: `SPLIT_PAGES` in `src/decks/overlay.ts` says how many a slide becomes (`<id>`, `<id>-2`, …), and the menu count follows (`splitExtra`). Write the slide whole; add a line there only if its card is measured to overflow.

## What a slide needs (readiness)

`readiness(slide)` in `src/decks/hp/hooks.ts` is the one answer to "can this slide play whole?" for every deck, copied or written by you. A slide's fields name the features it needs (a tool, a
procedure, a lens, a view, a card); each feature has one owner and says whether it has landed. Tools, procedures and chart visuals are read from their own registries, so a feature that lands
there lands here with no line to add. `wired` is true when every need has landed; `unowned` lists a need nobody owns, which also stops a slide reading as wired. `tests/deck-readiness.test.ts`
holds all of this over the 40 decks and checks that the parity rows say the same thing.

## Adding things

| To add | Do this | Pinned by |
|---|---|---|
| a slide field | one line in `FIELD_HOME`; if it is a 3D addition, `OVERLAY_FIELDS` and a typed property on `SlideOverlay` | `deck-card-fields`, `deck-overlay` |
| a 3D addition to one built-in slide | one line in a table in `overlay.ts` | `deck-overlay` |
| a template | one entry in `TEMPLATES` | `deck-templates` |
| a way of asking | one `commit` kind | `deck-interact` |
| a deck's words | edit its file in `src/decks/` | `decks-all-play`, `guideline-names`, `notes-live-numbers` |
| a dose, duration, threshold or definition | add it to `src/clinical/facts.ts` and write `{fact:key}` (docs/clinical-facts.md) | `clinical-facts` |

## The words are the 3D files' own

Since 28 Nov 2026 the 2D app is no longer the master copy of a talk's words: the `*.copied.ts` files in `src/decks/` are the source. To change a slide's words, edit its file (title, line, notes, ask, checks, objectives) in a plain commit. Nothing regenerates them, no hash guards them, and no re-copy can undo the edit.
See also `docs/retired-copy-scripts.md`. The copy scripts (`copy-*`, `port-decks-*`), the patch tables (`source-edits`, `baveno-edits`, the 28 Nov review edits) and the `apply-*` scripts are retired. The patches were already in the files when this changed, and `npm run export:lectures -- all --notes` printed the same words before and after.

The HVPG deck's words are in the one copy every deck reads (`src/decks/hp/data/hvpg.copied.ts`); `src/decks/hvpg.ts` adds the first four slides' camera plates and names the fields they keep (`SLICE`); since card 17 (4 Dec) there is no second copy (`tests/hvpg-one-words.test.ts`).
The 2D numbers recorded in `tests/fixtures/` are frozen references for the engine tests; they are not regenerated from the 2D app.

After a deck's words or numbers change, rebake its charts: `node scripts/bake-charts.mjs` (`--check` says which are stale). To read a talk as a person does, `npm run export:lectures -- <decks|all> --notes`.

## The APIs this guide names

| API | File |
|---|---|
| `loadSource` | `src/decks/source.ts` |
| `withOverlay` | `src/decks/overlay.ts` |
| `toDeck` | `src/decks/hp/deck.ts` |
| `authorDeck` | `src/decks/author.ts` |
| `expandTemplate` | `src/decks/templates.ts` |
| `interactProblems` | `src/decks/interact.ts` |
| `readiness` | `src/decks/hp/hooks.ts` |
| `openChart` | `src/ui/bigtime/open.ts` |
| `runFeature` | `src/ui/shell/features.ts` |
| `showRows` | `src/ui/shell/show-rows.ts` |
| `occlusionOf` | `src/scene/procedures/copied/procedure-names.js` |

## The kidney tiles (built 11 Dec 2026, used by no slide yet)

A slide's `tiles` may list four kidney readings, from the engine's kidney record (`metrics.kidney`, carried in each state's fingerprint; the same numbers Tests > Kidney prints):

| key | name (short) | unit | word and bar |
|---|---|---|---|
| `una` | Urine sodium (Urine Na) | mmol/day | "Retaining" under 75, "Meets target" from 75 (the balance target is 78, the Kidney card allows 3 either side); bar ticks at 75 |
| `renin` | Renin | × normal | "Normal" within 0.9 to 1.1, "Raised" above, "Low" (gray) below; ticks at 0.9 and 1.1 |
| `renalPerf` | Renal perfusion pressure (Renal perfusion) | mmHg | number only, plain track: renal artery less renal vein, not the APP tile (`rpp`) |
| `rbf` | Renal blood flow (Renal flow) | L/min | number only, plain track |

They read like every other tile: `tiles: ['una', 'renin']`, `key`, `delta` all work. The decompensated preset reads 78 on its diuretic; turn the diuretic off and the numbers move at once and over the days (urine sodium 22 on the instant, 26 at day 1, 70 at day 30; renin 6.0, 5.3, 2.6), and a TIPS lifts urine sodium to 103 on day 1 and lets renin fall to 1.7 by day 30. Tests: `tests/kidney-tile.test.ts`.

A tap's kidney shows only a day later, so a slide that does a paracentesis can carry a compare row that changes the tap: `compare: [{ label: 'At paracentesis', own: true }, { label: 'Next day, no albumin', action: { kind: 'paracentesis', albumin: false }, days: 1 }, { label: 'Next day, albumin', action: { kind: 'paracentesis', albumin: true }, days: 1 }]`. A button's `action` is laid on the slide's own action of the same kind; the slide is lived again from the slide before's state with it, then the button's `days` (`ui/talk/variant-state.ts`), so the slide's own state and every number after it stay as they were. Used on Ascites `lvp` and Albumin `tap`; test `tests/compare-action.test.ts`.

## Checks to run

`npx tsc --noEmit`, `node scripts/lint.mjs`, and `node --test tests/deck-*.test.ts tests/decks-all-play.test.ts tests/say-lines.test.ts`.
