# dock-stain-key-trichrome

Logged: 17 Dec 2026 1:13 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** pressing Trichrome on Sites 5 left the dock's pressure key (Congestion, mmHg above healthy) up although the figure no longer shows pressure colours. No stain key existed anywhere in the app (the other trichrome slides, e.g. Lobule 7, keep a Pressure key).
**Fix:** a stain key (Collagen blue, Hepatocytes red; `STAIN_KEY` in `src/scene/labels/key.ts`) that `pickStain` presses with `pressLens` when Trichrome is chosen and gives back to the slide's own lens on Gross. `dockLensesAt` and `hasLensButtons` count stain buttons so the dock reserves room for both keys. New `--press <button>` flag on `npm run snapshot` takes the pressed state.
**To test:** Sites > slide 5 Cirrhosis, press Trichrome: dock reads Collagen / Hepatocytes; press Gross: the pressure key returns. `node --test tests/card-key-follows-lens.test.ts`.
