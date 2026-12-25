# Share link (Copy link)

Approved 8 Dec 2026 by Mohammad ("sure", on the coordinator's question 1).

- A link made by the app carries the whole settings tree and replaces the patient's own settings (settings laid over the model's defaults); a partial link is still a patch on the patient it names.
- A pick keeps its lobe, zone and lobule part; vessel and node picks carry.
- In a talk, Copy link keeps the slide and the learner's settings. On opening, once the slide has landed, the settings go back on if they differ from the slide's. The talk keeps the patient, view and camera. `cleanAddress` drops the link's `#s=` when the talk ends.
- 9 Dec, Mohammad: "copy link still doesn't give me a nice clean link like the ones you give". One link everywhere: the page's own address and `#s=<code>`, no query, in a talk too. In a talk the code also carries `talk` (id, slide, slide id), so the slide position stays. Until 9 Dec a talk's link was `?script=&slide=&slideId=#s=` (a second kind); that form still opens. Figure, pick and camera are still left out of a talk's link (the slide frames itself).
- Tests: tests/share-roundtrip.test.ts, tests/share-one-link.test.ts.
- 9 Dec, Mohammad: "I want much shorter links if possible; if not, then long one". The code names the preset and only what differs from it (settings not the preset's own, figure choices not the app's defaults), `{v:2, p, d, w, s, t, f, x}` in `src/ui/shell/share.ts`. A reader lays it on the same preset and the app's figure defaults, so the opened scenario is the whole one as before. The writer reads its own link back and keeps the long form for a state the short one cannot give exactly (a patient made on one device). Every long link and `?script=` link still opens. Cost: a short link depends on the preset's settings in the build that opens it, and a build from before 9 Dec opens it as the preset only. Tests: tests/share-short.test.ts.
- 22 Dec, Mohammad: "sure fix" (the three sharing gaps). What that built:
  - A model patient's link, and any link after days have gone by or an action was done, carries a course `c`: the patient's history (`h`), the past day it starts from (`b`), each change or action with its day (`j`) and the day now (`at`). Opening it does them again, so History reads the same. A build from before it opens the settings only.
  - A talk has its own Copy link row in Settings.
  - On iPhone and iPad every Copy link opens the share sheet. After a capture there, the message's button sends the link; the picture goes alone, so Save Image stays in the sheet. A computer copies as before.
  - Tests: tests/share-roundtrip.test.ts, tests/share-link-e2e.test.ts, tests/share-link.test.ts.
- 25 Dec (review F3): a `?script=` slide address is written as `?script=<talk>&at=<slideId>`; `&slide=N&slideId=` still opens. A link that names a slide id which a later cut moved opens the slide it became (`src/ui/deck/moved-slides.ts`). When a slide is cut or moved, add it there and run `node scripts/slide-ids.mjs`. A `?slide=N` with no id cannot be dated and still opens by number. Test: tests/links-v1.test.ts.
