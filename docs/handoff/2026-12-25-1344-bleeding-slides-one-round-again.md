# bleeding slides one round again

Logged: 25 Dec 2026 1:44 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the first version of "only the changed part of the organs is drawn again" (5717c9b3) was taken off the preview by 017c1619: the speed guard counted 3.02 drawing passes a frame before and 5.97 after in the body view,
because the kept picture, each part and what moves over them were each a render of their own.
**Fix:** they are one render now (`drawParts`, `src/scene/organ-parts.ts`): each thing's draw sets its part's scissor, and the kept picture leaves the parts open. Speed guard against 017c1619: ok, nothing got worse, passes as before.
Two more in the same place:
- The ascites kept swaying for several seconds after a slide change and drew every organ while it did. Its back sheet now says where it can reach (`src/scene/disease/ascites-region.ts`), so only that part is drawn again.
  Outflow 3, five seconds from 6 s after the change: 157 whole organ passes before, 54 after; history 6: 49 before, 6 after.
- A view being put on the graphics chip asked its fence about 36 times a millisecond until the slice ended; a fence never signals inside a task, so the slice now ends at the first ask (`waiting`, `src/clock/idle.ts`).
  This frees the page's thread; it made no clear difference to how soon the lobule opens in Safari's engine on a server.
**Looks:** unchanged. The kept picture against a whole redraw: 0 pixels differ at iPhone size on variceal bleed 3, 4 and 17, HVPG 3, gastric varices 4 turned, and outflow 3 with the ascites swaying.
On a 4x-sampled desktop, variceal bleed 4 differs in about 185 pixels by at most 4 of 255 at the ascites' edge, as since 23 Dec.
**To test:** `node --test tests/post-aa.test.ts tests/ascites-hull-integration.test.ts tests/quiet-slot.test.ts tests/pipeline-warm.test.ts`.
**Could still be wrong:** frame times on his phone are not measured; the counts are from a software renderer.
