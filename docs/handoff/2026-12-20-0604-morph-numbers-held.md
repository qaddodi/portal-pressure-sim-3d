# morph numbers held

Logged: 20 Dec 2026 6:04 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** a slide change's morph (src/engine/hales/host/worker-core.js morphAt) blends two patients' states without re-solving the network, so a number read mid-morph was not any patient's: the ascites rate read -782 mL/day between 0 and +142 (healthy to cirr-decomp, posted frames), the HVPG was off by up to 7.7 mmHg.
**Fix:** the store (`adoptFrame`, engine/figure-frame.ts) holds `metrics` and the headline at the last settled frame while `morphing`; the live blend is `figureMetrics`, read only by the scene (`figureMetricsOf`), so the figure still morphs. Lint rules `scene-reads-held-metrics` and `readable-reads-figure-metrics` pin it. Station labels print the slide's own numbers through its morph (`setMorphToShown`). Not browser-checked.
**To test:** `node --test tests/stream-settles-with-morph.test.ts tests/slide-live.test.ts tests/lint-rules.test.ts`. On a device: change slides across two patients; the bottom-bar tiles hold, then roll once at landing.
