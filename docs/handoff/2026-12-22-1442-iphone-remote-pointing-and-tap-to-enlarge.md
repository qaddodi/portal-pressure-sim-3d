# iphone remote pointing and tap to enlarge

Logged: 22 Dec 2026 2:42 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** "I couldn't point with the laser using the phone", and he wants to tap a card on the phone to make it bigger. Root cause of the first: iPhone Safari numbers each touch with a large negative pointerId, and the picture's press code treated a negative number as "no finger", so a hold never started. The finger was also measured on the frame, not on the picture inside it.
**Fix:** the press is its own module (`remote-press.ts`) with `null` for no finger; the finger is measured on the picture. A tap (under 220 ms, not slid) enlarges the card there by the talk's card zoom, a case or check card too; the next tap puts it back.
**To test:** hold on the phone's picture: the spotlight follows on the computer. Tap a card: it grows; tap again: it goes back. `node --test tests/remote-lecture.test.ts`.
