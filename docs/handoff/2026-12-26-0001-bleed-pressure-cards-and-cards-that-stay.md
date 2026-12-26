# bleed pressure cards and cards that stay

Logged: 26 Dec 2026 12:01 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** "I hate those data cards. Use the new ones you made but instead of BP show the HVPG or the portal pressure" and "Keep the data card without sliding it out of the way if it just needs to add data to itself" (Mohammad, 26 Dec). "Large varices" and banding still showed the old monitor; a card slid out and back though the next slide only added to it.
**Fix:** the flowsheet has a `pressures` mode (HVPG, wedged and free, portal vein, heart rate) on those two slides. Root cause of the sliding: a data card was kept only when two slides' card specs were identical, and every question took it away. `keep.ts fills()` now keeps a card that only adds to itself (flowsheet, SAAG map, the same card twice), and `next-cards.ts dataOn()` leaves it up at a one-line question as the slide before left it. The Banded column waits for the banding. Choice and case screens, and a phone on its side, are unchanged.
**To test:** Variceal bleed talk, "The varix ruptures" to the hemoglobin question and on: the card stays put and fills. Then banding, and First paracentesis (the SAAG map stays). `node --test tests/charts-vitals.test.ts tests/deck-card-keep.test.ts`.
