# bake-six-shards-merge

Logged: 19 Dec 2026 10:13 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** a push that changes chart keys (an engine re-pin, a deck's words) makes the Pages deploy hold until one Bake run has re-baked every stale deck on one 4-core runner: 20.5 minutes for afc01c7 (pushed 02:45 UTC, live 03:09 UTC, 23.7 min, because the next push queued a second bake behind it), the preview frozen on 027841c meanwhile.
**Fix:** the Bake workflow now runs six shards at once (`bake-charts.mjs --shard i/6`, decks dealt out by slide count so the shares are 7, 7, 7, 7, 8, 7 decks), each saving its share as `enginepart-<run>-<i>`, and a merge job lays the shares over the newest `enginebakes-`, saves that, starts the deploy and, if a deck is still stale, the next bake. The hold and the 13 Dec rule (no slide computes charts live) are unchanged. A cold bake is the longest shard, projected at 4 to 5 minutes plus the merge, against 20 minutes.
**To test:** `node --test tests/bake-workflow.test.ts`. Live: the next push that changes an engine file or a deck's words; its Bake run shows six shard jobs and a merge, and the preview should publish about 5 to 6 minutes later. Not yet seen on Actions: this workflow has not run.
