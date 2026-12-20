# Split orbit (camera move 7), approved 24 Nov 2026

Mohammad, 24 Nov 02:31 UTC: "let's do the one from front side by side".

**Reference pictures** (project files, `camera-move-mocks-24nov/`): `move7-mac-slides-7-and-11.png` (three turns of both slides),
`move7-mac-slide7-front-full.png`, `move7-mac-slide11-turned-full.png`, phone: `move7-A-side-by-side.png`. Rejected: `move7-B-stacked.png`.

## Traits
- Slides only (never the free figure). Mac, iPad and iPhone. Zero stalls.
- Front view: two livers side by side in the slide's free room, healthy on the left, the slide's patient on the right.
  Each has its name above it in the slide's own type ("Healthy", "Schistosomiasis", "Right heart failure"), plain words, no pill, no box.
- The patient cards stay where they are; the figures live right of the cards.
- Both livers turn together, in sync, through the same angles: about -49 degrees, front, +49 degrees (the mock's three frames), eased, never popping.
- First slides were HVPG 7 and 11; both taken off (see below). Candidates are listed to him; none built until he picks.

## Build plan (decided 24 Nov: twin scene, only on split slides)
The scene (`CelScene`) is one object per page and reads the engine through module globals (`latest`, `live`, `patient`, `shownParams` in `src/engine/store.ts`; about 15 sites in `scene.ts`), plus the `flowRate` singleton. So:
1. `CelScene` takes a frame source (defaults to the globals); the twin gets a healthy frame from `enginePool.sequence`, its own `VesselData` texture and its own `CameraRig`.
2. Built at reduced detail, sharing geometry and textures with the main scene, only when a split slide is next or showing; built in idle slices, never inside a frame; disposed as the slide is left. A test pins the dispose (no geometry, texture or listener left).
3. Render: two scissored viewports of the one canvas, left twin, right main, one orbit angle for both (about -49, 0, +49 degrees, eased); labels above each; cards unchanged.
4. Slide field `split: { with: 'healthy', labels: [...] }` on HVPG slides 7 and 11 first.

## Built (24 Nov), shown on no slide
Mohammad, 24 Nov 06:31 UTC: slide 7 stays in the lobule and "even slide 11 is not a good use of Split View so we can save Split View for other slides". The table in `src/decks/split-slides.ts` is empty; the feature stays in the code for slides he picks (`?split=0` still turns it off). Not yet seen on screen.
- Twin scene `src/scene/twin/` reads a fixed healthy frame (`model-source.ts`), draws into the page scene's own render target in its own scissored region, no canvas of its own.
- Driver `twin/split.ts`: a slide in `src/decks/split-slides.ts` asks; the twin is made in a quiet slot after the camera lands, the cut sweeps in from the left (700 ms), the turn plays once
  (-49, +49, front, 2 s a leg, both cameras sent to the same shot) and then rests at the front; leaving the slide disposes the twin.
- Names over the figures: `twin/SplitLabels.tsx`, plain words.
- Not yet seen on screen. Known cost: building the twin is one task (about 1.5 s in node software GL).


## Then and now (3 Dec 2026)
Mohammad, 3 Dec, from the camera-depth mocks (`/mnt/project-files/camera-depth-mocks-3dec/`, Set B): split view as "then and now" on **Meso-Rex and Cause treated**. Recompensation 1 against 11 dropped: the two figures look alike (HVPG 11.2 against 11.0), so the split teaches little there.

**Built.**
- A split slide may name an earlier slide of its talk: `split: { label, against, with: '<slide id>' }` (`src/decks/split-slides.ts`). The left figure is then that slide's patient, from that slide's own recorded state, the one its cards print and the figure eased to (`decks/hp/calc.ts` results; `src/ui/deck/split-then.ts`, `scene/twin/twin.ts recordedFrame`): the network's pressures, flows and widths (the fingerprint's `at`), the varices and stiffness (the fingerprint), the spleen's and ascites' volumes, bands and bleed (the snapshot), and the slide's parameters for the disease drawn. Nothing typed, nothing worked out again. Without `with` the left figure is the healthy liver exactly as before. While the earlier state is not in yet the slide shows no split (never the healthy liver in its place) and asks again when it arrives.
- `SPLIT` (`src/decks/overlay.ts`): Meso-Rex 8 (`months`) with Meso-Rex 1 (`child`), names "Chronic PVT" (left) and "Months later" (right); Cause treated 3 (`year2`) with Cause treated 1 (`before`), names "Before treatment" and "Two years after cure". Each name is cut from the slide's own title (Meso-Rex 1 "Chronic PVT explains the child's variceal bleed", Meso-Rex 8 "Months later spleen size decreases ...", Cause treated 1 "... before treatment", Cause treated 3 "Two years after cure, ..."); a test reads them there.
- The three defects the mock showed, fixed for every split (`src/scene/twin/fit.ts`):
  1. *The left figure cut straight down the middle.* Root cause: each half was fitted to the slide's shot, which holds the slide's subject (on Meso-Rex 8 the splenic and portal veins), while the figure drawn round it (liver, stomach, spleen, bowel) reaches well past it. In a whole room the overhang falls under the cards; in the split each figure is drawn only in its own region, so whatever crossed the cut was sliced off on a straight line. Each half now frames its whole drawn figure across (the organs' silhouette Fit frames) with the slide's subject, aimed at their middle, held at the front and at both angles of the turn, and the slide's own frame up and down (`splitShot`). The page's camera takes the same frame while the twin stands (`splitShotFor`, scene/api.ts goTo) and goes back to the slide's own shot in the whole room when the twin is let go.
  2. *The names at the very top of the screen.* Each name now stands over its own figure, centred on its half, 10 px above the top of the frame that half fits, and never above the room (`nameOver`).
  3. *Meso-Rex 8's spleen cut.* Its frame (splenic + portal, overlay/frames.ts) holds the spleen up and down; across, each half now holds the whole figure, so the spleen stands whole in both halves on Mac, iPad and iPhone rooms.
- Tests: `tests/split-then.test.ts` (the left figure is the named slide's record, number for number; the names are the slides' words; no figure reaches the cut at the front or through the turn on three screens; the spleen whole in both halves; the names over their own figures; no `with` is the healthy liver).

**Approved traits touched.**
- *Each has its name above it*: kept, and now literally over its own figure rather than at the top of the room (the trait's intent; the mock showed the old place read as detached).
- *Two livers side by side in the slide's free room*: kept. Each half is framed wider than the slide's own subject (the whole figure across), so the two figures are drawn smaller than the mock's (about 0.8 of it on a Mac: the whole figure across in place of the subject), and whole.
- *Healthy on the left*: on a then-and-now slide the left figure is the earlier slide's patient (his pick). Every other split keeps the healthy liver.
- The turn (-49, +49, front, eased) is unchanged; it now turns about the middle of the whole figure, at one zoom from start to end.

**Not yet seen on screen.** Built and pinned by node tests only; no browser run.



**Anatomy cut-over (25 Nov 2026):** approved on the old flat figure's placement; its last default commit is f17b151a. Since the cut-over the app draws the approved placement (docs/approved/anatomy-placement.md).
