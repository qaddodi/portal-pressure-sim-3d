# fewer and smaller warm-up freezes on iphone

Logged: 21 Dec 2026 8:31 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** his iPhone report at f34ae760: freezes of 394, 373, 205, 190, 176 and 158 ms, each one warm-up draw building a graphics pipeline.
**Fix:** (1) the figure's warmer skips meshes on a glow mask layer alone, which no figure pass draws (two builds for nothing: 201 and 158 ms in that report). (2) The front, solid and veil skin copies are one program (`skinCopy` uniform, was the `SKIN_COPY` define), so the solid and veil should reuse the front's pipeline, built under the splash. (2) is inferred from how the pipeline is keyed, not measured on a phone.
**Same picture:** headless before and after at 440x894 differ only in the moving flow arrows and the clock. Two programs fewer (105 to 103).
**To test:** the next iPhone `?perf`: no `skin:...:solid` or `:veil` hold in the warm-up.
