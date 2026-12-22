# speed guard stops slower pushes

Logged: 22 Dec 2026 9:33 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** nothing stopped a push that made the app download more, load slower or draw more. The download figure was only read after a push, and the timing walks are too long for a push gate. His pick, 22 Dec: "Speed guard".
**Fix:** `scripts/speed-guard.mjs`, run last by `npm run pre-push` (shard 1 on the server). It builds and walks the tree beside the commit it goes onto and fails on: 30 kB more before the app is usable (150 kB whole app), an extra pass or 3% more draws or triangles in any of four views, or 25% slower frames, 20% slower loading. Limits and what it cannot see: docs/speed-guard.md. A cost he accepts is a `Speed-Raise:` commit trailer.
**Tried:** same tree on both sides passes (times within about 10%); a planted 500 kB import, heavier tube meshes and a busy loop in the figure's frame were each named and blocked. About 90 seconds a usual push.
**To test:** `node --test tests/speed-guard.test.ts`, and `node scripts/speed-guard.mjs` for the whole measure.
