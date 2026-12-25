# tap sizes measured

Logged: 24 Dec 2026 11:08 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the tap-size guard only estimated sizes from the stylesheets (the view words read 17.5 px, they are 30), and unused underlined-tab styles (`.modes`) sat in the sheets.
**Fix:** `layout-check` now measures every control's rendered hit box and holds each screen kind to `tests/tap-measured.json`; the dead styles are gone. Nothing on screen changes.
**To test:** `node --test tests/layout-check.test.ts`, then `npm run layout-check -- --sizes iphone` (no `tap-size` finding).
