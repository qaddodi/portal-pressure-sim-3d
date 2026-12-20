# The retired app is gone from the code's names and words

Logged: 19 Dec 2026 8:32 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** after the file renames (c89abcc) the code still named the retired app everywhere: 94 code names (STRANDS_2D, EDGE_PATH_2D, x2d, at2d, ...), about 5,100 comment and message lines in 1,487 files, 578 lines in 94 docs, and five scripts that only ran against its checkout. Mohammad, 19 Dec: "retire the 2D app and all its references COMPLETELY".
**Fix:** code names renamed (`*_2D` to `*_PLANE` for figure-plane coordinates, `*_BASE` for the tables the app derives its own from; `x2d`/`y2d` to `xPlane`/`yPlane`; the debug flag `?zoom2d=1` is now `?zoomflat=1`). gen-actions, gen-advanced, gen-details, gen-treat and gen-rw-numbers are deleted. Comments, test names, debug texts and docs now say the rule in this app's own terms; the owner's quoted words stay as he said them. No user-visible string changed. `tests/no-sibling-checkout.test.ts` now fails on any code name or comment that says 2D (the browser's canvas and WebGL names excepted, quotes excepted).
**To test:** nothing should look or behave differently. `node --test tests/no-sibling-checkout.test.ts`.
