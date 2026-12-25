# The checks catch more real breaks

Logged: 24 Dec 2026 10:48 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** (25 Dec reviews) the push check ran only edited test files; a changed mesh, font or guide PDF selected nothing; a late server run read green; Node floated.
**Fix:** the push check also runs the quickest tests that name a changed file (90 s); binary files select tests; late runs and unowned red are not green; Node is 22.23.5; docs corrected. No app code changed.
**To test:** `npm run pre-push`, then read `gate/quality` on the preview commit. Nothing to look at on a device.
