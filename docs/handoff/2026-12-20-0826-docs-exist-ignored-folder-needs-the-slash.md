# docs exist ignored folder needs the slash

Logged: 20 Dec 2026 8:26 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the Gate run on f5e51cd16 still failed `docs-exist` on the runner: `git check-ignore public/baked` does not match the `public/baked/` rule when the folder is not there yet (a fresh clone), so AGENTS.md's mention counted as a missing file.
**Fix:** the test asks git with the trailing slash too (root cause: a directory-only ignore rule needs a path git knows is a directory). Checked with `public/baked` moved away: 5 of 5 pass.
**To test:** `node --test tests/docs-exist.test.ts` on a checkout with no bake; Actions > Gate on this push.
