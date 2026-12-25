# The preview is told apart from the release; less to download after a deploy; a missing-page screen

**Wrong (25 Dec review, delivery 4 and 6).** The preview was indexable, unfurled as the release and installed under the release's name. Each new service worker fetched every file again.

**Fixed.** The preview is `noindex`, has no link card and installs as "Portal Preview" (same id, so an installed one stays the same app); the release gets a canonical link; `public/404.html` is new; `?r=` is dropped on arrival.
The worker copies every unchanged file from the older cache (by content, so `assets/` names rewritten after hashing are safe).

**Measured** (two local builds in Chromium, the second differing only in its commit): 593 files and 24.3 MB fetched at first, 226 files and 7.0 MB after the deploy; all 591 held files matched build 2.

**Left.** The build's commit is written into about 30 chunks, so a deploy still renames about 224 of 525 assets (the 7 MB). Moving it out means passing it to the engine's worker, a change in hales-engine.
The release gets these at the next merge to `main`. Not in this push: keeping the released site up when a build of `main` is refused (it changes `pages.yml` and waits for Mohammad's word).

**To test.** `/preview/build-info.txt` names the commit; the preview page source has `noindex`. Pushed, not yet seen.
