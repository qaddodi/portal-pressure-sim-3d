# Menu rows match their talks; custom-deck print words; sharp-box check; Letter-only docs

Logged: 19 Dec 2026 5:00 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** 19 Dec review K-8, J-4, J-5, J-6, J-10. Fifteen menu rows (summaries, Lobule 7 vs 9 min) had drifted from their talks. A talk of your own lost clinical sentences containing "Next" and printed "the card shows". Nothing checked figure text for app words or any box for sharp corners. Notes docs still described A4 and a 186 mm iOS sheet.
**Fix:** menu rows now read each deck's own summary and minutes, pinned by a test in slide-counts. The print backstop drops only a sentence naming the Next key, rewrites "on this slide", "the card shows", "on screen" and similar, and `textbookReport` lists what was dropped or still names the app (no preview wiring yet). A test runs the banned words and a sharp-rect rule over all 679 captured figures (all pass today). Docs and decisions.md say Letter only (16 Dec).
**To test:** `node --test tests/slide-counts.test.ts tests/notes-textbook.test.ts tests/notes-checks.test.ts`.
