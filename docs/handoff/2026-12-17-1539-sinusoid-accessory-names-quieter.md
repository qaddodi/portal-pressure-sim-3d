# sinusoid-accessory-names-quieter

Logged: 17 Dec 2026 3:39 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the sinusoid figure's structure names (HEPATOCYTE, KUPFFER CELL, ACTIVATED STELLATE CELL, SPACE OF DISSE, PROTEIN, BILE CANALICULUS) read bigger than its pressures (Portal venule 19.1, Sinusoid 18.4, Central vein 8.2). "Accessory labels shouldn't be bigger."
**Fix:** the accessory names had no rank. On paper they were organ-style captions (tracked capitals at 7.6 pt, weight 600) beside names at 8 pt (6.5 on a dense wide view), so they read bigger; on screen they were caps 600 at the same px as the pressures. Now `QUIET_KEYS` (region.ts: cells, bands, protein) mark their caption `data-rank="quiet"`; capture-dom.ts carries it as `lab.rank`, svg.ts as `data-rank` on the name's group, and names-dom.ts prints it at `QUIET_PT` 6.8 pt (the label step), and a caption on a dense wide view at 6 pt, never over the names. On screen they are weight 500 at opacity .85 (app-03-layouts.css). The pressures' names, readings and sizes are untouched; organ captions elsewhere are unchanged. Pictures: /mnt/project-files/sinusoid-labels-17dec/.
**To test:** `node --test tests/scene-sinusoid-region.test.ts tests/notes-names-ink.test.ts`. On a device: a slide with the sinusoid view (Ascites, Lobule), and the printed notes' sinusoid figure (HVPG): the structure names are lighter and smaller than Portal venule and Sinusoid. Pushed, not yet seen.
