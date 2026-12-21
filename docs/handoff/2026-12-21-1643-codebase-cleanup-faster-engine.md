# Codebase cleanup and a faster engine step

Logged: 21 Dec 2026 4:43 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen
**Problem:** the first load carried the printed-notes library and every fact's source notes; card sizing, vessel placement, label clearing and the engine host were single functions of 500 to 755 lines; the engine solved a dense system each step.
**Fix:** first-load code and styles 1,496 to 1,416 KB gzipped (local build); dead exports, rules and one catalogue gone; the sheets loader no longer loops through the store. Splits: `cards/sizing.ts`, `anatomy/placed/`, `figures/names-*.ts`, engine `host/*`. The new engine solver follows the vessel graph; no golden reading moved.
**To test:** open a talk, step through ten slides, open each sheet, print one talk's notes. Everything should look as before.
