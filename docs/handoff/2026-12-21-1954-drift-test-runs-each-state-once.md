# drift test runs each state once

Logged: 21 Dec 2026 7:54 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** `tests/slides-rest-with-no-input.test.ts` (every slide stays on its own numbers with nothing pressed) timed out on the server gate at 240 s after each engine pin (d1a14ad7),
and was still running when the gate for 8e7d3c23 hit its cap. It ran the live engine for 6.4 s on each of 566 slides, about 205 s with no cache.
**Fix:** a slide that changes nothing shows the state of the slide before, so the 566 slides are 202 states; the engine now runs once a state and each slide is still judged against its own numbers.
With no cache and the chart bake current the file takes 43 s.
**To test:** `PPS_NO_MEMO=1 node --test tests/slides-rest-with-no-input.test.ts` (43 s; about 18 minutes when the chart bake is stale, because the deck chains are then run in node).
**Could still be wrong:** right after an engine pin the chart bake is stale until `bake.yml` lands, and a gate that starts before it still runs the chains in node and times this file out.
