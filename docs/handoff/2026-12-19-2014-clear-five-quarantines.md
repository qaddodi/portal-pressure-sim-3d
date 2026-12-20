# clear-five-quarantines

Logged: 19 Dec 2026 8:14 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** five tests red at the integration tip and quarantined, each from a different earlier push that changed what it checks without moving the test: b4-presets (the 18 Dec pin added the PSVD and NRH presets: 21, test said 20), anatomy-source (86f858b added the hv-comm vein course, fixture never rewritten), plane-names-search (506d83d 19 Dec, deeper danger red and zone names on the second ink, changes the frame bytes), ascites-deck-agree (aab7b02 deleted the pill paint and with it the hair-of-room rule the test grepped), words-model (12da726, neutral titles, changed iphone tips-complete/diameter, whose page height in the recorded sample was for the old title).
**Fix:** each test now states what the app does today: 21 presets, the dump written again (one new reader, hv-comm), the plane hash re-recorded, the stop rule read from deck-ui.css (`.pz-stop > :is(.pz-val, .pz-term)` flush), and the one stale card dropped from the words-model page sample (a browser re-record, scripts/words-model-fixture.mjs, would refresh it and needs the owner's OK). All five quarantine entries removed.
**To test:** `node --test tests/b4-presets.test.ts tests/anatomy-source.test.ts tests/plane-names-search.test.ts tests/ascites-deck-agree.test.ts tests/words-model.test.ts`
