# patient menu previews read what the model gives

Status: pushed, not yet seen

**Problem:** the menu's patient previews (`src/ui/menu/snapshots.js`) were numbers copied by hand long ago. 21 of the 22 listed patients had drifted (Decompensated: PV 22.6, the model gives 25.7).
**Fix:** `scripts/gen-menu-snapshots.mjs` makes the file from the pinned engine, loading each patient as the app does. It is a pin-derived family, so `npm run repin` remakes it and `tests/pin-stamps.test.ts` fails while it is stale;
`tests/menu-parity.test.ts` also recomputes every patient, which covers changes on the app side (a new listed patient, the transplant settings). The TIPS patient now shows PSG, not HVPG, as the rest of the app does.
**To test:** `node --test tests/menu-parity.test.ts`. Menu > Patients > Decompensated cirrhosis: HVPG 16.6, PPG 17.6, PV 25.7, matching the bar once loaded.
