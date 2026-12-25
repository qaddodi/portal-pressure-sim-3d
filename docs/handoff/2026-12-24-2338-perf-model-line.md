# perf model line

Logged: 24 Dec 2026 11:38 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** when the model's relaxation gave up, or the ascites stopped at the engine's 18 L cap, nothing on the page ever said so (25 Dec review, engine F9 and F16).
**Fix:** `?perf` and Settings > Diagnostics add one line, "model, this patient: ...", only when the worker reports either. It needs the next engine pin (hales-engine PR 142), which the disease clock thread makes; until then nothing changes.
**To test:** `node --test tests/perf-own-work-listed.test.ts`.
`tests/perf-gap-blocks.test.ts` hangs with and without this change (its three cases pass with `--test-force-exit`).
