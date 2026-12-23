# iphone remote says computer and stops waiting

Logged: 22 Dec 2026 12:35 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** on hospital Wi-Fi "it's stuck on connecting to your mac". The relay the build counted on (the PeerJS project's own, the library's default) no longer resolves, so a network that keeps devices apart has no way through; the phone's page also waited under "connecting" for a talk that had ended, and under "reconnecting" for good.
**Fix:** the words say "computer"; unreached or lost for 10 s, the phone says so and, at the start, to use Personal Hotspot; Try again makes a new place at the service, and the computer does the same when its network changes. The dead relay hosts are no longer asked. No relay added: his card.
**To test:** `node --test tests/remote-lecture.test.ts`. On his devices: the computer on the iPhone's hotspot, then point the camera at the title slide's code.
