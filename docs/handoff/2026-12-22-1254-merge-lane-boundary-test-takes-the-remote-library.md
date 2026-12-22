# merge lane boundary test takes the remote library

Logged: 22 Dec 2026 12:54 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the server check went red on the preview: the crash-card test could not load the iPhone remote library (`peerjs`), which node reads as CommonJS.
**Fix:** the test bundles `peerjs` into its bundle as the app build does. The app itself is unchanged.
**To test:** `node --test tests/app-boundary.test.ts`.
