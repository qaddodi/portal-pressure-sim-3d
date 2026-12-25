# keep-paper-copies-out-of-engine-runners

Logged: 24 Dec 2026 11:06 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the "Engine" workflow copied the whole engine repository, publishers' paper copies included, onto this public repository's runners. No check reads them.
**Fix:** its checkout leaves out `literature/pdf/`. His 24 Dec pick keeps the copies in the engine repository (engine PR 141 adds the page references). Nothing a learner sees changes.
**To test:** start the Engine workflow by hand on an engine commit; the checkout log holds no `literature/pdf` file and the checks pass.
