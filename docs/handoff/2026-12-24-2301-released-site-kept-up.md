# Publishing: a refused main build no longer takes the released site down; less to download after a deploy

**Wrong (25 Dec review, delivery 2, 4, 6).** Every deploy rebuilt `main`; a refused or failed build replaced `/` with a redirect to the preview (which also happened for a few minutes at any release, before the server gate finished).
The preview was indexable, unfurled as the release and installed under the release's name. Each new service worker fetched every file again.

**Fixed.** `pages.yml` builds `main` only when it moves and otherwise puts the same files back; when a build is refused it copies the published release back (`scripts/live-site.mjs`), and publishes nothing if it cannot.
The preview is `noindex`, has no card and installs as "Portal Preview" (same id, so an installed one stays the same app); the release gets a canonical link; `404.html` is new; `?r=` is dropped on arrival.
The worker copies every unchanged file from the older cache (by content, so `assets/` names rewritten after hashing are safe).

**Measured** (two local builds in Chromium, the second differing only in its commit): 593 files and 24.3 MB fetched at first, 226 files and 7.0 MB after the deploy; all 591 held files matched build 2.
The publish step's five cases were run against stand-in folders, not yet on Actions.

**Left.** The build's commit is written into about 30 chunks, so a deploy still renames about 224 of 525 assets (the 7 MB). Moving it out of them means passing it to the engine's worker, a change in hales-engine.
`main` gets the worker, head and canonical changes at its next merge; the released site is protected as soon as this workflow is on the integration branch.

**To test.** `/preview/build-info.txt` names the commit; the next Pages run says "main has not moved" or lists `live-files.json`; `/live-files.json` then exists. Pushed, not yet seen.
