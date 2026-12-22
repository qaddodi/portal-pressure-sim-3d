# Dead code sweep: unused code and three stale files removed

**Problem.** Splits and retired features left unused imports, functions and exports, two files nothing loaded, and an old copy of the tile code (`decks/hp/tiles-model.ts`) that only tests read.

**Fix.** Removed them (about 1,900 lines). The two response-tile tests now check the live `ui/cards/tile-model.ts`. Nothing should look different.
Left for later, because other threads are editing them: `ui/deck`, `ui/cards`, `scene/{lobule,micro3d,sinusoid,anatomy,vessels,organs,blood}`.

**To test.** Node tests; on screen, the Circuit, Doppler, endoscopy, TIPS and treatment slides as before. Pushed, not yet seen.
