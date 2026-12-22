# after patient change rests

Logged: 22 Dec 2026 1:20 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** his iPhone reports, 21 Dec: 12 to 14 frames a second and a hot phone while the figure moves and the patient changes.
**Fix:** after a patient change the figure was redrawn 60 times a second for 25 to 50 s with one new reading a second. The flow chain's `reshaping`
flag was latched until every easing ended; it now holds only while a link fades. The organs' kept picture is also used on frames the scene asks of itself (`self`).
On a headless stand-in with draw calls stubbed (Schistosomiasis, Chronic PVT), 23 to 31 s after a change: figure 46 to 54 a second before, 16 after;
organ redraws 3 to 11 s after: 60 a second before, 11 after. Flow marks step 15 a second during the settle, as at rest. Not measured on a phone.
**To test:** `node --test tests/b3-chain.test.ts tests/post-aa.test.ts`; on the phone, press Play, pick a patient, wait 20 s with ?perf on.
