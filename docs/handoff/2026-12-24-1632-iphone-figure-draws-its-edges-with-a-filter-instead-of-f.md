# iphone figure draws its edges with a filter instead of four samples

Logged: 24 Dec 2026 4:32 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the figure is slow on his iPhone; he asked for it to be fixed with no more testing. In his one full ?perf Bench, the only step with a large gain was edge
smoothing off (59 fps and 12 ms of chip time against 16 fps and 53 ms). Not proven: the run after it was still fast, so the phone may also have changed pace by itself.
**Fix:** on an iPhone the figure is drawn without the 4x samples and its edges are smoothed by one filter pass (`aaMode`, post-aa.ts). The old short filter beaded thin vessel outlines,
so it is now FXAA 3.11 quality, which also serves devices with no multisampling. Pictured against 4x on the bleed slide, light and dark: no visible difference at phone size.
Not timed on an iPhone. Triangles were left alone: taking a third away gained nothing in his Bench.
**To test:** nothing asked of him. `?aa=msaa` brings 4x back to compare; `?perf`'s "figure:" line says `edges: FXAA`. To undo: the one line in `aaMode`.
