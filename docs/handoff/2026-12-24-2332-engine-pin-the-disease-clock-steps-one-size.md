# engine pin the disease clock steps one size

Logged: 24 Dec 2026 11:32 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** below a day a second the engine's running disease clock stepped by whatever a tick had accumulated (1.0 to 2.2 h), so one patient played twice at 1 h/s or 12 h/s ended apart (engine review F1). An unknown patient id loaded the healthy patient silently (F5).
**Fix:** engine pin bbe58893 to eaeb95e8 (engine pull requests 140, 142). The clock takes one fixed step: an hour below a day a second, a day from there. An unknown id is refused. No recorded number moved: only the engine stamps and the tutorial files.
**To test:** `node --test tests/pin-stamps.test.ts tests/engine-departures.test.ts tests/tutorial.test.ts`. Hour and day steps can still read a tenth apart (engine concession `disease-clock-hour-vs-day`).
