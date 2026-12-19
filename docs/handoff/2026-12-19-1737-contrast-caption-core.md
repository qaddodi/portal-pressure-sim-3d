# contrast caption core

Logged: 19 Dec 2026. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the label-core push (1802cae) moved the line that sets `--cc-ink` from the three caption files into the shared core, and the contrast walk still read the three files for it, so `tests/contrast-pairs.test.ts` went red and was quarantined.
**Fix:** the walk's list of caption files is the one core (`scripts/contrast-pairs.mjs` CAPTION_FILES = `src/scene/labels/caption-layer.ts`); the test reads the core's line. Quarantine entry removed. No visible change.
**To test:** `node --test tests/contrast-pairs.test.ts`.
