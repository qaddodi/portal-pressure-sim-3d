# portal-pressure-sim-3d

3D cel-shaded rebuild of the portal pressure simulator, consuming [hales-engine](https://github.com/qaddodi/hales-engine).

```
npm ci
npm run dev          # local dev server
npm run check        # typecheck (10 s) + lint (3 s) + the whole suite (about 98 min on 4 cores, about 10,800 tests per tests-status.json; by hand on a Mac, never in the cloud)
npm run pre-push     # before a push: typecheck, lint, your changed tests, the quickest that name a changed file, a trial build (the server gate runs the rest)
npm run build        # production build to dist/
npm run repin -- --engine-ref <commit>   # move the engine pin and remake everything it feeds
```

New here: read `docs/architecture.md` (how it is put together), then `HANDOFF.md` (rules, state, open problems) and `AGENTS.md`.

Stack: Vite, React, React Three Fiber, three, zustand. Docs: `docs/look-and-feel.md`, `docs/interfaces.md`.

## Licence

Copyright (c) 2026 Mohammad Almeqdadi, MD. All rights reserved. This is proprietary software, not open source: nobody may copy, modify, redistribute, replicate or train on any part of it (code, engine, decks, anatomy, art, look) without his prior written permission, and every permitted use must credit him. Being able to read the source on GitHub grants no licence. See [LICENSE](LICENSE), [NOTICE](NOTICE) and [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md). Not legal advice.
