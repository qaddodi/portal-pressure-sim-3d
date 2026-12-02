# The Chart is the one home for the patient's course (approved by Mohammad, 2 Dec 2026)

Mock: `mocks/chart-timescale/2-one-home-iphone-mac.png` (project files). Plan: the Chart across time scales (workstream 5, "One home").

## What it is

One sheet, titled **Chart**, holds everything about the patient's course. History's story is its list; **What happened** is retired; History no longer has a panel of its own.

- **Mac and iPad** (anything not "compact", `bigtime/compact.ts`): the chart on the left; the side column holds a recessed two-part control **Story | What to graph** and **Done**. Story is History's chapters and cards, oldest first, with a quiet row **Undo · Redo** under it. Both parts stay drawn; the one not chosen eases out, so the story keeps its place while What to graph is up.
- **iPhone portrait** (and any screen under 760 x 520, or sheet mode): the chart on top, the Story scrolling under it, and two raised foot buttons: **What to graph** (raises a sheet over the story, with its own Done and grab bar) and **Undo · Redo** (one raised pair, each word its own button, grey when there is nothing to undo or redo).

## How the pieces talk

- The Story is History's own view (`timeline/story-view.ts`), unchanged in what it says: key-day cards, quiet runs, chapters, "Day N" headings, the readings before and after, the days ahead of the figure veiled, Play the case for a model patient.
- **Scrolling the story moves the chart's playhead** (`useBig.pin`), bringing its day into the window if it is outside. **A pin the chart makes** (a tap on a mark or on the plot, an arrow key) **eases the story to the moment at that day**. The story's own pin never scrolls it back (`own`).
- **Show on the figure**, **Compare with now** and **Play the case** close the sheet first (it covers the figure), then act. **Undo** and **Redo** are the play bar's own features, so a case still asks first.
- The Story opens at the moment the figure is at, the playhead on its day.

## One entry

There is one control, **Chart**, and it is the same on every device (Mohammad, 2 Dec: "are we not unifying everything? just whatever is better and unified"). The separate History button is gone: the top bar's slot that was History is Chart (chart icon, with the course's count), the play bar's History and Chart buttons are one Chart button, the phone's readout word is Chart, Settings' History row and the menu's History link are Chart. They all open the same sheet through one feature (`'chart'`, `history/bind.ts`) and one door (`bigtime/open.ts`): `toggleChart()` opens it the way it was left (Story the first time) and closes it when it is up; `openChart({ side, win, preset })` is for callers that name a side, a window or a preset (a case's look, the audit's captures).

No control opens the Chart over its own content: on a phone nothing raises What to graph over the chart, because that would hide what was just asked for; What to graph is the foot button there, and the second tab beside the figure.

Settings no longer has a History page, and the "Back to ..." door between History and the chart is gone (nothing goes to History and back). The tutorial's words and its two PDFs say Chart.

## Rules the tests pin (`tests/chart-home.test.ts`)

No surface renders What happened or a History panel; every Chart control opens the same sheet through the one door, and no control is named History; every History action is reachable from the Story; the story and the chart's playhead follow each other by the one pin.
