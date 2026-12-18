# notes-charts-green-budd-chiari-sliders

Logged: 17 Dec 2026 11:53 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** (1) tests/notes-charts.test.ts was red and quarantined. Not one push: its checks had drifted from later, intended changes (14 Dec: exaggerated states and the question SAAG map print no picture, every pressure whole; 16-17 Dec: roundel crop, path widths, inline table arrows; wide algorithm figures). (2) The Budd-Chiari thrombus slider (4 figures) printed nothing: `TypeError ... reading 'grad'` in the engine's kidneyDay.
**Fix:** (1) the test now knows each of those rules; the quarantine entry is gone. (2) Root cause is app-side: the baked healthy rest (engine/rest.ts, 16 Dec) replaced the 40 s run, and that run also built the kidney's healthy references (one per worker). Any patient restored from a snapshot and lived over days then hit a null. `handRest` now builds them (about 0.2 s once per worker). Engine untouched. Guard: last test in tests/rest-baked.test.ts (fresh process; fails on the old code).
**To test:** `node --test --experimental-strip-types tests/notes-charts.test.ts tests/rest-baked.test.ts`; `npm run notes-pages -- --talks budd-chiari --pages 2`: Fig. 1 shows four panels with their ascites.
