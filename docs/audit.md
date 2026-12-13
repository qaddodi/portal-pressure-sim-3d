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
| **layout** | today's `npm run layout-check` | one approved headless run each time. Not yet taught the request. |
| **gpu** | today's `?audit` and `?stress` on the person's own device | pictures and motion. `?stress` and the capture read the request from the address (below). |

Which test files a request runs (`plan.ts`): a feature runs its own; a check no named feature serves runs its base feature only when the request names that check or is `app`, except `numbers` for a request of talks and slides, because the numbers replay is the one node check that reads slides (with `DECKS_HP_FULL` or `RW_FULL` for the families of the named talks). Never the whole suite. A test file is never narrowed by slide, so a finding names a test, not a slide.

What the node runner cannot judge is written into every README-FIRST: pictures, the real page's card sizes (it runs the node layout tests, not the page), lenses and looks, cases, and whether a moved number crosses a clinical cut-off.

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
