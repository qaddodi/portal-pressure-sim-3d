# long sessions keep less in memory

Logged: 22 Dec 2026 10:22 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** find what the app keeps after you move between talks, so a long session stays quick (his yes to item 5).
Measured headless (Mac size): nothing grows without bound. Talks, patients, workers and graphics objects stay flat on repeat.
Four things were kept for no use:
1. The gastro-oesophageal junction held about 12 MB of build grids for the page's life (a closure made inside the build).
2. The raw organ file, about 6 to 8 MB, was held for the same reason (organs/baked.ts).
3. The unzipped lobule weld file, about 4 MB, stayed after its plan was made.
4. A lobule tile that had been let go stayed in the material, so a patient change sent it to the graphics chip a second time (about 3 MB and one upload).

**Fix:** the two closures are made outside their builds; the weld bytes are dropped once a plan is decoded; the lobule field's materials hold only live tiles.
Left as is on purpose: parsed chart files and decoded talk states (about 2 MB a new talk), which keep slide changes fast.

**To test:** nothing to see. `node --test tests/ge-junction.test.ts tests/organs-baked.test.ts tests/lobule-welds-lazy.test.ts tests/field-worker.test.ts`.
**Could still be wrong:** measured in headless Chromium only, not on his phone or in Safari.
