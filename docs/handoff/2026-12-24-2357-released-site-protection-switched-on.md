# Publishing: a refused build of `main` no longer takes the released site down

**Wrong (25 Dec review, delivery 2).** Every deploy rebuilt `main`; a refused or failed build replaced `/` with a redirect to the preview.

**Fixed (Mohammad's yes, 25 Dec).** `pages.yml` builds `main` only when it moves and otherwise puts the same files back. A refused build copies the published release back from the public address (`scripts/live-site.mjs`), and the run publishes nothing if it cannot. `404.html` is served at the root.

**Checked.** The publish step's five cases against stand-in folders and `tests/pages-workflow.test.ts`; not yet seen on Actions. The release published today has no file list, so on the first run only, a failed build of `main` publishes nothing.

**Undo.** Revert this commit; every deploy rebuilds `main` again.

**To test.** After the Pages run: `/live-files.json` exists and `/build-info.txt` still names `main`. Pushed, not yet seen.
