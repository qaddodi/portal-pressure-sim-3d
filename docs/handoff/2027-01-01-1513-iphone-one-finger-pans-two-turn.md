# Touch: one finger pans the figure, two fingers turn it

**Problem:** Mohammad, 1 Jan: "On the iPhone, one finger should be pan and 2 fingers to rotate around." One finger turned; two fingers panned and pinched.

**Fix:** In the one figure recogniser (`scene/gesture/controller.ts`), a finger or Pencil pans and the figure stays, at the fit too (a pinch out or the view's second tap brings it home). The travel two fingers share turns and tilts; the rest pans and pinches as before. Circuit and sinusoid do not turn, so two fingers move them. Figure mode and the talk remote match. Mouse and trackpad unchanged.

**To test:** iPhone free play: drag one finger, then two, then pinch.

Status: pushed, not yet seen. Tried with CDP touches in headless Chromium at 402 x 874 and 440 x 956, not on a phone; the remote by node tests only.
