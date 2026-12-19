# stain-switch-rush-adopt

Logged: 19 Dec 2026 2:20 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** iPhone ?perf at 229357a9, field slides: Reticulin tapped at 0, painted at 1139 ms, fade started at 5593 ms; Trichrome "not painted ahead yet". Three causes in the code: (1) the pictures went up under the figure frames' byte share (UploadPace), which the slow gaps cut to its floor, while nothing else moves after a tap; (2) a phone kept two pictures ahead and the next slide's plate took one, so one stain of the current slide was painted ahead; (3) a tap on the stain the worker was painting ahead that moment painted it a second time behind the first (one worker, serial).
**Fix:** a stain-only switch sends its pictures at the page's pace (`rushPace`, 14 ms of steps a frame, no byte share); a phone that does not state its memory (Safari: the 18 Pro) keeps three ahead (next slide plus both other stains, about 50 MB each); `PlateClient.adopt` makes the tap take the painting in flight. Node cannot time the phone's upload, so the 4.4 s is not proven gone.
**To test:** `node --test tests/texture-upload.test.ts tests/stain-ahead.test.ts`. On the phone: a field slide, wait a few seconds, tap Reticulin, then Trichrome; ?perf "stain switches" should show fade starts near the tap, and the first row after opening a slide may still paint on demand (about 1.1 s).
