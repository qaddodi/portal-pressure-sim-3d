# Snapshot: fast, full-quality screenshots (`npm run snapshot`)

A batch of complete browser screenshots of the 3D app (the figure with its shading, depth of field, blood-flow marks and labels, plus the cards, charts and the glass blur over them),
taken on one warm page per screen size. Every picture is tied to a state the page vouched for: the picture is written only if the page says "this is the state you asked for, it
is still, and the figure has not drawn since", and says it again after the browser's screenshot.

Trusted local or preview builds only. It is a debug tool: `?capture&snapshot` is mounted in `src/main.tsx` behind `DEBUG && isPreview()`, and the live build does not contain it
(`tests/live-no-debug.test.ts`).

## Run it

```
npm run snapshot                                   # the smoke set, 1200 x 820, pixel ratio 1
npm run snapshot -- --set slides                   # slides of the talks (a chart, a profile, a case, a held-back answer)
npm run snapshot -- --set micro                    # the Lobule and the Sinusoid (its own batch: minutes on the first visit)
npm run snapshot -- --device iphone-17-pro         # a repository device (see src/ui/debug/devices.ts)
npm run snapshot -- --benchmark --shots 20         # the baseline: probes, Playwright against CDP, warm repeats
npm run snapshot -- --base https://qaddodi.github.io/portal-pressure-sim-3d/preview/   # a deployed preview, no local server
```

With no `--base` a dev server of this checkout is started. The browser is Playwright's pre-installed Chromium on the software renderer (`--use-angle=swiftshader-webgl`): the figure
is drawn in full, only slowly (about 1 to 3 frames a second), which is why waits end on what the app reports and never on a guess. Pictures go to `/mnt/project-files/snapshots/<run>/`
when that folder exists, else `look/snapshots/<run>/` (git-ignored). A run writes one PNG and one JSON per shot, `run.json` and `index.html` (a contact sheet: baseline, candidate,
difference, and the failure reason of a target that was not taken). Never upload them as Actions artifacts.

## What a request is

`window.__snapshot` (`src/debug/snapshot/mount.ts`) has `prepare(target)`, `verify(ticket)`, `release(ticket)`, `facts()`, `stats()`, `trace()`. One request owns the page at a time (a second
`prepare` is refused as `busy`). A request walks the phases in order, each with its own deadline: **reset** (close what the target does not want), **model** (the patient through the app's own load;
the worker confirms the pause), **ui** (look, view, the Tests card, the orbit; for a slide the talk is opened or walked to), **settle** (nothing is arriving: camera, cards, fonts, labels, the
painted chips against the names' keep-out list), **commit** (one figure draw that belongs to the request, then the labels' pass after it), then a **quiet** wait (the clock sleeps and no draw
comes for 24 ms).

**Time (12 Dec).** A body or slide request runs the page's own time 200 times faster (`fastClock`, host-lib.ts: clock scale, skip mode, CSS transitions at 1 ms, finite Web Animations finished),
so every glide, fade and page timer lands within a frame. Every wait is on an event (the clock's frame, the loop going to sleep, a card's DOM change, the worker's answer) or a real
deadline, never a fixed pause. The microscopy views keep their own pace. A late answer from an old phase finds its request gone and changes nothing.

The ticket carries the draw count and four keys (render, model, layout, view and patient). `verify` after the screenshot compares all of them; any change, including one more figure draw,
means the picture is not written.

## Targets

- **body** (`{id, preset, view: anatomic|circuit, look, orbitDeg, panel: none|pressure, chevrons}`)
- **slide** (`{kind: 'slide', id, deck, slide, beat: n|'rest', hides: [...], look, chevrons}`): the talk is opened at the slide the way a link opens it, or walked to by the presenter's own
  Next and Back; the page checks the deck, the slide id it resolved, the stop and beat, that the cards are up and the cover gone. `hides` are words that must not be on the screen (an
  answer held back on a question's beat): the page refuses with `answer-visible` if one is.
- **micro** (`{kind: 'micro', id, preset, view: lobule|sinusoid, stain, look, chevrons}`): the parts are made once per page; the first visit has its own long deadline and logs the
  preparation's stage; an error thrown by the scene ends the wait at once with its stack.

Unknown fields, unknown presets, views, looks, decks, slides, beats, bad ids (no path separators) and duplicate output ids are refused by name before a browser starts
(`src/debug/snapshot/targets.ts`, `tests/snapshot-targets.test.ts`).

**Not supported, by name.** A slide whose instrument is a moving trace (`vitals`, `trace`, `doppler`, `endo-scope`, `eus-ppg`, `ir`) or whose figure plays a time-lapse is refused with
`unsupported-moving`. No still of a moving trace is a true picture of it, and no fixed fixture exists to make one honest. Procedures that run timed on the engine are waited for to their
end (`morph`) and then taken paused.

## Why it is not just "screenshot after a wait"

See `HANDOFF.md` and the memory note `snapshot-tool-12dec` for the findings. In short: the clock's stall rule makes glides take dozens of slow frames on a software renderer, so the
page runs the clock's own skip mode from the `ui` phase to the end of the quiet wait; the flow marks' easing is finished by one `finishFlow()` step; the background slot is parked for the
request (a lobule build draws frames of an unchanged picture for minutes); the figure's keep-out boxes for the chips are read again until they are the painted chips.

## ?audit's capture on this method (12 Dec)

`?audit=frames&capture=1` (the Mac's outer page, Capture) and `?audit=here` (Capture all decks) take their slides through the same host, in the person's own browser on the real GPU
(`src/ui/debug/audit/capture-fast.ts`, pure parts in `capture-fast-plan.ts`, `tests/capture-fast.test.ts`). The page builds the API with `createSnapshotApi()` (mount.ts; the `?capture&snapshot`
page flag is not needed, and no second coordinator exists in a capture frame). Per slide: `prepare` (page time 20x, the figure not drawn, one draw at the commit), the screen drawn into the picture
by the capture's own `drawShot` while the ticket is held, `verify` (no figure draw and no move since), `release`; a picture that fails the check is taken once more. The zip is the walk's: a folder
a talk, a JPEG and a JSON a picture, contact sheets, `README.txt`, and `timing.csv` (one line a picture: real ms of the whole item, the request, the screen draw, the check, each phase, the
figure draws). Default on; `&fast=0` (or the "Fast (snapshot method)" box off) is the older walk, which is also what a page that cannot start the host (no figure drawn in 60 s) falls back to,
said in the README. Not taken on this method: a slide's choice pictures, a phone's second view, the title and check stops, and the slides the tool refuses as no still (`unsupported-moving`,
`perpetual-motion`, listed as skipped in `timing.csv` and the README). A slide is taken on every beat (a picked slide: its last beat).

**No playback, no live drawing (12 Dec, his rule: "when I'm auditing I don't want anything to render on screen but the audit menu and loading bars").** While the fast capture runs, a
curtain (`capture-curtain`, `data-capture-skip`) covers the app and only the audit panel shows (in a frame with no panel, one line of status). `createSnapshotApi({ liveDraw: false })` makes the
host never draw the live view: the commit lets two frames of the page run (cards and names place themselves) and draws nothing, and the drawing gate stays shut until the run ends. A picture's one
figure draw is `figureShot.take(..., { restore: false, timed: true })`, made in the task it is read and not drawn again at the resting size. The DOM must still be laid out by the browser to be
measured (the cards are the app's own DOM), and one GPU draw per picture plus its read back cannot be avoided; both are timed.

**What the zip says about time.** `timing.csv`: per picture, real ms of the request (reset, model, ui, settle, commit, quiet), the page's own frames in it (engine, tween, camera, tags, the labels'
layer and solve: the clock's ledger hook, `createCostMeter`), and the picture (state record, GPU draw to the finish, read back, the cards' boxes and styles read, pictures loaded, 2D paint, thumbnail,
encoder). `timing-summary.txt`: the run's own steps (talks read in, host started, first talk opened, slides, files written) and, per step, sum, mean, median, 90th percentile and worst, with
the five slowest pictures. The encoder and each talk's contact sheet and storage write run behind the next picture (async), not in the loop.

## Failure tests

`tests/snapshot-*.test.ts` (Node, controlled promises): unknown preset, false load, stale response, concurrent request, timeout, missing target, failed cleanup, not converged. The
page-side ones (late font, missing asset, context loss) are driven by `scripts/snapshot.mjs --failures`.

## Benchmarks and limits

Filled in by the last run of `--benchmark` (README section below).
