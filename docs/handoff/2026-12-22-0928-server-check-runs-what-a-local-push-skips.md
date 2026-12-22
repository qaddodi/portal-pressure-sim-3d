# server check runs what a local push skips

Logged: 22 Dec 2026 9:28 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the server check skipped slow tree-wide tests (the shader compile among them, red on 22 Dec without the gate seeing it), files over 45 s, files past its time budget and the printed notes' chart label tests.
**Fix:** a server runner (`pre-push.mjs --shard`) now runs all of those; local pushes are unchanged. Tests that reach a change only through many files are still left out: with them it is the whole suite, which stays by hand.
**To test:** the Gate run's page under Actions: a larger test count than 181 for a similar change. No change in the app.
