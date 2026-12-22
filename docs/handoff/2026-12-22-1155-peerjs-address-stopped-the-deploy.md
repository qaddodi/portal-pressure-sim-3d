# peerjs address stopped the deploy

Logged: 22 Dec 2026 11:55 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the preview stopped publishing after the iPhone remote merged: the build refuses any email address in the shipped files, and PeerJS carries one in the text of an error message.
**Fix:** the address is re-said as the library is bundled (`scripts/library-addresses.mjs`); the check is unchanged and the app's own words are never rewritten. The push gate does not build, so it could not see this.
**To test:** `node --test tests/remote-lecture.test.ts`; the deploy log says `no email address in ...dist`.
