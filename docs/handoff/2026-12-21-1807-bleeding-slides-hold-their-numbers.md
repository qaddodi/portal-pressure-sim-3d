# bleeding slides hold their numbers

Logged: 21 Dec 2026 6:07 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** on the slides where a varix is bleeding (Variceal bleed, Gastric varices, Bleed 72 h) the cards and labels left the slide's own numbers about 5 seconds after the slide landed.
Engine fdd00a9 (20 Dec, "freeze bleeding on replay") sealed the tear during the 40 s run-in a slide's state is read from, so the slide was read with no drain at the varix; the live model drains,
and the varix fell 1 to 3 mmHg under the slide's number. His card, 21 Dec: "Fix it in the engine".
**Fix:** engine pin 3b94856f (hales-engine PR 120). In a run-in or a replay the tear drains and what leaves goes back to every vessel by its compliance: the pressures are the bleeding ones,
and no blood, red cell or clot is taken (his 20 Dec rule stands). The history a trace opens with keeps the tear too (it replayed the varix 1.6 mmHg high).
Root cause: display time dropped the bleed's pressure effect together with its blood loss; only the loss is patient time.
**Numbers:** 207 recorded values moved, all on Variceal bleed's bleeding slides (`tests/fixtures/rw-numbers-3d.json`), for example the rupture slide's portal pressure 23.4 to 23.3 mmHg,
HVPG 16.2 to 16.0, varix 7.5 to 7.4 mm. No engine golden reading moved. Both tutorial PDFs were made again (no number in them moved).
**Checks:** `tests/slides-rest-with-no-input.test.ts` is out of `tests/quarantine.json` and passes on every slide of every deck.
**To test:** open Variceal bleed, go to "The varix ruptures" and wait 10 seconds with nothing pressed: the cards and the figure's labels keep the same numbers. The same on Gastric varices "bleed" and Bleed 72 h "door".
**Could still be wrong:** a trace opened on a bleeding patient can read up to 0.5 mmHg low for its first seconds (the replay's beat phase moves that patient's reflex; older than this bug, not fixed here).
