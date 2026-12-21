# Engine pin 5b00bef: the engine's red checks cleared, numbers re-recorded

Logged: 21 Dec 2026 2:15 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** engine main (0677f14) failed 5 of its 68 fast checks and one more in the full run, and its recorded numbers had not been made again after the 21 Dec fluid and heart commits. The release stays held by the owner's `volume-co-rise` ruling (21 Dec: "Keep release blocked until the volume response is resolved"); that is not changed here.
**Fix:** hales-engine PR 118 (merged, 5b00bef). Golden: a branch cloned the template's settled twin engines, whose rng closure cannot be cloned. Ledger: IV propranolol fitted multiplier `sysIV` 1.643 to 1.638 (CSPH resistance 26.10 to 25.99 against 26). Laws sheet rewritten for the new heart interval law and filling shift. Carvedilol stroke volume ceiling +9 as a recorded concession (his card, +8.1 in CSPH). Physics invariant counts the blood, belly and interstitium together. The app moved by `npm run repin`: the only engine source line is `sysIV` (plus the Work-backward library); one departures record, the tutorial numbers and both tutorial PDFs were made again. `concession-review` still fails by design while the hold stands.
**To test:** `npm run repin -- --check` (all fresh); `node --test tests/engine-pinned.test.ts tests/engine-departures.test.ts tests/pin-stamps.test.ts`.
