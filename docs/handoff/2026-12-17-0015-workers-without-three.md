# workers-without-three

Logged: 17 Dec 2026 12:15 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the seven background workers (skin-aside, weld, cell, field, route, plate, strand-detail) each carried a copy of three.js, plus the drawing code that pulls it in
(the compositor, the shader modules, the plate and cell meshes). The review said "about half of each, 1.2 MB"; measured it is about a fifth of a worker's size, but the drawing code
behind it was most of the weld, cell and field workers (weld 130 modules, field 122). skin-aside is in the start-up install.
**Fix:** a worker's bundle may not reach three. The maths the workers need is plain code in `src/scene/math/` (Vector3, Catmull-Rom curve and frames, tube, sphere, merge, convex hull),
proved bit for bit against three in `tests/worker-math.test.ts`; the page converts to three objects where it draws (`to-three.ts`, `vessels/tubes-gl.ts`). The drawing halves of mixed files moved to
their own files (`layer-pass`, `stencil-mark`, `plate-gl`, `hepatocyte-plate`, `vessel-texture`, `vessel-tube`, `field-tile`, `strand-pack`, `strand-flags`, `strand-window`, `tube-frames`).
A guard case in `tests/worker-math.test.ts` fails when any worker's value imports reach three (`node scripts/worker-imports.mjs` shows the chain).
Measured with each worker built alone (raw / gzip kB, before to after): skin-aside 735/215 to 517/157, weld 656/193 to 70/21, cell 645/190 to 158/50, field 608/180 to 77/25, route 528/154 to 419/128.
Outputs: 1,481 readings (every vessel's tube and courses in 7 shapes, centrelines, all 10 routes in both join modes, a junction skin ask and answer, the weld plan, the cell plate data) hash the
same on the old and new tree, and the built old and new worker bundles post identical messages for route, weld, skin and cell (the skin answer's own stopwatch aside). No engine change.
**To test:** `node --test tests/worker-math.test.ts`; open any slide with a catheter route, a junction, and the Lobule (cells, welds, neighbours): they look as before.
