# phone remote canvases listed

Logged: 23 Dec 2026 2:41 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the server gate failed `tests/webgl-budget.test.ts` on 1c64df8a: the phone's moving picture (`remote-live.ts`) makes two canvases by hand.
**Fix:** they are flat, never WebGL, and cannot come from ChartPainter (they lay the cards over a copy of the figure), so the test lists them and asserts that. They now live only while a phone is connected.
**To test:** `node --test tests/webgl-budget.test.ts tests/remote-lecture.test.ts`.
