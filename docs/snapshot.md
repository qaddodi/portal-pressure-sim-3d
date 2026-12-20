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
npm run snapshot -- --set slides --only circ-ladder --profile   # one slide, the main thread's CPU profile over its prepare (top functions and files printed, .cpuprofile beside the PNG)
npm run snapshot -- --set slides --only circ-ladder --trace     # one slide, Chrome's timeline over its prepare (the main thread's, the GPU's and the compositor's long events printed, .trace.json beside the PNG)
npm run snapshot -- --talk ncph --count 13 --passes 2           # warm throughput: slides 1..13 of one talk in a row at rest, twice on one page; each pass prints median, p90, fastest and slowest prepare (--from k starts later)
```

With no `--base` a dev server of this checkout is started. The browser is Playwright's pre-installed Chromium on the software renderer (`--use-angle=swiftshader-webgl`): the figure
is drawn in full, only slowly (about 1 to 3 frames a second), which is why waits end on what the app reports and never on a guess. Pictures go to `/mnt/project-files/snapshots/<run>/`
when that folder exists, else `look/snapshots/<run>/` (git-ignored). A run writes one PNG and one JSON per shot, `run.json` and `index.html` (a contact sheet: baseline, candidate,
difference, and the failure reason of a target that was not taken). Never upload them as Actions artifacts.

Slides land directly (12 Dec): the runner's page is seen by nobody, so the camera lands each move in its next frame, the names are solved whole and fully in, and the
vessels' tubes are rebuilt whole (the host's `direct`, the same as the audit's capture behind its curtain). Add `&paced` to the page address to keep the app's own glides and fades.
The page runs at 100x page time with no skip substeps; every step that reads the time caps a stalled frame with `clock.hitchCap` (lint rule `fixed-stall-cap`), and every
per-frame CPU budget reads real time (`clock.nowReal`).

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

**Moving slides (13 Dec).** The runner's page (`npm run snapshot`) still refuses a slide whose instrument is a moving trace (`vitals`, `trace`, `doppler`, `endo-scope`, `eus-ppg`, `ir`) or whose figure plays a
time-lapse, as `unsupported-moving`. The audit's capture (`?audit` Capture, the `direct` host) takes them both:

- **A time-lapse slide has two rests, and the days are never played.** The target carries `lapse: 'start' | 'end'` (`SlideTarget.lapse`; a slide that plays days is refused without it). `src/decks/hp/lapse-view.ts` is the seam:
  the host sets the view before the page moves to the slide, and the talk's link (`src/decks/hp/link.ts`, `sync`) then shows that rest instead of what a person's Next would do. `end` is where Back leaves a
  slide (`showLapseEnd`: the counter at its last word, the figure at the slide's own state); `start` is day 0 (`readyLapse`: the counter and tiles at their first reading, the figure put on the state the days
  begin from by a morph of no length, the camera at the slide's own framing, no `waiting` days). A slide already up is moved from one to the other by `showLapseView`. The plan (`capture-fast-plan.ts` `lapseStartOf`)
  takes the plain picture of every beat at `end` and one extra `-start` picture after the slide's first (a picked slide: its last beat, both). Nothing runs on the engine's disease clock, so nothing moves.
- **A slide with a moving instrument is taken with page time frozen.** The model is paused by the pin as for every slide, so the Doppler, the vital signs and the beat trace draw from the engine's kept record (`feed.backfill`),
  not from a running trace. From the commit to the end of the picture the host calls `clock.freeze(true)` (`now()` and every frame's time stand still, `dt` and `motionDt` are 0, the clock's own timers are real-time so nothing
  waits on it) and pauses the running CSS and Web animations; a press or a second pass thaws it, and the end of the request puts everything back. The ticket and the picture's json say `frozen: true`. Under the capture's
  still mode the Doppler's noise floor keeps one view of its texture (`spectrum-gl.ts`), so two takes have the same grain.

Procedures that run timed on the engine are waited for to their end (`morph`) and then taken paused.

## Procedure steps (12 Dec)

A slide that plays a procedure (a catheter, a needle, a scope, a balloon: `procedure` in the talk's data, 25 slides and 81 steps in the talks) has a picture at the end of every step, as well as the slide as it opens. A person
reaches step k by pressing Next: the procedure link (`src/ui/deck/procs-link.ts`) takes the key before the talk moves on, the first Next puts the catheter in to step 1's stop and each Next after it plays exactly one step.
The tool does the same: a slide target with `step: k` (0 the first, on the beat the link plays on: the first beat that shows the slide's own words) presses the talk's own Next from the slide as it opens
(`host-proc.ts`, the rule in `proc-walk.ts`), waits for the figure's sequence to stand on step k's stop with the card's ring and fill on it, then lands the model's state (the pin) and waits for the page to be still as for any
slide. A reading played after the run (TIPS, then its gradient) is steps on the same card. The audit's plan (`capture-fast-plan.ts`, `static/pictures.ts`) puts the step pictures after the beat they play on, numbered
on from it (`4.3`) and named `...-step-2.jpg`, with `procedureStep` and `procedureSteps` in the picture's JSON; a picked slide takes its last beat and every step.

Checks: a Next the link would not take leaves the slide, so it is never pressed (a procedure that cannot play on this patient, a figure not on the body, a Next the link would pass: `procedure-cannot-play`,
`procedure-off-body`, `procedure-will-not-step`); a press that moved the talk is `procedure-left-slide`; a figure that stops changing before it lands is `step-stuck`; the commit checks again that the card says step k and
nothing moves (`step-not-reached`), and the ticket's layout key holds the procedure's phase, step and ring, so a step that plays after the picture fails the check after it. A retake of a slide that stands past the step
leaves the slide and lands it again, before its procedure. Slides whose instrument is a moving trace are still refused as a whole, steps included. `npm run snapshot -- --set steps` takes one TIPS slide's four steps.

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
said in the README. A phone's slide with two views (upright: `-untucked` and `-tucked`; on its side: `-teaching` and `-instrument`) is taken twice, the second as its own request with `dock: true` on the target (`useUi.setDocked`), and a whole-talk run also takes each talk's title and check stop (a slide target with `edge: 'title'|'check'`, `slide` the same word). Not taken on this method: a slide's choice pictures (until its own change lands), and the slides the runner refuses as no still (`unsupported-moving`,
`perpetual-motion`; the audit's capture takes the moving ones, see above). A slide is taken on every beat (a picked slide: its last beat).

**No playback, no live drawing (12 Dec, his rule: "when I'm auditing I don't want anything to render on screen but the audit menu and loading bars").** While the fast capture runs, a
curtain (`capture-curtain`, `data-capture-skip`) covers the app and only the audit panel shows (in a frame with no panel, one line of status). `createSnapshotApi({ liveDraw: false })` makes the
host never draw the live view: the commit lets two frames of the page run (cards and names place themselves) and draws nothing, and the drawing gate stays shut until the run ends. A picture's one
figure draw is `figureShot.take(..., { restore: false, timed: true })`, made in the task it is read and not drawn again at the resting size. The DOM must still be laid out by the browser to be
measured (the cards are the app's own DOM), and one GPU draw per picture plus its read back cannot be avoided; both are timed.

**What the zip says about time.** `timing.csv`: per picture, real ms of the request (reset, model, ui, settle, commit, quiet), the page's own frames in it (engine, tween, camera, tags, the labels'
layer and solve: the clock's ledger hook, `createCostMeter`), and the picture (state record, GPU draw to the finish, read back, the cards' boxes and styles read, pictures loaded, canvas paint, thumbnail,
encoder). `timing-summary.txt`: the run's own steps (talks read in, host started, first talk opened, slides, files written) and, per step, sum, mean, median, 90th percentile and worst, with
the five slowest pictures. The encoder and each talk's contact sheet and storage write run behind the next picture (async), not in the loop.
The encoder is a worker (`src/ui/capture/picture-encode.ts`, `picture-encode-worker.ts`, `picture-encoder.ts`, 12 Dec; Settings > Capture screen uses the same one since 13 Dec): the screen is copied as a bitmap inside the shot's own call and encoded there, because Safari's `toBlob` encodes on the page's
thread (`enc_start_ms` was a steady 76 to 159 ms a picture on his iPhone run). Until the worker says it is ready, and where a browser has no worker or no OffscreenCanvas encoder, a picture is encoded
on the page as before; the README says how many went each way.
In the model phase the direct apply starts the model's pin in the step of the pointer write (`applyPos`'s `written`), so the worker's answer and the frame that confirms it arrive while the page renders the slide;
a saved state the page sends later is still put back after the landing.

## One deadline per picture, numbers prepared first, speed failures counted apart (13 Dec)

His iPhone capture of f485b9bd: Landmark trials 14 took 54.8 s of a 98 s run. The deck was not baked in that build, so its states came off the second engine one slide after the other, and each wait of the
picture began its patience again (6.5 s on the card's numbers, 15 s in the model step, 15 s in the settle step, 15 s in the retake). The report called it a clean picture.

- **One deadline** (`src/debug/snapshot/deadline.ts`, `host-lib.ts` `stillNow`): every still check of a picture, its retakes and the presses of its choices charge the real time they wait to one allowance
  (`WAIT_CAPS.data`, 15 s; camera and the rest keep their own smaller caps inside it). A wait that finds nothing left fails the picture with code `deadline` and the dependency named ("a chart's numbers (...),
  behind the deck's states: 6 of 20 states worked out; this build holds no baked numbers"). A `deadline` failure is never retaken (`NOT_RETAKEN`). `beginPicture`/`endPicture` on the snapshot API bracket a picture.
- **Prepare first** (`prepare-deck.ts`, `capture-prepare.ts`): before a talk's first picture the capture waits for its states (`ensureStates`) and then starts the charts' numbers the cards would ask for
  (curves and courses `warmCurve`, the menu, the ladders, the all-patients chart), a few at a time. Each is kept by the card's own key, so the card that mounts for the picture and a retake find the finished
  answer. The time is the run steps `prepare_states` and `prepare_charts`, and the README says per talk where its numbers came from; a talk that is not baked is named as not a benchmark.
- **Performance failures** (`perfOf`, `perfLines`): a picture taken only after a failed try, or after waiting `SLOW_WAIT_MS` (1 s) on one dependency, is counted apart in the README and the timing summary,
  with the dependency and the time lost; `timing.csv` has `waited_ms`, `perf` and `waited_on`.

## Failure tests

`tests/snapshot-*.test.ts` (Node, controlled promises): unknown preset, false load, stale response, concurrent request, timeout, missing target, failed cleanup, not converged. The
page-side ones (late font, missing asset, context loss) are driven by `scripts/snapshot.mjs --failures`.

## Benchmarks and limits

Filled in by the last run of `--benchmark` (README section below).

## Static method: audit without the app (12 Dec, part 4)

His rule: `?audit` shows only the menu and the progress bars. What each page loads before Capture is pressed (read from the static import graph, `tests/audit-outer-light.test.ts`):

- **`?audit` / `?audit=frames` (a Mac, or `pointer: fine`): the outer page.** `entry.ts` opens it before `main.tsx` is fetched, so no app boots and no engine worker starts (the app
  runs only inside the frames, on Start or Capture).
  It was still parsing 604 modules (440 of the 3D scene, 30 of the engine) because `outer.ts` read `buildInfo` from `packet/sources.ts`, which imports the scene, the engine, the
  stores and the watch tools. `buildInfo` is now
  its own file (`src/ui/debug/build-info.ts`, which `sources.ts` re-exports): the outer page's static graph is 27 modules, none of them the app. Proven by reading and the node
  test; the page itself was not opened.
- **The Capture controls** (`capture-outer.ts`, the deck and case lists) are a chunk read in right after the menu is on the page. Its graph is still 374 modules (deck registry ->
  `decks/hvpg.ts` -> `hp/lapse.ts` -> `engine/boot.ts`,
  and `request/world.ts` -> `looks/looks.ts` -> `scene/lenses/pressure-ramp.ts`): it loads after the first paint, not before it. A deck list that needs no engine would need a light
  index of the talks (id, title, slide count)
  written at build time, and the pressure-ramp / look table split from the scene; not done, because it cannot be verified without opening the page.
- **`?audit=here` (a touch screen, or `=here`): the whole app boots.** `entry.ts` starts the engine worker and fetches `main.tsx`; `start()` builds the scene, waits for fonts,
  engine and baked skins, renders `<App/>` under the
  splash, and only then `mountDebug()` imports `audit/page.ts`, whose menu is built on the live app (`loadAllDecks`, `builtinDecks`, `runHere`, the clock's drawing gate and a
  curtain over the app). Nothing in that menu is
  shown until all of this is done. Deferring it needs: (1) a menu shell for `here` in `entry.ts`'s `plain()` (same `plainPage()` and styles wait), built from the pieces that need
  no app (status, bar, the Method and Speed
  rows, the `what`/`picker` lists from a light talk index); (2) Capture and Run import `./main.tsx` on demand and then hand the same elements to `mountAudit` (so the curtain and
  `hush()` run from the first draw);
  (3) the `?audit=capture` and `=run` children keep today's path (they are the app in a frame). The risk is the stylesheet order `main.tsx` fixes by its first imports (`tests/css-
  same-selector.test.ts`), which any
  early import of `page.ts` (818 modules, the app inside) would break; hence the shell must not import it. A browser run is needed to see that the snapshot host still finds the
  figure drawn after a late boot.
