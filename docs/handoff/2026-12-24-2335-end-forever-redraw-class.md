# end forever redraw class

Logged: 24 Dec 2026 11:35 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the root of the slow-iPhone bugs (app review 25 Dec, render F1, F2, F10, F15): a frame system said "still moving" with a boolean and had to remember a side line to say its motion never ends, so forgetting it redrew the figure at full rate for ever. A hold had no limit.
**Fix:** `step()` answers rest, loop, fast-loop or change, and each system says whether it leaves the kept organs alone. A motion hold past 120 s of motion drops to the slow pace and ?perf names it. The kept-organ key is numbers, not a string. Old and new give the same 30,300 scripted frames.
**To test:** `node --test tests/frame-systems.test.ts tests/clock.test.ts`. Nothing on screen should differ.
