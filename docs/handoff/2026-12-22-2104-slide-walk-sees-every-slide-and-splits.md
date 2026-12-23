# slide walk sees every slide and splits

Logged: 22 Dec 2026 9:04 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the slide walk could read a slide before its cards were up and pass it (21 of 71 steps with four walks on one machine). It also spent about half its work on chart pictures nobody reads.
**Fix:** the walk waits for each slide's card, reports a slide it never saw (`slide-unseen`), and gives charts one empty pixel. `--changed` walks only the talks a branch changed.
`npm run tap-hunt` replays its random taps. `walk.yml` and `engine.yml` split the walk and the engine checks over eight free machines, started by hand (his "All six", 22 Dec).
The engine one waits for the read-only key `ENGINE_READ_KEY`. The app itself changes only behind `?audit`.
**To test:** `node --test tests/layout-check.test.ts`, then `npm run layout-check -- --sizes iphone --talks varices`.
