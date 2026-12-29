# the notes page found none of the printed PDFs

Logged: 29 Dec 2026 12:53 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the first Notes run printed all 44 talks, but `preview/notes/` said "Not printed yet" for each.
**Fix:** `notes.yml` saved its cache as `printed` and `pages.yml` asked for `preview/printed`; a cache is found only under the same paths. `notes.yml` now checks out into `preview` like `bake.yml`.

**Test:** `node --test tests/pages-workflow.test.ts`; after the Notes run, `preview/notes/` lists sizes.
