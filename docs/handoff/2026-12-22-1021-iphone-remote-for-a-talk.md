# iphone remote for a talk

Logged: 22 Dec 2026 10:21 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** he picked layout B of the lecture mocks: "Ok, I like B and the abiolity to point when i hold; assuming it works fast. let's do it". New work, not a bug.
**Fix:** a Mac's title slide shows a code; an iPhone that reads it becomes the talk's remote (big screen picture, hold to point, the line to say, next title, slide list, black screen, Back, Next), and the big screen loses its bar while it is in (`docs/approved/lecture-remote.md`). New packages: `peerjs` (the link) and `qrcode-generator` (the code); the page's policy now allows `wss://0.peerjs.com`. Run in a headless browser through the real PeerJS service; not run on a real iPhone or Mac, so speed on his devices is unmeasured.
**To test:** on the Mac open a talk and stay on the title slide; point the iPhone camera at the code; press Next, hold a finger on the picture, try Slides and Black screen. On a network that keeps devices apart, put the Mac on the iPhone's hotspot. `node --test tests/remote-lecture.test.ts`.
