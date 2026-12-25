# Speed guard

Owner's pick, 22 Dec 2026: a check that stops a push when frame time, load time or download size gets worse.

## What runs

`scripts/pre-push.mjs` runs `scripts/speed-guard.mjs` last on the server (shard 1's job) and in a `--full` run; the short push check leaves it to the server (22 Dec). It checks out the commit the push goes onto beside your tree, then measures both on the same machine. No figure is kept in a file.

| What | How | Stops the push when |
|---|---|---|
| Download before the app is usable | a plain `vite build` of each tree without the chart numbers, the deploy's CSS cut, `boot-bytes.mjs` | it grows by more than 30 kB, or grows past the budget in `scripts/boot-budget.json` |
| Download of the whole app | the same build, every file the worker holds | it grows by more than 150 kB |
| What each frame draws, in four views | a stand-in renderer counts passes, draw calls, triangles and data sent | one more pass, or 3% more draws or triangles, or 25% more data |
| Frame time, in four views | processor time, the two trees turn about in one process | 25% and 0.5 ms slower, in two walks |
| Loading | processor time to build the figure, and to bring a sick patient to rest when `src/engine/` changed | 20% and 0.5 s slower, in two walks |

Counts repeat exactly from run to run. Times wobble by up to about 10% with the same tree on both sides, so a slower time is walked again with the trees loaded the other way round and must show both times.

A change that ships nothing is not measured. The walk runs only when the change can reach the figure or the model. A usual run is about 90 seconds; a change to how the skins or organs are baked adds the base's own bake, about 3 minutes.

## A cost that is meant

Make it cheaper first. If the owner accepts it, one commit in the push carries `Speed-Raise: <who decided, why>`. The findings are still printed.

## What it cannot see

- Pixel work on the graphics chip (heavier shaders, more overdraw, larger textures). Only `?perf` on a device measures that.
- Screens made of HTML (cards, charts, menus): their frame time is not walked, only their download.
- Slow growth under every limit, push after push. The download budget is the one ceiling on that.
- `NOT COMPARED` in the output means the base could not be built or walked; the run says PARTIAL and does not fail.

## Trying it

`node scripts/speed-guard.mjs` compares your tree with `origin/claude/project-thread-ge1swr`; `--base <ref>` picks another.
