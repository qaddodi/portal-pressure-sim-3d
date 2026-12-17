# chart-overlap-and-ui-pops

Logged: 17 Dec 2026 2:53 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** (1) Three glued-token overlaps around `ANTICIPATE ≥75%` in the first-visit path map (480 px) and cirrhosis ladder (420 px) kept `chart-content-in-box` failing. (2) `.workspace-divider` (`TestsLayer.tsx`) and folded `.sr-rows` (`StentPanel.tsx`, `stent-editor.css`) snapped via `hidden` / `display: none` in one frame.
**Fix:** `mapPlaceWords`, `CARD_HELPERS` (`path/model.ts`), and `drawLadder` (`path-cards.generated.js`) measure glued `glueUnits` tokens and widen narrow ladder columns from sibling slack (`chart-content-in-box` unquarantined). Replaced `hidden` on `.workspace-divider` with `fadeAttrs`, wrapped `.sr-rows` in `<Fade axis="y">`, removed `.stent-editor[data-fold="true"] > .sr-rows { display: none; }`, and removed both from `pop-allow.json`.
**To test:** Open First Visit (~480 px) and fold/unfold a stent card beside Tests; run `node --test tests/chart-content-in-box.test.ts tests/no-pop.test.ts`. Pushed, not yet seen.
