# warm-organ-map-early

Logged: 19 Dec 2026 2:13 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** iPhone ?perf at 229357a9 (which has c3a7fb2b0): frame #598 still made 2 framebuffers and 21 first draws (r3f 39 ms, vessel pass 25 ms), and "room 330 x 671" was still made inside a frame. The organ-map warm draws sat behind the geometry upload chain, which waited 20 s for a calm (upload from 37 s, warm-pipelines from 40 s, "waited behind card-rail, labels, lobule-captions"), so the first view to need the map came first.
**Fix:** the organ map's two warmers are their own slot (`warm-organ-map`) started at the first quiet slice, with `maxWaitMs` 2 s so a busy talk cannot park it (11 draws of 3 vertices, no geometry to send: the organs went with the first draw). The upload slot now names its last geometry in ?perf (a 26 ms step named none).
**To test:** `node --test tests/pipeline-warm.test.ts`. On the phone: ?perf after opening a talk and switching view; "slot:warm-organ-map" should list well before 10 s and the first view switch should make no 21 first draws.
**Looked at, not changed:** the 60 ms charts hand-over (#1216) is a transferToImageBitmap wait on the GPU behind the figure's previous frame (chip had taken 84 ms), seen once in 2,000 frames; the stain fade starting 4.4 s after the picture (Reticulin) is the upload pace cutting to what the GPU carried (UploadPace, a gap over 30 ms); both follow the chip's slow fences, which node cannot explain. `^deck-ui:effects` blocks fell from 214-248 ms to 64-73 ms with other pushes.
