# remote survives a service drop

Logged: 22 Dec 2026 8:19 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** three faults from the 22 Dec bug review ("Yes" to fixing them). (1) When PeerJS's free service dropped, `station` destroyed its peer on the `network` error, which also closed the working line to the phone: "Lost the computer" until the service was back.
(2) A header reading with a hugging unit (`.pz-hi.pct`: %, platelets K) hugged its name too: "PLATELETS183K". (3) After a "Still loading" note the cover's picture came back over the note as the app opened.
**Fix:** (1) `remote-place.ts` keeps a peer once let in, and `disconnected` takes it back to the service. (2) The name keeps its own gap. (3) `lift` does no hand-over from the slow note.
**To test:** `node --test tests/remote-lecture.test.ts tests/boot-ready.test.ts`. Run on a built page with a mock service: Next worked five times with the service gone. MASLD slide 8 for the platelets.
