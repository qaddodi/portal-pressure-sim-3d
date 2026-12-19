# Charts in the speaker notes (approved by Mohammad, 1 Dec 2026)

Reference: `notes-charts-A.png` (this folder), the mock he approved. In project files it is `reviews/2026-12-01-print-notes/illustration-in-notes-hvpg9.png`, with the chart
sheet `illustrations-app-charts.png` beside it. Review and mocks are in `reviews/2026-12-01-print-notes/RECS.md` (rec 8).

Code: `src/ui/charts/svg.ts` writes a chart's frame as SVG. `Chart.tsx` (ChartEnv `print`) has every chart write its frame instead of drawing it. `src/ui/deck/notes-charts.ts`
renders each slide's data card to markup with its charts set to print. `src/ui/deck/handout.ts` places the pictures. Tests: `tests/charts-svg.test.ts` and `tests/notes-charts.test.ts`.

## His words
- 1 Dec 7:53 AM ET: "How about also illustrations in the notes? Somehow from the engine or visuals? Think about it"
- 1 Dec 8:16 AM ET, on the mock: "I love the charts and figures in notes. Do it."

## Traits (the spec)
- Each slide's own chart, the one its data card draws. It is built by the card's own code from the card's own inputs (the slide's numbers), never redrawn by a second hand.
  The picture can't go stale or disagree with the card, and a profile's PPG on paper is the On screen panel's PPG (test).
- It goes in the full notes, under the On screen panel, left aligned, about 82 mm wide on paper (340 px at most on screen). It is laid out at 330 px, the mock's width.
- The app's light look, its own palette and its two fonts. Crisp vector ink at any size, with no screenshot.
- A slide cut into parts prints its card once.
- The rest of the page is unchanged: the type, the On screen panel, Say, Background, Ask the room and the sources.

## Printed as the slide leaves them (1 Dec 2026, his words: "whatever cards we can add to the notes would be perfect to follow along")
- The HVPG monitor (`hvpg`) and the procedure monitors (`reading`: EUS-PPG, PPG by catheter, PPG through a TIPS): the tracing finished, every reading the slide takes on it
  (HvpgTool and ReadingTool start there on paper; a catheter slide prints its own step). On paper the monitor is in the app's light look, as every chart prints, not the
  bedside's black (coordinator's call, 1 Dec: one piece on the page, less ink). The same holds for every card that wears the bedside's colours, the vital signs too:
  one table, `charts/paper-ink.ts`, read by the chart palette on paper (Chart.tsx) and by the copied monitor (`ir-shims.js onPaper`). The FibroScan (`fibroscan`): its stiffness bar from the slide's own reading, with the
  platelets when the slide's tiles name them. Its elastogram is drawn on the GPU and has no picture on paper. `notes-charts.ts PRINTS_AT_END`.

## Printed from the model's recording (1 Dec 2026: "every card we can add" goes in the learner notes)
- The Doppler (all 42 slides) and the beat-by-beat record (12 slides). The build (`scripts/bake-charts.mjs`, `src/ui/charts/baked/notes-make.ts`) runs the engine's own `history` on each slide's snap and saves the
  record in `public/baked/notes-<key>-<deck>.json`, a file of its own that only the notes fetch (`notes.ts`, lazy; the talk's charts file and the first load are unchanged).
- The Doppler picture is drawn by the card's own `DopplerModel.frameFor`, given a feed and a source of its own (`DopplerSource`: probe, gate, parameters), so printing never reads or writes the live record, probe or stores
  (`tests/notes-recorded.test.ts`). The beat card takes `recorded` (`BeatCard.tsx recordedOf`). Monitors print on the app's light paper: the black plate takes the panel colour, the white ink the text colour (`print.tsx onPaperFrame`).
- A slide with no recording in the file stays off the paper as before.
- A procedure's graph (8 of the 9 slides; the ninth is the later part of a cut slide, which prints its first part's): the build replays the worker's own core on a virtual clock (`notes-make.ts onVirtualClock`), 33 ms a tick, from the state the slide lands on before the procedure (`before.snap`) through the page's own change, and keeps the readings every 0.1 s for 20 s as the live graph takes them. The run is the same every build.
- Flat Doppler pictures are slides about no flow (hepatic artery thrombosis, acute portal clot, Budd-Chiari, an occluded stent), checked against each slide's words.

## Instruments as figures (14 Dec 2026, his ask: "figures and instrument cards ... included" in the notes; no card boxes, rounded or faded, crisp, as the app draws them)
- **The Doppler** prints the app's own picture: the notes run the spectrum's shader (`ui/tests/doppler/spectrum-gl.ts`, 2D's line shader and display pass) once into a canvas of their own at 3 device pixels a CSS pixel
  (`print-gl.ts`, a JPEG) from the recording the build made, so the paper has the app's grain, band and wall filter (the vector stand-in laid stripes). It is the app's black monitor with its corners rounded to the card's own;
  the scale, baseline, probe name and settings stay vector text over it. No WebGL2 (a node test, a device without it): the stand-in from shapes as before (`dopplerPaperFrame`).
- **The pressure tracings** (HVPG free / wedged / gradient, EUS-PPG, PPG by catheter) print on the page's own ground: the monitor's rounded plate is left off (`notes-charts.ts onThePage`), so the tracing stands as a plot does.
- **Captions** are a textbook's: `Fig. N` and what is plotted against what, never a reading (the figure and the key line say the numbers once): `data-caption` on the svg (`Frame.caption`, `notes-charts.ts instrumentCaption`,
  the Doppler's own `dopplerCaption`: the mode, the vessel the probe samples, velocity (cm/s) against time, and for the colour mode the direction colours).

## Left off, on purpose
- The other Tests devices (`INSTRUMENT_TOOLS` in `src/decks/charts.ts`, one list: the abdominal ultrasound, the scope and its wall view) . Their trace is the model's own seconds recorded live, or a picture drawn on the GPU. At rest they are an empty
  monitor ("Acquiring…") or a graph stopped at its start. `notes-charts.ts playsLive`.
  (1 Dec: f299cd7f kept its own short list and printed empty Doppler and FibroScan pictures, 5 of them on the Stiffness core talk; it now reads the one list.)
- Criteria lists and tables print as words (their words are in On screen), except the criteria cards that draw a chart (the Child–Pugh score, the Baveno rule chart).

## Coverage (1 Dec, all 42 talks)
Every chart card on every slide of every talk prints its picture: 366 of 553 slides (336 before the monitors and the FibroScan bar). The rest are 80 live devices,
monitors and graphs, 60 slides with no data card and 47 criteria or table cards printed as words (`tests/notes-charts.test.ts` walks every talk).

## Proportions (1 Dec 2026, his words: "For the printed notes make sure the proportion of the cards make sense")
- Every picture keeps its card's own shape: the SVG's box, its viewBox and an explicit aspect ratio say the same, and the page sets only its width (its column), never a height.
- One scale: every card is laid out at 330 px, so every picture prints at the same millimetres a pixel and words of one size in two cards print the same size.
  The wide algorithm cards (score, grid, ladder: 420 px) are the exception, drawn whole and scaled to 330 (words about 7 pt).
- Every picture fits its column on Letter (the only paper since 16 Dec 2026; A4 and the iPhone sheet are history), and no word in it prints under 7 pt (`tests/notes-charts.test.ts`).

## Rejected, then reversed
- Screenshots of the 3D figure per slide (eb1a327c, 30 Nov: "those captures suck"). Reversed on 13 Dec 2026: he asked for "the actual figure from the slides now that we have a
  good capture ... if we could add figures with labels would be perfect", and picked option A of `/mnt/project-files/notes-figures-12dec/recs.md` on its card. The figures are now
  drawn on the reader's own device when Print notes is pressed, framed for paper, with the app's own names as real text: see `docs/handouts.md`, Figures. The 30 Nov screenshots
  (headless software path at half the pixels, a Mac window framed beside hidden cards, names baked into the pixels at 5 pt, one on every slide, committed files) stay rejected.

## Not built yet (his "figures": read as these chart pictures)
- An atlas plate of the 3D figure from the scene's own geometry (RECS rec 9). It is a mock first, built only after he picks one.

## Placement (1 Dec 2026)
- On paper each chart fills its column of the two-column full notes, at the width it always printed (`notes-pdf-layout.md`). The six-patient ladders print each patient's
  profile once (no phone strip, no stations line).
