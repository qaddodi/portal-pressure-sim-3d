# The real browser check

`scripts/browser-check.mjs` opens the built app in a real browser, with the 3D figure drawn, and walks it. It exists because nothing else did: every other check is node or a page with no WebGL, so a crash, a missing file or a blank figure reached the owner first (the 24 Dec review).

## Where it runs

| Where | What it walks | Browser | Time |
|---|---|---|---|
| `npm run pre-push` (short check), after the trial build, when the change touches `src/`, `public/`, `index.html`, the Vite config, the lockfile or the check itself | iPhone size: free play (four views, four sheets) and the HVPG talk's first 4 screens | Chromium | about 2 min on 4 cores |
| Server gate, job `browser (webkit)`, on every gate run | iPhone size: free play and 3 talks (HVPG, variceal bleed, TIPS), 5 screens each. Mac size: free play (first screen and sheets) and HVPG | WebKit (Safari's engine) | about 6 min with the build, beside the test runners |
| Server gate, job `browser (chromium)` | the push check's share again, for a push made without it | Chromium | the slower of the two: the hosted runners draw its figure several times slower than a laptop |

A failed browser job turns `gate/quality` red; so does one that never reports. Its pictures of the faults are kept for one day as a run artifact.

By hand: `npm run build`, then `npm run browser-check`. Options: `--quick` (the push check's share), `--browser webkit`, `--url <published copy>`, `--talks a,b`, `--sizes iphone,mac`, `--slides 5`, `--cap <seconds>`, `--lanes 3`, `--shots <dir>`, `--json <file>`.
Exit 0: nothing found. Exit 1: faults, listed. Exit 2: the check could not run (no Playwright, no browser, no build); the push check says NOT RUN and the server job fails.

## What fails it

- An uncaught error or a `console.error`, a shader the device refuses included.
- A file that does not come (a 404 or a failed request). Chart numbers and saved starts under `baked/` are let off: the bake makes them and the app works them out live without them.
- The app's own screens for trouble: the crash page, the no-WebGL page, the "something went wrong" note, a part that did not load, the boot cover's failure.
- The page loading itself again, the page crashing, the graphics context lost, a screen that never comes to rest.
- A blank figure: with everything but the figure's canvas hidden, under 1% of the screen differs from the commonest colour (and stays so for about 20 s).
- Cards: one off the screen or filling over 80% of it, two lying on each other, or less than 2% of the screen showing figure clear of the cards. A single card set in the middle (title, case, question) is meant to stand over the figure and is not judged for that.

## What it cannot catch

- **It is not an iPhone.** The graphics are drawn by the processor, not Apple's chip. A shader Apple's driver refuses, running out of graphics memory, heat, frame rate and jank all pass here. WebKit on Linux is Safari's engine for the page and the scripts, not Safari's drawing on Apple hardware, and not iOS Safari's bars, safe areas or touch gestures.
- **Looks.** A wrong colour, a clipped label, a jagged edge or a figure framing the wrong thing passes, as long as something is drawn. Card layout in detail is `npm run layout-check`.
- **Most of the content.** It walks three talks' first screens, not all slides, and no dark look, no lab panes, no printed notes, no remote.
- **Timing faults.** It waits for each screen to come to rest, so a pop, a flash or a stutter on the way is not seen.

## Keeping it honest

Proved on 25 Dec by breaking a built copy on purpose: a thrown error, a deleted menu file, a shader that does not compile, a canvas made invisible and cards stretched over the screen were each reported. The judging half is `scripts/browser-lib.mjs` (`tests/browser-check.test.ts`).
