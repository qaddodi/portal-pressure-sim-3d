# key fades in place

Logged: 21 Dec 2026 4:34 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** going to a slide with no colour key (a case card), the key's words vanished in one frame and the pill stood empty, then closed.
**Fix:** a leaving key has no dock, and the paint placed it by its top left, so it jumped by its own size out of the pill's clip. It now keeps its corner, height, join and width (`placeKey`, `.lb-key-out`) and fades there.
**To test:** The portal circulation, slide 7, press Next: the Pressure key fades where it stands and the pill closes. Node: `tests/labels-key-dock.test.ts`.
