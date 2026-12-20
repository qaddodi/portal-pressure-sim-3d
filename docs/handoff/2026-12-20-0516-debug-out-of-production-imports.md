# Debug code out of the boot entry and production imports

Logged: 20 Dec 2026 5:16 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** audit M1: production code statically imported debug/ (Stage.tsx, share.ts, feedback.ts, press-opt.ts and more), so eight debug files sat in the boot entry and audit code in the notes chunk. Root cause: modules every page runs had been filed under debug/, and no rule stopped a static import.
**Fix:** moved them to where they belong (scene/gl/ for the shader guard, renderer handle and draw hook; shared/caught.ts; ui/shell/share-state.ts and feedback-short.js; ui/deck/proc-of-stop.ts); main.tsx fetches ui/debug/mount.ts. New strict lint rule `debug-import` (only `import()` or `import type` may name debug/); boot-entry test now allows no debug stub. Rule in docs/layers.md. No behaviour change.
**To test:** app boots and looks the same; Send feedback, Copy link, Print notes still work. `node --test tests/boot-entry.test.ts tests/lint-rules.test.ts`.
