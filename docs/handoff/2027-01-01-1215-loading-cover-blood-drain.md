# The loading screen's blood no longer runs backwards

Logged: 1 Jan 2027 12:15 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** "the loading screen is kinda glitchy". Filmed frame by frame: the blood drained back out of the liver veins after a busy step (blue pixels 1367 to 1140), the percent sat at 78 or 79 while the blood went on, then jumped to 100, and the last of the fill and the new stage words snapped in as the cover left.
**Fix:** in `index.html`'s cover script. Root cause: a timer tick swapped a long fill for a shorter, lower one, and the swap only reached the screen after the busy step, by when the old one had run far past it. Each fill is now the larger of the one before and its own curve, with its start time set. The percent is the fill's own level and counts up through big steps; the last sweep takes 0.7 s; the stage words hold while they fade; the percent waits for its font.
**To test:** open the preview on an iPhone and watch the veins: they only ever fill. `node --test tests/boot-splash.test.ts`. Not checked in Safari's engine here (the server's browser check does).
