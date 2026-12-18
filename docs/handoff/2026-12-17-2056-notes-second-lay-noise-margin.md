# notes-second-lay-noise-margin

Logged: 18 Dec 2026. The commit that adds this file is the push.
Status: pushed, not yet seen

**Problem:** Hvpg stood at 219 mm blank on 13 pages (142 mm on 12 pages before 8e74ec7c3, which resized its lobule figure). On sheet 10 two versions scored 0.098 and 0.099, and the later one won on that one-thousandth.
**Fix:** the second lay of a talk (957eae598) also asks a later version to beat the kept one by 0.002 (`LayRule.noise`), so a gap of a pixel never decides a sheet; the first lay is as before. Real pages, blank mm: Hvpg 219 to 142 (13 to 12 pages), Variceal bleed 121, Ten years 282, Ascites 283, Carvedilol 249, Next-bleed 188, Tips-complete 269, Where-resistance 117, Circulation 67, Encephalopathy 0: none worse.
**To test:** `npm run notes-pages -- --talks hvpg,variceal-bleed --pages all --device letter`.
