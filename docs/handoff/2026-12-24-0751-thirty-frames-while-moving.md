# thirty frames while moving

Logged: 24 Dec 2026 7:51 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** his iPhone turned the figure at 60 frames a second for about 10 s, then fell to 12 (?perf ea3bca75, 24 Dec): the phone slowed itself (its speed test ran 2.7x slower by 39 s; Low Power Mode off).
**Fix:** a moving figure on a phone is paced to 30 frames a second (`turnFloor`, scene/quality.ts, set by Stage.tsx). Same pictures, half the work a second. Offered to him on a card; merge only if he picks it. Not proven on a phone.
**To test:** `node --test tests/lite-figure.test.ts`. On a phone: turn the figure for half a minute; it should stay steady.
