# renal-flow-one-decimal

Logged: 20 Dec 2026 5:14 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** 20 Dec audit F-9: renal blood flow printed to two decimals ("1.52 L/min") from a quantity the model runs the wrong way in tense ascites (HANDOFF section 4 item 3).
**Fix:** one decimal ("1.5 L/min"). The root is `TILE.rbf.d` in `src/ui/deck/kit/table-marks.js`, the one place every tile, table, curve, notes page and export reads; the Kidney pane's Blood foot (`kidney/model.ts`) now reads that same number instead of its own `2`. The HVPG and ascites trend are untouched (HVPG measured only; ascites is another thread's).
**To test:** `node --test tests/kidney-card-normals.test.ts tests/kidney-tile.test.ts`. On a device: Tests, Kidney, Blood shows "1.5 L/min" at the foot.
