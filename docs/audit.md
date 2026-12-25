# One audit: one request, one zip, three runners

Decided 28 Nov 2026 (external review, section 4, option 1; owner chose it). Every tool that audits the app keeps working; this puts one front and one back on them, so "audit the junctions" means the same thing in every tool and the answer always comes back as the same zip.

## The request

One line, read by `src/ui/debug/request/grammar.ts` (pure; node, the page and the tests all import it):

```
<what> [checks=<a,b,...>] [runner=<node|layout|gpu>]

what   = part { "+" part }
         app | deck:<id> | slide:<deck>:<n> | case:<id> | lens:<id> | look:<id> | layout:<size> | feature:<name> | random:<n>@<seed>[/deck]
checks = layout motion numbers junctions perf a11y pictures types lint     (left out: every check the runner can do)
```

Examples: `feature:junctions`, `feature:junctions+layout:iphone`, `deck:tips-complete+look:dark`, `slide:tips-complete:17`, `random:12@4471`, `random:12@4471/deck` (one slide at a time from each talk in a seeded order, so it spreads over as many talks as it can), `app checks=numbers,perf`.

- A slide is counted from 1 (the title is 0 and is not a slide), as in the capture's `pick=`.
- `random` is the capture's own seeded generator (`audit/capture-pick.ts`): the seed gives the same slides in every runner, today and next month. The seed is an input and is printed in the report.
- A part the grammar does not know is an error that names it and lists what it could have been. Nothing is guessed.
- A `feature` is a row of `src/ui/debug/request/features.ts`: its talks and slides, lenses, source folders and the repo's node tests. `tests/audit-request.test.ts` checks every name in the table exists. A new feature is a new row.

## The zip (the same from every runner)

```
README-FIRST.md        for the thread that will fix it: the rules, how to read the zip, how valid the run is, what it could not judge
REPORT.md              build, request, seed, counts, checks (ran or not), findings worst first
sections/NN-<name>.md  one per feature, talk, case, the scene audit and the code checks: every item, its state per check, its findings in full
findings.json          one entry per finding: id, rule, check, severity, target, owner, where, message, repro, section
manifest.json          schema, build, request, scope, seed, runner, device, every item and picture
pictures/              when the runner can take them (node cannot)
```

`bundle.ts` writes it (`bundleFiles`, `zipBytes`, using the capture's own zip writer). A check the runner did not do is a row that says `no` and why; it is never a pass.

A **finding id** (`F-xxxxxx`) is the first six hex digits of FNV-1a over rule, target and state (`finding.ts`): never a line number, a duration, a picture name or the run's time, and the numbers in an error text are taken out of the state. The same fault has the same id in the next run. Two alike get `.2`, `.3`.

## The runners

| runner | what | how |
|---|---|---|
| **node** | no browser, no GPU, no approval; the typecheck, lint and scene audit take about 15 s, the tests of a feature take as long as they take (`feature:ascites` 25 s in all, `feature:junctions` about 9 minutes on 4 cores in the cloud: the skin tests are slow) | `npm run audit -- "<request>"` (`scripts/audit.mjs`): the repo's node tests for the request's features (`scripts/audit/tests.mjs`, node's own test runner), the node scene audit (`scene-audit.mjs --json`: pops, stuck eases, slowest frame, rebuilds), the typecheck and the lint. Writes the zip to `/mnt/project-files/audits/` when that folder exists, else `./audits/` (ignored by git); `--out <dir>`, `--dir`, `--print`, `--json`, `--jobs <n>`. |
| **layout** | every slide's cards on the real page, no figure drawn | `npm run layout-check`, below. Not yet taught the request. |
| **gpu** | today's `?audit` and `?stress` on the person's own device | pictures and motion. `?stress` and the capture read the request from the address (below). |

Which test files a request runs (`plan.ts`): a feature runs its own; a check no named feature serves runs its base feature only when the request names that check or is `app`, except `numbers` for a request of talks and slides, because the numbers replay is the one node check that reads slides (with `DECKS_HP_FULL` or `RW_FULL` for the families of the named talks). Never the whole suite. A test file is never narrowed by slide, so a finding names a test, not a slide.

What the node runner cannot judge is written into every README-FIRST: pictures, the real page's card sizes (it runs the node layout tests, not the page), lenses and looks, cases, and whether a moved number crosses a clinical cut-off.

## The slide walk (layout)

`npm run layout-check -- --sizes iphone --depth full --query sequence=0` opens every talk, slide by slide, and reads the cards for clipping, overlap and size.

Every walk also measures the hit box of every control it sees (`src/ui/debug/audit/taps.ts`) and reports `tap-size` for one under 44 px (touch) or 36 px (mouse) that `tests/tap-measured.json` does not list for that kind of screen (`phone`, `phone-side`, `tablet`, `tablet-tall`, `mouse`), or that is shorter than listed. `--tap-update` lowers the list; `--tap-write` writes the walked screens' list anew (a frozen file: it may not rise).

- **It never passes a slide it did not see.** Each slide is waited for until a card is up; one read with none is the finding `slide-unseen`, and a talk whose slides were not all reached fails the run. Until 22 Dec four walks on one machine read 21 of 71 slides with no card up and said nothing.
- **Only what changed:** `--changed` builds each deck on both sides at every screen's cut and walks the talks that differ (`scripts/changed-talks.mjs`). A change to cards, styles, fonts or the engine reaches every talk, so all are walked. `--talks a,b` names them.
- **Eight machines:** the Walk workflow gives each machine about the same number of slides (`--share 3/8`) on the published preview (`--url`), so nothing is built or baked:
  `gh api -X POST repos/qaddodi/portal-pressure-sim-3d/actions/workflows/walk.yml/dispatches -f ref=claude/project-thread-ge1swr -f 'inputs[sizes]=iphone,ipad'`. Each share's findings are in the run's summary.
- One walk per machine. A second beside it hardly helps, because a walk already uses more than one core.

`npm run tap-hunt -- --talks ascites --taps 60 --seed 7` plays random taps, swipes, keys, turns, Next and Back in each talk and stops at the first error, dead page or crash. The taps are written down: `--replay tap-hunt.json` plays the same ones again.

The engine's own checks run on eight machines too (the Engine workflow), started by `npm run merge-proof:server` in the engine repository.

## The request in an address (step b)

One flag, `req`, holds the whole line (`src/ui/debug/request/address.ts`; write `+` as `%2B`, a raw `+` is read back as one):

- `?stress&req=feature:junctions` takes that feature's slides instead of the key slides, the transitions of its talks, in the layouts of its `layout:` parts (the three stress layouts by default; a size stress does not take is said, not guessed), and leaves the menus and sheets out. At most 40 slides (`MAX_REQUEST_SLIDES`); more is refused with `random:40@<seed>/deck` as the way out. A request that names no slides (`app`) leaves the default plan. The page and each frame read the same address, so a seeded draw is the same slides in both.
- `?audit=frames&capture=1&req=random:10@4471` (the Mac) and `?audit=here&req=...` take the request's slides, and its `layout:` sizes on the Mac.
- The seed is a printed input: the stress page says it before the run, and REPORT.md, manifest.json and the README (`Taken:`) carry the request line, the seed and `random:n@seed` to ask for the same slides again. The capture's own Random 5, 10, 25 buttons now draw from a seed under 2^32 and print it the same way.
- A request that cannot be read stops the page with the reason; it is never guessed.

## The picture runs write the same zip (follow-up to step b)

`?stress`, the Mac capture and the capture in the audit page write the one format too (`request/shots.ts` turns pictures and their checks into items and findings, `request/gpu.ts` and `audit/capture-unified.ts` gather what the page knows; the text is `bundle.ts`'s):

- **`?stress`**: `pictures/<layout>/slides|moves|menus/` with the pictures, then README-FIRST.md, REPORT.md, `sections/` (one a talk whose slides were taken, one for the frames inside transitions, one for the menus and sheets, one for frames that did not end and the capture's own notes), findings.json and manifest.json. The old `slides.md`, `animations.md` and `menus.md` are gone: their content is the sections, item by item, with the picture's path, its state, the link that reopens it and each check.
- **The Mac capture and `?audit=here`** keep their folders (a size, then a talk) and add the same five top-level files, read from the card record in each slide's state file. A history case's state file is not judged.
- A picture run's checks are `layout` (a card's content past its foot), `motion` (a card changes size after it lands; `?stress` only) and `pictures` (an issue the capture noted, a frame that did not end, a note that means a picture is not to be trusted). The runner is `gpu`; README-FIRST says what the run's speed does to how far to trust it, and that numbers, junctions, perf, a11y, types and lint are not judged by pictures.
- A finding's id is the rule, the layout and the picture's title, and the failure with its numbers taken out, so the same overflow has the same id next run. The two views of one slide (card up, card tucked) are two things.
- Not done: a page cannot read the last zip from a folder, so a picture run is not compared with the last one (the node runner's `--against` reads two zips of either runner, and the ids match across runs of the same request).

## Comparing with the last run (step c)

Every node run looks in its output folder for the newest earlier zip of the SAME request line and says what changed (`src/ui/debug/request/compare.ts`, `scripts/audit/earlier.mjs`):

- **new**: in this run, not in the earlier one; **still there**: in both; **fixed**: in the earlier one, gone now, and its check ran again in this run.
- A finding of a check that did not run this time, or of an earlier run of another request (`--against <zip>` names any zip on purpose), is **gone but not shown fixed**, never "fixed".
- REPORT.md has a "Since the last run" section and a status column; findings.json carries `status` per finding and the whole `comparison`; manifest.json a count of each. `--no-compare` leaves it out.
- It works because an id is the same fault's: rule + target + state, never a line number or a number in a message (`finding.ts`). Two findings with the same id in one run get `.2`, `.3` by the order they were found in.

## Build order

1. **(a)** request reader, feature table, zip writer, node runner (this).
2. **(b)** `?stress` and the capture read the request, with the seed as a printed input (this, second push).
3. **(c)** the comparison with the last run (new, still there, fixed), by the stable ids (this, third push).

## AI Review and AI Changes (12 Dec 2026, his pick)

Two more buttons beside Brief export, Contact sheets and Full export on every capture page (`?audit`, `?audit=here`, the recovered run): made once, in the background, as soon as a run is offered, from the files the run kept; the capture itself is not slower (the only cost in it is `aiExtras`, one DOM text read beside the card boxes). Each saves its zip directly. Code: `src/ui/debug/audit/review-model.ts` (records, hashes, duplicates, comparison; pure), `review-pack.ts` (the two packs), `review-baseline.ts` (the baseline in IndexedDB `pps-ai-baseline`), `review-image.ts` (previews), `review-page.ts` (what the page adds to each state file: `ai` = the question and answers as authored and as taken, the cards' chart tables), `review-ui.ts` (the buttons). Tests: `tests/review-pack.test.ts`, `tests/review-ui-mounts.test.ts`.

- **AI Review**: `slides.jsonl` (one line a picture: id, stable key, talk, slide id, beat, choice number, card words, values with units found in the words, `answer`, `tables`, card boxes, collisions, flags, link), `tiles/` (a small WebP, or a low-quality JPEG where the browser cannot write WebP: Safari), `evidence/` (the capture's own full picture of each flagged slide, worst first, at most 150), `duplicate-candidates.json` (sibling choices with the same words and the same picture), `problems.json` (pictures not taken or failed, from timing.csv), REPORT.md, findings.json and each size's timing.
- **AI Changes**: the same shape for only what is new or changed since the baseline (`changes.json` says why: text, data, layout or picture; the preview and words from before are under `before/`), every flagged picture, and a random sample of the unchanged (2 %, 5 to 40, a fresh pick each run). The baseline is the last run on this browser at the same size, screen and look, one set each; a run at another size or look has none. It is replaced when the AI exports are made (a partial run, a picked set or a stopped one, only replaces what it took and reports nothing gone). A recovered run that is already the baseline says so.
- **A picture is changed** when its words, its answers or readings, its card boxes or collisions differ, or when its bytes differ and its 16 x 16 light-and-dark signature moves by more than a mean of 0.8 or a cell of 24 levels of 255 (`CHANGED_MEAN`, `CHANGED_MAX`). Those two numbers are a first guess, unproven on a real run; the count of pictures under them is in changes.json (`previewNoise`).
- **Not done here**: a connector that serves slides on demand (the reviewer's third step); full-resolution crops of a region; AI Deep Dive by id.

## Figure faults (13 Dec 2026)

The card checks (`audit/card-boxes.ts` foot, `audit/collide.ts` rectangles) are about what stands on a card. A picture of the figure has four more faults they cannot see; each state file now carries `faults`
(`audit/figure-faults.ts`, read by `audit/figure-read.ts` beside `hits`, one read a picture, the scene's claims by `audit/figure-scene.ts`), and each is its own check in the zip:

| check | what it holds | read from |
|---|---|---|
| figure names do not stand on one another | every shown name, number and callout of the label layers (`.lb-layer`: stations, the Circuit, Lobule and Sinusoid captions, callouts, steps, catheter cards) against every other, by where their letters stand: 3 px deep and 15% of the smaller | the DOM boxes the label layers write (`data-on`, opacity), nothing per frame |
| figure names and devices are whole and clear | a name past the screen or its safe edges, or 30% or more of it under the navigation, the dock, the footer, a card's credit or another card; the FibroScan probe's body (76 px back from its tip) past the screen | `probeLabel.scan` (tip, turn, shown) and the obstacles `collide.ts` already reads |
| the figure shows what the slide says | the 3D figure against the slide's patient, one claim at a time: a TIPS or DIPS stent drawn (settled, at least half in, not a ghost) while the shown parameters have none or the shunt is shut (under 3 mm) | `scene().procs.stents`, `shownParams()`, the newest frame |
| one number, one value | one quantity (the words before the number, with its unit) said with two values in the cards and the names of one picture; a bare name ("Lymph") must agree with one of the longer names that begin with it ("Lymph formed"); limits (≥10, above 5), changes (+11.5), ranges and comparisons are not readings | the words of the cards (`visibleWords`) and of the names |

Not caught (needs a human or a new claim): a pressure said without its unit (a bare "PV 10.9" under the Pressure drop lens against "PV 21"), a threshold the patient plainly passes ("slow flow under 15 cm/s" beside 25 cm/s),
a leader that points at nothing, geometry cut off by the screen other than the probe, any scene state but the stents (add a `SceneClaim` in `figure-scene.ts`). The number check reads words, so a slide that says a before and an after of one
quantity in two sentences can raise a false alarm; `tests/figure-faults-decks.test.ts` measures it on every talk's own words (2 of 402 slides on 13 Dec).

## Notes pages (14 Dec 2026, his ask: "add the notes to the ?audit so I can paste a command and generate notes whatever it says and gives me back a zip")

A box named NOTES PAGES on both `?audit` pages (the Mac's outer page, `capture-outer.ts`, and the self-test panel `?audit=here` on an iPhone or iPad, `page.ts`). He chooses on a form (17 Dec 2026, his ask: "make the audit saving pdf notes more user friendly instead of having to type NPM whatever"): **Which talks** (the 12 core, all, N random, or ticked from the menu's own list),
**Which pages of each talk** (first, middle and last; every page; N random; or his own list `1, 3, 5-7`) and **What to save** (page pictures and a PDF of each talk, the pictures only, or the PDFs only), then presses **Make notes**.
The form (`audit/notes-picker.ts`, its choices to a line in `audit/notes-form.ts`, pure) only writes the line `npm run notes-pages` takes into a box under it ("The command"), and the line in the box is what runs through the one reader (`notes-command.ts`), so there is one way a run is read.
He can still paste or edit a line there. The page makes the printed Lecture-notes pages of the talks and pages the line names, on the devices it names, and gives one zip for an outside AI to review. `&notespages=<command>` fills the box from the address.

- **Command** (`audit/notes-command.ts`, pure): `--talks ids|all|random:N`, `--pages all|first|last|middle|1,3,5-7|random:N`, `--random-pages N`, `--device letter|iphone|both`, `--seed S`, `--fresh` (draw the figures again), `--list` (names the talk ids).
  The words before the first flag (`npm run notes-pages --`, `node scripts/notes-pages.mjs`) are left out; `--out`, `--port`, `--figure-s` are said to be unused, never an error. The seeded draw is the terminal command's (mulberry32, same order of draws),
  so the same seed picks the same talks and sheets in both (`tests/audit-notes-command.test.ts` compares them).
- **Run** (`audit/notes-run.ts`): per talk, what Print notes does: the figures drawn by the app in a Mac-size frame (`figures/notes-page.ts frameWalk`, kept for the build by `figures/keep.ts`, so a second run of a talk skips the drawing), the notes made by
  `handout.ts handoutPage` and laid out as sheets by `layOutSheets(w, { dialog })` in an off-screen frame, once for **each device asked whatever this device is** (`dialog` is the iPhone's 186 x 212 mm print-dialog sheet; Letter, or A4 by language, is the other).
  A talk whose figures were not all drawn, or whose charts printed "Working this out", gives no pages and says why (never a stand-in, as in the terminal command).
- **A sheet's picture** (`deck/notes-paint.ts`, `deck/notes-sheets.ts`): a browser cannot write a PDF, so each chosen sheet is drawn from the layout the notes engine already made, in the same document, on a canvas at 200 dpi: every letter at the box
  the browser gave it (a range per letter), every element's background, border, radius and clip, the ::before and ::after boxes (put where the layout rules put them), the first-letter initial, and each figure's inline SVG as one picture at its
  measured box (the page's style put on each element, only the fonts it uses inside it). **Nothing is laid out a second time** (14 Dec: the first version put the sheet in an SVG `foreignObject`, which lays the page out again in another document, and
  the pictures came out with figures over the words and questions gone). The drawing is checked against its layout: letters found a box, figures drawn, fonts loaded, and ink on a sample of the page's own lines of words; a sheet that fails is
  not written (the manifest says why) and the page's own layout faults (words under a figure) are listed apart. `jpegOf` writes the JPEG.
- **PDFs (14 Dec 2026, his ask: "anyway to download all talks at once? like all PDFs" then "put it in audit"; 17 Dec: the form's What to save).** The flag `--pdf` (PDFs only) or `--with-pdf` (the PDFs and the page pictures, the form's default and what the terminal's `notes-pages` makes;
  the terminal reads both flags and ignores them) makes each named talk as one real-text PDF with the code Print notes opens (`deck/notes-pdf.ts notesPdf`, so a fix there is a fix in both) and puts `pdf/<talk>.pdf` in the zip (`portal-pressure-notes-pdfs-<build>-<time>.zip`).
  With `--pdf` alone no page pictures are taken. A talk whose figures or charts are not ready fails with its reason and is listed, never a stand-in. Large shaded figure pictures are stored as JPEGs and flat ones lossless (`deck/pdf-page.ts` JPEG_SHARE), to keep a talk to a few MB.
  Unproven when pushed: the whole run in a browser (about 49 talks, each drawn by the app's frame then laid out and painted; a Mac takes a while, a phone's tab may be ended by memory: use `--talks a,b,c`).
- **The zip** (`audit/notes-pack.ts`): `README-FIRST.md`, `manifest.json` (talk, device, page, of, figures, charts, figure numbers, paper, picture state), `pages.md`, `pages/<talk>-<device>-NN.jpg`, `text/<talk>-<device>-NN.txt`,
  `html/<talk>-<device>.html` (the whole talk's laid-out notes, to open and Print > Save as PDF), `contact-<device>.jpg`. No PDF: a page cannot write one.
- The screen: the box steps aside as the capture's form does and the page's own progress panel and Stop are used; on the Mac the figure frame is shown in the room like a capture frame, on the phone it stands under the panel.
- Held in memory until Save (about 0.3 to 1 MB a page): a run stops with a note past 400 MB.
- **Unproven when pushed (14 Dec, no browser run allowed that night):** the canvas painter in Safari and Chrome (letter boxes of hyphenated lines, ::before/::after places, SVG figure text in the embedded fonts, canvas read-back), the figure frame under the self-test panel on an iPhone, and the sheets' look against `npm run notes-pages`' PDF cuts.
