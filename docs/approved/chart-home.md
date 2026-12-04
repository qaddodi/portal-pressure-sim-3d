# The Chart is the one home for the patient's course (approved by Mohammad, 2 Dec 2026)

Mock: `mocks/chart-timescale/2-one-home-iphone-mac.png` (project files). Plan: the Chart across time scales (workstream 5, "One home").

## What it is

One sheet, titled **Chart**, holds everything about the patient's course. History's story is its list; **What happened** is retired; History no longer has a panel of its own.

Its buttons follow the button system (`docs/approved/buttons.md`, owner's pick B "Ink", 2 Dec 2026), which replaced Done, the foot pair and the small Play the case over the list:

- **Mac and iPad on its side** (anything not "compact", `bigtime/compact.ts`): the chart on the left; **Undo** and **Redo** are two icon buttons at the right of the chart's head (on an iPad, or any main column 760 px or narrower, the scales take a row of their own under the title). The side column's head holds the one two-part control **Story | What to graph** and the **X**. Story is History's chapters and cards, oldest first. Both parts stay drawn; the one not chosen eases out, so the story keeps its place while What to graph is up. **Play the case** (a model patient, not while its case plays) is the one primary, across the column's foot.
- **iPhone portrait** (superseded by S1 A below, 3 Dec 2026) (and any screen under 760 x 520, or sheet mode): the chart on top with Undo, Redo and the X in its head; under the chart **Story | What to graph** and the chosen pane (What to graph keeps the standard row height and scrolls), and Play the case across the foot. Nothing is raised over the chart.

## How the pieces talk

- The Story is History's own view (`timeline/story-view.ts`), unchanged in what it says: key-day cards, quiet runs, chapters, "Day N" headings, the readings before and after, the days ahead of the figure veiled, Play the case for a model patient.
- **Scrolling the story moves the chart's playhead** (`useBig.pin`), bringing its day into the window if it is outside. **A pin the chart makes** (a tap on a mark or on the plot, an arrow key) **eases the story to the moment at that day**. The story's own pin never scrolls it back (`own`).
- **Show on the figure**, **Compare with now** and **Play the case** close the sheet first (it covers the figure), then act. **Undo** and **Redo** are the play bar's own features, so a case still asks first.
- The Story opens at the moment the figure is at, the playhead on its day.

## One entry

There is one control, **Chart**, and it is the same on every device (Mohammad, 2 Dec: "are we not unifying everything? just whatever is better and unified"). The separate History button is gone: the top bar's slot that was History is Chart (chart icon, with the course's count), the play bar's History and Chart buttons are one Chart button, the phone's readout word is Chart, Settings' History row and the menu's History link are Chart. They all open the same sheet through one feature (`'chart'`, `history/bind.ts`) and one door (`bigtime/open.ts`): `toggleChart()` opens it the way it was left (Story the first time) and closes it when it is up; `openChart({ side, win, preset })` is for callers that name a side, a window or a preset (a case's look, the audit's captures).

No control opens the Chart over its own content: nothing raises What to graph over the chart, because that would hide what was just asked for; it is the second part of Story | What to graph on every device.

Settings no longer has a History page, and the "Back to ..." door between History and the chart is gone (nothing goes to History and back). The tutorial's words and its two PDFs say Chart.

## Rules the tests pin (`tests/chart-home.test.ts`)

No surface renders What happened or a History panel; every Chart control opens the same sheet through the one door, and no control is named History; every History action is reachable from the Story; the story and the chart's playhead follow each other by the one pin.

## Chart mocks S1 to S4 (approved by Mohammad, 3 Dec 2026)

Mocks (project files): `reviews/2026-12-02-chart/mocks/` (`S1A-iphone-18-pro.png`, `S1-iphone-18-pro-max.png`, `S2-iphone-18-pro-sideways.png`, `S3-S4-mac.png`, `S1-S3-ipad.png`); the audit is `reviews/2026-12-02-chart/RECS.md`.
The layout before these picks is commit `c9c24491` (the chart on top with Story | What to graph under it on a phone; lane titles carrying name and number; words at each line's end; every event a full-height line).
His words: "A looks good" (S1, 2 Dec, 9:41 PM Eastern), then "Do what you recommend" (9:44 PM) for S2, S3 and S4, built everywhere. iPhone means the 18 Pro (402 x 874) and Pro Max (440 x 956).

- **S1 A, the pages:** on a phone held upright and on an upright iPad (the "compact" Chart, `bigtime/compact.ts`) the **Chart**, the **Story** and **What to graph** each take the whole sheet, under one three-part switch **Chart | Story | What to graph** at the sheet's foot. Play the case sits at the Story's foot. The pages crossfade; on Story and What to graph the head's presets and reading ease shut (the title, Undo, Redo and the X stay). The sheet opens on Chart each time.
- **S2, sideways iPhone:** a phone held sideways (874 x 402, 956 x 440) is not compact: it gets the Mac's chart with its side column (270 px, Story | What to graph, Play the case at its foot), and the sheet takes the whole screen, 6 px in from the safe edges. The top bar and the dock ease out while it is up and ease back when it closes. The window's words in the head are not shown there (as in the mock).
- **S3, one reading per line:** lane titles are names only. The reading of each line (name and number, bold) sits in the title row beside the moment's line: the crosshair while one is held, otherwise the window's right edge. Readings go to the right of the line when they fit, otherwise to the left, and what still does not fit is "+N". The words at each line's end are gone (the end dots stay) and the plot runs to the card's edge.
- **S4, event lines:** only the learner's changes (a medicine, a TIPS, a paracentesis) draw a line with its words. The model's own events are short marks on the axis in their severity ink.
- **Differences from the mocks:** with no crosshair the title row reads the window's right edge (the mocks showed a held crosshair); the pages crossfade and the head eases shut (a still picture cannot show it); the upright iPad gets A too, as it runs the same compact code.
- **Not chosen (mocks only):** S1 B (the Chart with a Story sheet raised over it), S5 (a solid card instead of the approved glass), S6 (plain event names: his clinical call), S7 to S12.
- Tests: `tests/chart-home.test.ts` (which sizes get the pages and which the side column), `tests/bigtime.test.ts`, `tests/chart-one-clock.test.ts`, `tests/chart-one-number.test.ts`.

## Cut-off words in a short lane (approved by Mohammad, 3 Dec 2026)

His pick on the card "When a chart lane is too short for 'CSPH 10' and 'Bleed risk 12', what should show?": **"Taller lane for its words"**.
- A lane with cut-offs (HVPG and PPG: "CSPH 10", "Bleed risk 12"; shunt, platelets, MAP, varix, encephalopathy risk, stiffness) is at least as tall as its words need (`cutsNeed`, `bigtime/frame.ts`): every cut-off line keeps its full word, under its line where that fits in the lane, else over it, never with any dotted line through it and never in the lane's title row. The words are the approved ones, unchanged.
- The cost he accepted: on a phone fewer lanes fit at once, and the ones left out are said under the axis ("N more chosen: no room, turn one off"). On the sideways iPhone 18 Pro the chart shows pressures and the HVPG lane (80 px); before, it showed pressures, a 34 px HVPG lane with no room for its words, and ascites.
- Rejected: "Short numbers at line end" (10 and 12 alone at each line's end) and "Line alone where no room" (the build in `883e68c1`, where a short lane's dotted lines stood without their words).
- Tests: `tests/bigtime.test.ts` (every cut-off line keeps its word and none runs through a word, every look, width and height, with and without a crosshair).

## The HVPG lane leaves its number to the header (4 Dec 2026)
His standing rule that day ("no redundant headers and wasted space", "ALL CARDS get this"; bug hunt W6): with no crosshair down, the lanes read the window's right edge, the header's own moment, and the header's hero already prints the HVPG large. The HVPG lane's title row then says its name alone; with the crosshair on another moment it reads that moment's HVPG as before. Every other line's reading in its title row is unchanged (S3). Code: `bigtime/frame.ts` (the `hv` part). Test: `tests/chart-hvpg-once.test.ts`.
